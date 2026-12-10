import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Save,
  Send,
} from 'lucide-react';
import {
  AREAS_POR_MODALIDAD,
  AreaEvaluacion,
  ConsolidadoItem,
  Evaluacion,
  FichaIEGrado,
  GRADOS_POR_MODALIDAD,
  GradoEscolar,
  Institucion,
  MODALIDADES_CONFIG,
  ModalidadEducativa,
  PALETA_RESPUESTAS,
} from '../types/ecre';
import { AgregadoGradoArea } from '../utils/calculations';
import { api } from '../services/api';
import {
  etiquetaAreaMayus,
  exportarDirectivoExcel,
  exportarDirectivoPDF,
} from '../utils/exports';
import { BloquesGraficos } from './BloquesGraficos';
import { ConfirmDialog } from './ConfirmDialog';

interface PanelDirectivoProps {
  codigoModular: string;
  habilitarEscritura?: boolean;
  modalidad?: ModalidadEducativa;
  soloLectura?: boolean;
  onVolver?: () => void;
  onAbrirFichaSoloLectura?: (ev: Evaluacion) => void;
}

type TabDirectivo = 'ficha_ie' | 'areas' | 'tablas_ie' | 'graficos';

export const PanelDirectivo: React.FC<PanelDirectivoProps> = ({
  codigoModular,
  modalidad,
  soloLectura = false,
  onVolver,
  onAbrirFichaSoloLectura,
}) => {
  const [tab, setTab] = useState<TabDirectivo>('ficha_ie');
  const [areaTab, setAreaTab] = useState<AreaEvaluacion>('matematica');
  const [gradoTabla, setGradoTabla] = useState<GradoEscolar>('PRIMERO');

  const [institucion, setInstitucion] = useState<Institucion | null>(null);
  const [items, setItems] = useState<ConsolidadoItem[]>([]);
  const [bloques, setBloques] = useState<Record<
    AreaEvaluacion,
    Record<GradoEscolar, AgregadoGradoArea>
  > | null>(null);
  const [fichasIe, setFichasIe] = useState<FichaIEGrado[]>([]);
  const [directorNombre, setDirectorNombre] = useState('');
  const [observacion, setObservacion] = useState('');

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [confirmEnviarOpen, setConfirmEnviarOpen] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const modalidadActiva: ModalidadEducativa =
    modalidad || institucion?.modalidad || 'EBA';
  const modConfig = MODALIDADES_CONFIG[modalidadActiva];
  const grados = GRADOS_POR_MODALIDAD[modalidadActiva];
  const areasVisibles = AREAS_POR_MODALIDAD[modalidadActiva];

  useEffect(() => {
    if (!areasVisibles.includes(areaTab)) {
      setAreaTab(areasVisibles[0]);
    }
    if (!grados.includes(gradoTabla)) {
      setGradoTabla(grados[0]);
    }
  }, [modalidadActiva, areasVisibles, grados, areaTab, gradoTabla]);

  const areaActiva = areasVisibles.includes(areaTab) ? areaTab : areasVisibles[0];
  const gradoActivo = grados.includes(gradoTabla) ? gradoTabla : grados[0];

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [consRes, fichaRes] = await Promise.all([
        api.obtenerConsolidadoIE(codigoModular, modalidad),
        api.obtenerFichaIE(codigoModular),
      ]);
      const inst: Institucion | null =
        consRes.institucion || fichaRes.institucion || null;
      const modReal: ModalidadEducativa =
        modalidad || inst?.modalidad || 'EBA';
      const gradosReales = GRADOS_POR_MODALIDAD[modReal];

      setInstitucion(inst);
      setItems(consRes.items || []);
      setBloques(consRes.bloques || null);

      const existentes: FichaIEGrado[] = fichaRes.fichas_grado || [];
      const normalizadas = gradosReales.map((g) => {
        const hit = existentes.find((f) => f.grado === g);
        return (
          hit || {
            codigo_modular: codigoModular,
            modalidad: modReal,
            grado: g,
            secciones: 0,
            matriculados: 0,
            evaluados: 0,
            director_nombre: '',
            observacion: '',
            estado: 'borrador' as const,
          }
        );
      });
      setFichasIe(normalizadas);
      const conDir = normalizadas.find((f) => f.director_nombre);
      setDirectorNombre(conDir?.director_nombre || '');
      const conObs = normalizadas.find((f) => f.observacion);
      setObservacion(conObs?.observacion || '');
    } finally {
      setCargando(false);
    }
  }, [codigoModular, modalidad]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const resumenDocentesPorGrado = useMemo(() => {
    return grados.map((g) => {
      const subset = items.filter((i) => i.evaluacion.grado === g);
      const seccionesUnicas = new Set(subset.map((i) => i.evaluacion.seccion));
      const maxMat = subset.reduce(
        (m, i) => Math.max(m, i.evaluacion.matriculados),
        0
      );
      const maxEva = subset.reduce(
        (m, i) => Math.max(m, i.evaluacion.evaluados),
        0
      );
      const sumMat = subset.reduce((s, i) => s + i.evaluacion.matriculados, 0);
      const sumEva = subset.reduce((s, i) => s + i.evaluacion.evaluados, 0);
      return {
        grado: g,
        fichas: subset.length,
        secciones: seccionesUnicas.size,
        refMatriculados: maxMat,
        refEvaluados: maxEva,
        sumMatriculados: sumMat,
        sumEvaluados: sumEva,
      };
    });
  }, [items, grados]);

  const discrepancias = useMemo(() => {
    const alertas: string[] = [];
    for (const f of fichasIe) {
      const doc = resumenDocentesPorGrado.find((d) => d.grado === f.grado);
      if (!doc) continue;
      if (doc.fichas > 0 && f.evaluados > 0 && f.evaluados !== doc.refEvaluados) {
        alertas.push(
          `${f.grado}: Directivo declaró ${f.evaluados} evaluados, mientras el máximo por sección/área docente es ${doc.refEvaluados}.`
        );
      }
      if (f.evaluados > f.matriculados) {
        alertas.push(`${f.grado}: Evaluados (${f.evaluados}) supera a matriculados (${f.matriculados}).`);
      }
    }
    return alertas;
  }, [fichasIe, resumenDocentesPorGrado]);

  const estadoGeneralIe = fichasIe.every((f) => f.estado === 'enviado')
    ? 'enviado'
    : 'borrador';

  const actualizarCeldaGrado = (
    grado: GradoEscolar,
    campo: 'secciones' | 'matriculados' | 'evaluados',
    valor: number
  ) => {
    const limpio = Math.max(0, Number.isNaN(valor) ? 0 : valor);
    setFichasIe((prev) =>
      prev.map((f) => (f.grado === grado ? { ...f, [campo]: limpio } : f))
    );
  };

  const handleGuardarFichaIe = async () => {
    setMensaje(null);
    setGuardando(true);
    try {
      await api.guardarFichaIE(codigoModular, {
        director_nombre: directorNombre,
        observacion,
        fichas_grado: fichasIe,
      });
      setMensaje('Ficha de I.E. guardada correctamente.');
      await cargar();
    } catch (err) {
      setMensaje(
        err instanceof Error ? err.message : 'No se pudo guardar la ficha.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleEnviarAUgel = async () => {
    setEnviando(true);
    try {
      await api.guardarFichaIE(codigoModular, {
        director_nombre: directorNombre,
        observacion,
        fichas_grado: fichasIe,
      });
      await api.enviarConsolidadoIE(codigoModular);
      setConfirmEnviarOpen(false);
      setMensaje('Consolidado validado y enviado a la UGEL correctamente.');
      await cargar();
    } finally {
      setEnviando(false);
    }
  };

  if (cargando || !institucion || !bloques) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Cargando consolidado de la institución educativa...
      </div>
    );
  }

  const itemsAreaTab = items.filter((i) => i.evaluacion.area === areaActiva);
  const rangoGradosLabel =
    grados.length === 1 ? grados[0] : grados.join(', ');

  const extrasDirectivo = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div
        data-chart-title="E1 · Comparativo entre secciones de la I.E. (% Adecuadas)"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-slate-900">
          E1 · Comparativo entre Secciones y Áreas (% de Adecuadas)
        </h3>
        <div className="h-60">
          <Bar
            data={{
              labels: items.map(
                (i) =>
                  `${i.evaluacion.grado.slice(0, 3)} ${i.evaluacion.seccion} · ${
                    i.evaluacion.area === 'matematica'
                      ? 'Mat.'
                      : i.evaluacion.area === 'lectura'
                      ? modalidadActiva === 'EBA'
                        ? 'Com.'
                        : 'Lec.'
                      : 'Esc.'
                  }`
              ),
              datasets: [
                {
                  label: '% Adecuadas',
                  data: items.map((i) => i.resumen.totales_globales.adecuadas_pct),
                  backgroundColor: PALETA_RESPUESTAS.adecuadas,
                  borderRadius: 4,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              scales: { y: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%` } } },
              plugins: { legend: { display: false } },
            }}
          />
        </div>
      </div>

      <div
        data-chart-title="E3 · Participación por grado (Evaluados vs Matriculados)"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-slate-900">
          E2 & E3 · Participación y Cobertura de Envío por Grado
        </h3>
        <div className="h-44">
          <Bar
            data={{
              labels: grados,
              datasets: [
                {
                  label: 'Matriculados (Ficha IE)',
                  data: fichasIe.map((f) => f.matriculados),
                  backgroundColor: '#94A3B8',
                },
                {
                  label: 'Evaluados (Ficha IE)',
                  data: fichasIe.map((f) => f.evaluados),
                  backgroundColor: '#1D4ED8',
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'bottom' } },
            }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
          <span>
            Fichas enviadas a UGEL:{' '}
            <strong className="font-mono text-emerald-800">
              {items.filter((i) => i.evaluacion.estado === 'enviado').length} / {items.length}
            </strong>
          </span>
          <span>
            Estado Ficha I.E.:{' '}
            <strong
              className={
                estadoGeneralIe === 'enviado' ? 'text-emerald-800' : 'text-amber-800'
              }
            >
              {estadoGeneralIe === 'enviado' ? 'ENVIADO A UGEL' : 'BORRADOR'}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );

  const agActivo = bloques[areaActiva]?.[gradoActivo];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            {onVolver && (
              <button
                type="button"
                onClick={onVolver}
                className="mb-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Volver al Consolidado UGEL</span>
              </button>
            )}
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {soloLectura
                ? `Inspección de I.E. (${modConfig.nombreCorto} · Solo Lectura UGEL)`
                : `Módulo Directivo · ${modConfig.nombre} · Consolidado Automático`}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {institucion.nombre}
            </h1>
            <p className="text-xs text-slate-600">
              Cód. Modular: <strong className="font-mono">{institucion.codigo_modular}</strong> ·{' '}
              {institucion.ugel} · {institucion.provincia} / {institucion.distrito} ·{' '}
              <strong>{institucion.tipo_ie}</strong> · {modConfig.nombreCorto}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportarDirectivoExcel(
                  institucion,
                  items,
                  bloques,
                  fichasIe,
                  modConfig.tieneEscritura,
                  modalidadActiva
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Exportar Excel I.E.</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportarDirectivoPDF(
                  institucion,
                  bloques,
                  modConfig.tieneEscritura,
                  modalidadActiva
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-emerald-700" />
              <span>Exportar PDF I.E.</span>
            </button>
            {!soloLectura && (
              <button
                type="button"
                disabled={enviando || estadoGeneralIe === 'enviado'}
                onClick={() => setConfirmEnviarOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {estadoGeneralIe === 'enviado'
                    ? 'Enviado a UGEL'
                    : 'Validar y enviar a UGEL'}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-emerald-50/80 p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('ficha_ie')}
            className={`rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
              tab === 'ficha_ie'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ficha de I.E. ({modConfig.nombreCorto})
          </button>
          <button
            type="button"
            onClick={() => setTab('areas')}
            className={`rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
              tab === 'areas'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Resultados por Área ({items.length} fichas)
          </button>
          <button
            type="button"
            onClick={() => setTab('tablas_ie')}
            className={`rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
              tab === 'tablas_ie'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {modalidadActiva === 'EBR_SECUNDARIA' ||
            modalidadActiva === 'EBR_PRIMARIA' ||
            modalidadActiva === 'EBA'
              ? 'Preguntas y Competencias'
              : 'Resultados por Pregunta'}
          </button>
          <button
            type="button"
            onClick={() => setTab('graficos')}
            className={`rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
              tab === 'graficos'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Gráficos I.E. (
            {modalidadActiva === 'EBR_SECUNDARIA' ||
            modalidadActiva === 'EBR_PRIMARIA' ||
            modalidadActiva === 'EBA'
              ? 'Bloques A, B, C'
              : 'Bloques A y B'}
            )
          </button>
        </div>
      </div>

      {mensaje && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{mensaje}</span>
        </div>
      )}

      {tab === 'ficha_ie' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Consolidado de Cobertura por Grado ({rangoGradosLabel})
              </h2>
              <p className="text-xs text-slate-500">
                Complete la cantidad total de secciones, matriculados y evaluados de la I.E. en {modConfig.nombreCorto}.
              </p>
            </div>
            {!soloLectura && (
              <button
                type="button"
                disabled={guardando}
                onClick={handleGuardarFichaIe}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{guardando ? 'Guardando...' : 'Guardar Ficha de I.E.'}</span>
              </button>
            )}
          </div>

          {discrepancias.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-1 text-xs text-amber-950">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                <span>Alerta de contraste con fichas docentes registradas</span>
              </div>
              {discrepancias.map((d, idx) => (
                <p key={idx}>• {d}</p>
              ))}
            </div>
          )}

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold">Grado</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Secciones (IE)</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Matriculados (IE)</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Evaluados (IE)</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Fichas Docentes</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Secc. Docentes</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Eval. Ref. Docentes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {fichasIe.map((f) => {
                  const doc = resumenDocentesPorGrado.find((d) => d.grado === f.grado);
                  return (
                    <tr key={f.grado}>
                      <td className="px-3 py-2.5 font-sans font-bold text-slate-900">
                        {f.grado}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          disabled={soloLectura}
                          value={f.secciones}
                          onChange={(e) =>
                            actualizarCeldaGrado(
                              f.grado,
                              'secciones',
                              parseInt(e.target.value, 10)
                            )
                          }
                          className="w-20 rounded border border-slate-300 px-2 py-1 text-center disabled:bg-slate-100"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          disabled={soloLectura}
                          value={f.matriculados}
                          onChange={(e) =>
                            actualizarCeldaGrado(
                              f.grado,
                              'matriculados',
                              parseInt(e.target.value, 10)
                            )
                          }
                          className="w-24 rounded border border-slate-300 px-2 py-1 text-center disabled:bg-slate-100"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          disabled={soloLectura}
                          value={f.evaluados}
                          onChange={(e) =>
                            actualizarCeldaGrado(
                              f.grado,
                              'evaluados',
                              parseInt(e.target.value, 10)
                            )
                          }
                          className="w-24 rounded border border-slate-300 px-2 py-1 text-center disabled:bg-slate-100"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center text-emerald-800 font-semibold">
                        {doc?.fichas || 0}
                      </td>
                      <td className="px-3 py-2.5 text-center text-slate-700">
                        {doc?.secciones || 0}
                      </td>
                      <td className="px-3 py-2.5 text-center text-emerald-800 font-semibold">
                        {doc?.refEvaluados || 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Nombre completo del Director(a)
              </label>
              <input
                type="text"
                disabled={soloLectura}
                value={directorNombre}
                onChange={(e) => setDirectorNombre(e.target.value)}
                placeholder="Mg. ..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Observación institucional
              </label>
              <input
                type="text"
                disabled={soloLectura}
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Comentarios generales de aplicación en la I.E."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
          </div>
        </div>
      )}

      {tab === 'areas' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {areasVisibles.map((ar) => (
              <button
                key={ar}
                type="button"
                onClick={() => setAreaTab(ar)}
                className={`rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                  areaActiva === ar
                    ? 'border-emerald-700 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                RESULTADOS {etiquetaAreaMayus(ar, modalidadActiva)}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="matrix-scroll overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead className="bg-emerald-900 text-white">
                  <tr>
                    <th className="px-3 py-3 text-center">Grado</th>
                    <th className="px-3 py-3 text-center">Sección</th>
                    <th className="px-3 py-3 text-left">Docente Aplicador</th>
                    <th className="px-3 py-3 text-right">Matric.</th>
                    <th className="px-3 py-3 text-right">Eval.</th>
                    <th className="px-3 py-3 text-right text-emerald-200">Adecuadas</th>
                    <th className="px-3 py-3 text-right text-red-200">Inadecuadas</th>
                    <th className="px-3 py-3 text-right text-slate-300">Omitidas</th>
                    <th className="px-2 py-3 text-center">
                      {modalidadActiva === 'EBR_SECUNDARIA' ? 'Antes proc.' : 'Previo'}
                    </th>
                    <th className="px-2 py-3 text-center">Inicio</th>
                    <th className="px-2 py-3 text-center">Proceso</th>
                    <th className="px-2 py-3 text-center">Satisf.</th>
                    <th className="px-3 py-3 text-center">Estado</th>
                    <th className="px-2 py-3 text-center">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {itemsAreaTab.length === 0 ? (
                    <tr>
                      <td colSpan={14} className="px-6 py-8 text-center text-slate-500">
                        No existen fichas registradas en {etiquetaAreaMayus(areaActiva, modalidadActiva)} para esta I.E.
                      </td>
                    </tr>
                  ) : (
                    itemsAreaTab.map(({ evaluacion, resumen }) => {
                      const g = resumen.totales_globales;
                      return (
                        <tr
                          key={evaluacion.id}
                          onClick={() => onAbrirFichaSoloLectura?.(evaluacion)}
                          className={
                            onAbrirFichaSoloLectura
                              ? 'cursor-pointer hover:bg-emerald-50/50'
                              : ''
                          }
                        >
                          <td className="px-3 py-2.5 text-center font-semibold">
                            {evaluacion.grado}
                          </td>
                          <td className="px-3 py-2.5 text-center font-bold">
                            {evaluacion.seccion}
                          </td>
                          <td className="px-3 py-2.5">{evaluacion.docente_aplicador}</td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                            {evaluacion.matriculados}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                            {evaluacion.evaluados}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-800 font-semibold">
                            {g.adecuadas} ({g.adecuadas_pct}%)
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-red-800">
                            {g.inadecuadas} ({g.inadecuadas_pct}%)
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600">
                            {g.omitidas} ({g.omitidas_pct}%)
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono text-red-700 font-semibold">
                            {resumen.niveles['PREVIO AL INICIO']}
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono text-orange-700 font-semibold">
                            {resumen.niveles.INICIO}
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono text-yellow-700 font-semibold">
                            {resumen.niveles.PROCESO}
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono text-emerald-700 font-semibold">
                            {resumen.niveles.SATISFACTORIO}
                          </td>
                          <td className="px-3 py-2.5 text-center font-semibold uppercase text-[11px]">
                            <span
                              className={
                                evaluacion.estado === 'enviado'
                                  ? 'text-emerald-800'
                                  : 'text-amber-800'
                              }
                            >
                              {evaluacion.estado}
                            </span>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            {evaluacion.pdf_nombre ? (
                              <FileText className="mx-auto h-4 w-4 text-red-700" />
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
              Nota: En los reportes estadísticos, las respuestas Parcial (·) se computan dentro de Inadecuadas (X).
            </div>
          </div>
        </div>
      )}

      {tab === 'tablas_ie' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              {areasVisibles.map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => setAreaTab(ar)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    areaActiva === ar
                      ? 'border-emerald-700 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {etiquetaAreaMayus(ar, modalidadActiva)}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {grados.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradoTabla(g)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    gradoActivo === g
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div
              className={`rounded-xl border border-slate-200 bg-white p-5 space-y-3 ${
                modalidadActiva === 'EBR_SECUNDARIA' ||
                modalidadActiva === 'EBR_PRIMARIA' ||
                modalidadActiva === 'EBA'
                  ? ''
                  : 'lg:col-span-2'
              }`}
            >
              <h3 className="font-display text-sm font-bold text-slate-900">
                RESULTADOS POR PREGUNTA · {etiquetaAreaMayus(areaActiva, modalidadActiva)} ({gradoActivo})
              </h3>
              <div className="max-h-80 overflow-y-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-xs font-mono tabular-nums">
                  <thead className="sticky top-0 bg-slate-100 font-sans text-slate-700">
                    <tr>
                      <th className="px-2.5 py-2 text-left">Ítem</th>
                      <th className="px-2.5 py-2 text-right">Adec.</th>
                      <th className="px-2.5 py-2 text-right">Inad.</th>
                      <th className="px-2.5 py-2 text-right">Omit.</th>
                      <th className="px-2.5 py-2 text-right">% Logro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(agActivo?.por_pregunta || []).map((p) => (
                      <tr key={p.codigo}>
                        <td className="px-2.5 py-1.5 font-semibold">{p.codigo}</td>
                        <td className="px-2.5 py-1.5 text-right text-emerald-800">{p.adecuadas}</td>
                        <td className="px-2.5 py-1.5 text-right text-red-800">{p.inadecuadas}</td>
                        <td className="px-2.5 py-1.5 text-right text-slate-600">{p.omitidas}</td>
                        <td className="px-2.5 py-1.5 text-right font-bold text-emerald-800">
                          {p.porcentaje_logro}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-500">
                Nota: Parcial (·) se computa dentro de Inadecuadas (X).
              </p>
            </div>

            {(modalidadActiva === 'EBR_SECUNDARIA' ||
              modalidadActiva === 'EBR_PRIMARIA' ||
              modalidadActiva === 'EBA') && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  DATOS DE {areaActiva === 'matematica' || modalidadActiva === 'EBA' ? 'COMPETENCIAS' : 'CAPACIDADES'} · {etiquetaAreaMayus(areaActiva, modalidadActiva)} ({gradoActivo})
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full border-collapse text-xs font-mono tabular-nums">
                    <thead className="bg-slate-100 font-sans text-slate-700">
                      <tr>
                        <th className="px-3 py-2 text-left">
                          {areaActiva === 'matematica' || modalidadActiva === 'EBA'
                            ? 'Competencia'
                            : 'Capacidad'}
                        </th>
                        <th className="px-2.5 py-2 text-right">% Adec.</th>
                        <th className="px-2.5 py-2 text-right">% Inad.</th>
                        <th className="px-2.5 py-2 text-right">% Omit.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(agActivo?.por_competencia || []).map((c) => (
                        <tr key={c.competencia_id}>
                          <td className="px-3 py-2 font-sans text-slate-800">{c.nombre}</td>
                          <td className="px-2.5 py-2 text-right font-semibold text-emerald-800">
                            {c.adecuadas_pct}%
                          </td>
                          <td className="px-2.5 py-2 text-right text-red-800">
                            {c.inadecuadas_pct}%
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-600">
                            {c.omitidas_pct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'graficos' && (
        <BloquesGraficos
          bloques={bloques}
          tituloAlcance={institucion.nombre}
          modalidad={modalidadActiva}
          extrasSlot={extrasDirectivo}
        />
      )}

      <ConfirmDialog
        open={confirmEnviarOpen}
        titulo="Validar y enviar consolidado a UGEL"
        mensaje={`¿Confirma validar las fichas de ${institucion.nombre} y cambiar su estado a ENVIADO?`}
        textoConfirmar="Sí, validar y enviar"
        peligro={false}
        cargando={enviando}
        onConfirm={handleEnviarAUgel}
        onCancel={() => setConfirmEnviarOpen(false)}
      />
    </div>
  );
};
