import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  EyeOff,
  FileSpreadsheet,
  ListChecks,
  Pencil,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  AsignacionPreguntaDocente,
  COLORES_NIVEL,
  Competencia,
  ConfigNivel,
  Estudiante,
  Evaluacion,
  MODALIDADES_CONFIG,
  PlantillaPregunta,
  ResumenEvaluacion,
  SIMBOLO_RESPUESTA,
  etiquetaNivelLogro,
} from '../types/ecre';

import {
  filtrarCompetenciasPorModalidad,
  generarDefinicionPreguntas,
  generarEstructuraTextosDefault,
  permiteOmitidaArea,
  permiteParcialArea,
  rotarValorRespuesta,
} from '../utils/calculations';
import {
  etiquetaArea,
  exportarMatrizExcel,
  exportarMatrizPDF,
} from '../utils/exports';
import { EstudianteModal } from './EstudianteModal';
import { ConfirmDialog } from './ConfirmDialog';

interface MatrizEvaluacionProps {
  evaluacion: Evaluacion;
  estudiantes: Estudiante[];
  resumen: ResumenEvaluacion;
  configNiveles: ConfigNivel[];
  competencias?: Competencia[];
  plantilla?: PlantillaPregunta[];
  soloLectura?: boolean;
  onCambiarEstudiantes: (nuevos: Estudiante[]) => void;
  onGuardarEvaluacionConfig: (
    patch: Partial<
      Pick<
        Evaluacion,
        'num_preguntas' | 'estructura_textos' | 'usa_parcial' | 'mapa_preguntas'
      >
    >
  ) => Promise<void>;
  onGuardarEstudiante: (payload: {
    id?: number;
    apellidos_nombres: string;
    respuestas: Record<string, 'A' | 'P' | 'I' | 'O'>;
  }) => Promise<void>;
  onGuardarMatrizLote: (estudiantes: Estudiante[]) => Promise<void>;
  onEliminarEstudiante: (estudianteId: number) => Promise<void>;
  onAbrirConfigNiveles: () => void;
}

function mascararNombreEstudiante(nombre: string, orden: number): string {
  const iniciales = nombre
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((p) => `${p[0]}.`)
    .join('');
  return `EST-${String(orden).padStart(2, '0')} (${iniciales || 'N/A'})`;
}

export const MatrizEvaluacion: React.FC<MatrizEvaluacionProps> = ({
  evaluacion,
  estudiantes,
  resumen,
  competencias = [],
  plantilla = [],
  soloLectura = false,
  onCambiarEstudiantes,
  onGuardarEvaluacionConfig,
  onGuardarEstudiante,
  onGuardarMatrizLote,
  onEliminarEstudiante,
  onAbrirConfigNiveles,
}) => {
  const preguntas = useMemo(
    () => generarDefinicionPreguntas(evaluacion, competencias, plantilla),
    [evaluacion, competencias, plantilla]
  );

  const conParcial = permiteParcialArea(evaluacion);
  const conOmitida = permiteOmitidaArea(evaluacion);
  const valorDefecto = 'O' as const;

  const [modalEstudianteOpen, setModalEstudianteOpen] = useState(false);
  const [estudianteEditar, setEstudianteEditar] = useState<Estudiante | null>(
    null
  );
  const [estudianteEliminar, setEstudianteEliminar] =
    useState<Estudiante | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [modoPrivacidad, setModoPrivacidad] = useState(false);

  const [estadoGuardado, setEstadoGuardado] = useState<
    'sincronizado' | 'pendiente' | 'guardando'
  >('sincronizado');
  const [avisoLimite, setAvisoLimite] = useState<string | null>(null);

  const modEv = evaluacion.modalidad || 'EBA';
  const esEba = modEv === 'EBA';
  const esEbrSecundaria = modEv === 'EBR_SECUNDARIA';
  const esEbrPrimaria = modEv === 'EBR_PRIMARIA';
  const esSecundariaFija =
    esEbrSecundaria &&
    (evaluacion.area === 'matematica' || evaluacion.area === 'lectura');
  const esSecundariaManual =
    esEbrSecundaria && evaluacion.area === 'escritura';
  const mostrarCompetencias = esEbrSecundaria || esEbrPrimaria || esEba;
  const compArea = useMemo(
    () => filtrarCompetenciasPorModalidad(competencias, evaluacion.area, modEv),
    [competencias, evaluacion.area, modEv]
  );

  const parcialesPorPregunta = useMemo(() => {
    if (!conParcial) return preguntas.map(() => 0);
    return preguntas.map((preg) =>
      estudiantes.reduce(
        (acc, est) => acc + (est.respuestas[preg.codigo] === 'P' ? 1 : 0),
        0
      )
    );
  }, [conParcial, preguntas, estudiantes]);

  const totalParcialesBruto = useMemo(
    () => parcialesPorPregunta.reduce((a, b) => a + b, 0),
    [parcialesPorPregunta]
  );
  const etiquetaCurricular =
    evaluacion.area === 'matematica' || esEba ? 'competencias' : 'capacidades';
  const etiquetaCurricularCap =
    evaluacion.area === 'matematica' || esEba ? 'Competencia' : 'Capacidad';

  const construirBorradorManual = (
    mapaActual: Evaluacion['mapa_preguntas'],
    compsValidas: Competencia[]
  ): Record<string, AsignacionPreguntaDocente> => {
    if (!esSecundariaManual || !mapaActual) return {};
    const compIds = new Set(compsValidas.map((c) => c.id));
    const limpio: Record<string, AsignacionPreguntaDocente> = {};
    for (const [cod, val] of Object.entries(mapaActual)) {
      if (val && compIds.has(Number(val.competencia_id))) {
        limpio[cod] = { competencia_id: Number(val.competencia_id), capacidad_id: null };
      }
    }
    return limpio;
  };

  const [mostrarAsignacionCurricular, setMostrarAsignacionCurricular] =
    useState(false);
  const [draftMapa, setDraftMapa] = useState<
    Record<string, AsignacionPreguntaDocente>
  >(() => construirBorradorManual(evaluacion.mapa_preguntas, compArea));
  const [guardandoMapa, setGuardandoMapa] = useState(false);
  const [msgMapa, setMsgMapa] = useState<string | null>(null);

  const [cantItemsInput, setCantItemsInput] = useState<string>(
    String(evaluacion.num_preguntas || (evaluacion.area === 'escritura' ? 6 : 20))
  );

  useEffect(() => {
    setCantItemsInput(
      String(evaluacion.num_preguntas || (evaluacion.area === 'escritura' ? 6 : 20))
    );
  }, [evaluacion.id, evaluacion.num_preguntas, evaluacion.area]);

  useEffect(() => {
    if (esSecundariaManual) {
      setDraftMapa(construirBorradorManual(evaluacion.mapa_preguntas, compArea));
    } else {
      setDraftMapa({});
      setMostrarAsignacionCurricular(false);
    }
  }, [esSecundariaManual, evaluacion.id, evaluacion.area, evaluacion.mapa_preguntas, compArea]);

  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  const dispararAutoguardado = (actualizados: Estudiante[]) => {
    setEstadoGuardado('pendiente');
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      setEstadoGuardado('guardando');
      try {
        await onGuardarMatrizLote(actualizados);
        setEstadoGuardado('sincronizado');
      } catch {
        setEstadoGuardado('pendiente');
      }
    }, 900);
  };

  const handleCellClick = (estudianteId: number, preguntaCodigo: string) => {
    if (soloLectura) return;
    const actualizados = estudiantes.map((est) => {
      if (est.id !== estudianteId) return est;
      const nuevoValor = rotarValorRespuesta(
        est.respuestas[preguntaCodigo] || valorDefecto,
        evaluacion.area,
        evaluacion.usa_parcial
      );
      return {
        ...est,
        respuestas: {
          ...est.respuestas,
          [preguntaCodigo]: nuevoValor,
        },
      };
    });
    onCambiarEstudiantes(actualizados);
    dispararAutoguardado(actualizados);
  };

  const handleGuardarManual = async () => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    setEstadoGuardado('guardando');
    try {
      await onGuardarMatrizLote(estudiantes);
      setEstadoGuardado('sincronizado');
    } catch {
      setEstadoGuardado('pendiente');
    }
  };

  const handleAgregarClick = () => {
    setAvisoLimite(null);
    if (estudiantes.length >= evaluacion.evaluados) {
      setAvisoLimite(
        `Ya registró los ${evaluacion.evaluados} estudiantes evaluados declarados en la ficha. Si evaluó más estudiantes, edite la ficha primero.`
      );
      return;
    }
    setEstudianteEditar(null);
    setModalEstudianteOpen(true);
  };

  const commitCantidadItems = async (raw: string, fallback: number) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      setCantItemsInput(String(fallback));
      return;
    }
    const validado = Math.max(1, Math.min(60, parsed));
    setCantItemsInput(String(validado));
    if (validado !== evaluacion.num_preguntas) {
      await onGuardarEvaluacionConfig({ num_preguntas: validado });
    }
  };

  const handleChangeCantidadItems = (raw: string, fallback: number) => {
    setCantItemsInput(raw);
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 60) {
      if (parsed !== evaluacion.num_preguntas) {
        onGuardarEvaluacionConfig({ num_preguntas: parsed });
      }
    } else if (raw === '') {
      // Permitir borrar para escribir otro número; se valida en onBlur o Enter
    } else if (parsed > 60) {
      setCantItemsInput('60');
      if (evaluacion.num_preguntas !== 60) {
        onGuardarEvaluacionConfig({ num_preguntas: 60 });
      }
    } else {
      void fallback;
    }
  };

  const handleCambiarNumTextos = async (numTextos: number) => {
    const validado = Math.max(1, Math.min(10, numTextos || 3));
    const estructura = generarEstructuraTextosDefault(
      validado,
      evaluacion.estructura_textos,
      modEv,
      evaluacion.grado
    );
    const total = estructura.reduce((s, t) => s + t.num_preguntas, 0);
    await onGuardarEvaluacionConfig({
      estructura_textos: estructura,
      num_preguntas: total,
    });
  };

  const handleCambiarPreguntasDeTexto = async (
    textoNum: number,
    cant: number
  ) => {
    const base =
      evaluacion.estructura_textos ||
      generarEstructuraTextosDefault(3, undefined, modEv, evaluacion.grado);
    const actualizada = base.map((t) =>
      t.texto_num === textoNum ? { ...t, num_preguntas: cant } : t
    );
    const total = actualizada.reduce((s, t) => s + t.num_preguntas, 0);
    await onGuardarEvaluacionConfig({
      estructura_textos: actualizada,
      num_preguntas: total,
    });
  };

  const confirmarEliminacion = async () => {
    if (!estudianteEliminar) return;
    setEliminando(true);
    try {
      await onEliminarEstudiante(estudianteEliminar.id);
      setEstudianteEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  const areaNombre = etiquetaArea(evaluacion.area, modEv);
  const summaryColsCount = 4 + (conParcial ? 1 : 0) + (conOmitida ? 1 : 0);

  const handleCambiarCompPreguntaDocente = (codigo: string, compIdStr: string) => {
    setMsgMapa(null);
    setDraftMapa((prev) => {
      const siguiente = { ...prev };
      if (!compIdStr) {
        delete siguiente[codigo];
      } else {
        siguiente[codigo] = {
          competencia_id: Number(compIdStr),
          capacidad_id: null,
        };
      }
      return siguiente;
    });
  };

  const handleGuardarMapaDocente = async () => {
    setGuardandoMapa(true);
    setMsgMapa(null);
    try {
      await onGuardarEvaluacionConfig({
        mapa_preguntas: Object.keys(draftMapa).length > 0 ? draftMapa : null,
      });
      setMsgMapa(
        `Asignación de ${etiquetaCurricular} guardada y gráficos actualizados.`
      );
    } finally {
      setGuardandoMapa(false);
    }
  };

  const asignadasCount =
    soloLectura || esSecundariaFija
      ? preguntas.filter((p) => Boolean(p.competencia_id)).length
      : preguntas.filter((p) => Boolean(draftMapa[p.codigo]?.competencia_id)).length;

  const etiquetaCortaComp = (compId?: number) => {
    if (compId === 1) return 'Obt.';
    if (compId === 2) return 'Inf.';
    if (compId === 3) return 'Refl.';
    if (compId === 4) return 'Adec.';
    if (compId === 5) return 'Org.';
    if (compId === 6) return 'Conv.';
    if (compId === 7) return 'Cant.';
    if (compId === 8) return 'Reg.';
    if (compId === 9) return 'Form.';
    if (compId === 10) return 'Datos';
    if (compId === 11) return 'Lee';
    if (compId === 12) return 'Escr.';
    return '';
  };

  return (
    <div className="space-y-5">
      {/* Encabezado institucional tipo hoja RESPUESTAS */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Matriz de Registro de Respuestas · {MODALIDADES_CONFIG[modEv].nombreCorto}
            </p>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {evaluacion.institucion?.nombre || evaluacion.codigo_modular}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span>
                Código Modular:{' '}
                <strong className="font-mono text-slate-800">
                  {evaluacion.codigo_modular}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Grado: <strong className="text-slate-800">{evaluacion.grado}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Sección:{' '}
                <strong className="text-slate-800">{evaluacion.seccion}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Área: <strong className="text-emerald-800">{areaNombre}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Docente:{' '}
                <strong className="text-slate-800">
                  {evaluacion.docente_aplicador}
                </strong>
              </span>
            </div>
            {esEbrSecundaria && (
              <p className="pt-1 text-[11px] font-medium text-emerald-800">
                {evaluacion.area === 'matematica'
                  ? `Matriz oficial EBR Secundaria (${evaluacion.grado}): ${preguntas.length} ítems fijos con las 4 competencias de Matemática preestablecidas automáticamente.`
                  : evaluacion.area === 'lectura'
                  ? `Matriz oficial EBR Secundaria (${evaluacion.grado}): 18 ítems fijos (3 textos × 6 preguntas) · Lee diversos tipos de textos con las 3 capacidades preestablecidas.`
                  : 'Asignación manual (EBR Secundaria): el docente asigna cada criterio a una de las 3 capacidades de Escritura.'}
              </p>
            )}
            {esEbrPrimaria && (
              <p className="pt-1 text-[11px] font-medium text-emerald-800">
                Tabla oficial EBR Primaria ({evaluacion.grado}): 10 ítems con{' '}
                {evaluacion.area === 'matematica' ? 'competencias' : 'capacidades'} preestablecidas automáticamente.
              </p>
            )}
            {esEba && (
              <p className="pt-1 text-[11px] font-medium text-emerald-800">
                Instrumento oficial EBA Ciclo Avanzado ({evaluacion.grado}): 10 ítems fijos (no modificable).{' '}
                {evaluacion.area === 'lectura'
                  ? 'Ítems 1–9: Lee diversos tipos de textos · Ítem 10: Escribe diversos tipos de textos. "Se comunica oralmente en su lengua materna" no se evalúa en este instrumento.'
                  : '4 competencias oficiales de Matemática asignadas automáticamente.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModoPrivacidad((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                modoPrivacidad
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="Muestra código e iniciales en lugar de nombres completos"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>{modoPrivacidad ? 'Privacidad activa' : 'Modo códigos/iniciales'}</span>
            </button>

            {!soloLectura && (
              <button
                type="button"
                onClick={handleGuardarManual}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Save className="h-3.5 w-3.5 text-emerald-700" />
                <span>
                  {estadoGuardado === 'guardando'
                    ? 'Guardando...'
                    : estadoGuardado === 'pendiente'
                    ? 'Guardar cambios'
                    : 'Guardado'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                exportarMatrizExcel(
                  evaluacion,
                  estudiantes,
                  resumen,
                  competencias,
                  plantilla
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Exportar Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportarMatrizPDF(
                  evaluacion,
                  estudiantes,
                  resumen,
                  competencias,
                  plantilla
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5 text-emerald-700" />
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>

        {/* Configuración de preguntas y textos */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {evaluacion.area === 'matematica' ? (
              esEba || esEbrSecundaria ? (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700">
                    Cantidad de preguntas evaluadas:
                  </span>
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono font-bold text-emerald-900">
                    {esEba
                      ? '10 ítems fijos (permanente)'
                      : `${preguntas.length} ítems fijos (matriz oficial ${evaluacion.grado})`}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="cant-preguntas-mat"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Cantidad de preguntas evaluadas:
                  </label>
                  <input
                    id="cant-preguntas-mat"
                    type="number"
                    min={1}
                    max={60}
                    disabled={soloLectura}
                    value={cantItemsInput}
                    onChange={(e) =>
                      handleChangeCantidadItems(e.target.value, evaluacion.num_preguntas || 20)
                    }
                    onBlur={() =>
                      commitCantidadItems(cantItemsInput, evaluacion.num_preguntas || 20)
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitCantidadItems(cantItemsInput, evaluacion.num_preguntas || 20);
                      }
                    }}
                    className="w-20 rounded-md border border-slate-300 px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums disabled:bg-slate-100"
                  />
                </div>
              )
            ) : evaluacion.area === 'escritura' ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="cant-criterios-esc"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Cantidad de criterios:
                  </label>
                  <input
                    id="cant-criterios-esc"
                    type="number"
                    min={1}
                    max={60}
                    disabled={soloLectura}
                    value={cantItemsInput}
                    onChange={(e) =>
                      handleChangeCantidadItems(e.target.value, evaluacion.num_preguntas || 6)
                    }
                    onBlur={() =>
                      commitCantidadItems(cantItemsInput, evaluacion.num_preguntas || 6)
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitCantidadItems(cantItemsInput, evaluacion.num_preguntas || 6);
                      }
                    }}
                    className="w-20 rounded-md border border-slate-300 px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums disabled:bg-slate-100"
                  />
                </div>
                <div className="text-xs font-semibold text-slate-700">
                  Rúbrica de Escritura:{' '}
                  <span className="font-mono text-emerald-800">
                    CRITERIO 01 – CRITERIO {String(evaluacion.num_preguntas || 6).padStart(2, '0')}
                  </span>{' '}
                  (✔ · X -)
                </div>
              </div>
            ) : esEba || esEbrSecundaria ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono font-bold text-emerald-900">
                  {esEba
                    ? '10 ítems fijos (permanente)'
                    : '18 ítems fijos (3 textos × 6 preg.)'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {generarEstructuraTextosDefault(0, evaluacion.estructura_textos, modEv, evaluacion.grado).map((t) => (
                    <span
                      key={t.texto_num}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs"
                    >
                      <strong className="text-emerald-800">{t.titulo}:</strong>
                      <span className="font-mono text-slate-700">{t.num_preguntas} preg.</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="cant-textos-lec"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Cantidad de textos:
                  </label>
                  <select
                    id="cant-textos-lec"
                    disabled={soloLectura}
                    value={evaluacion.estructura_textos?.length || 3}
                    onChange={(e) =>
                      handleCambiarNumTextos(parseInt(e.target.value, 10))
                    }
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 disabled:bg-slate-100"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'texto' : 'textos'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(evaluacion.estructura_textos || []).map((t) => (
                    <div
                      key={t.texto_num}
                      className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs"
                    >
                      <span className="font-semibold text-emerald-800">
                        {t.titulo}:
                      </span>
                      <select
                        disabled={soloLectura}
                        aria-label={`Preguntas de ${t.titulo}`}
                        value={t.num_preguntas}
                        onChange={(e) =>
                          handleCambiarPreguntasDeTexto(
                            t.texto_num,
                            parseInt(e.target.value, 10)
                          )
                        }
                        className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-mono disabled:bg-slate-100"
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n} preg.
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          <div className="flex flex-wrap items-center gap-2">
            {esEbrSecundaria && compArea.length > 0 && (
              <button
                type="button"
                onClick={() => setMostrarAsignacionCurricular((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mostrarAsignacionCurricular
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                    : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5 text-emerald-700" />
                <span>
                  {esSecundariaFija
                    ? `Matriz oficial (${asignadasCount}/${preguntas.length})`
                    : soloLectura
                    ? `${etiquetaCurricularCap}s por ítem (${asignadasCount}/${preguntas.length})`
                    : `Asignar ${etiquetaCurricular} (${asignadasCount}/${preguntas.length})`}
                </span>
                {mostrarAsignacionCurricular ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onAbrirConfigNiveles}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-700" />
              <span>
                {esEba
                  ? 'Rangos de nivel fijos (10 ítems)'
                  : esSecundariaFija
                  ? `Rangos de nivel fijos (${preguntas.length} ítems)`
                  : 'Rangos de nivel (MINEDU)'}
              </span>
            </button>

            {!soloLectura && (
              <button
                type="button"
                onClick={handleAgregarClick}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                <span>
                  Agregar estudiante ({estudiantes.length}/{evaluacion.evaluados})
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Leyenda de símbolos */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-medium text-slate-700">Leyenda:</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-emerald-300 bg-emerald-50 font-semibold text-emerald-800">
                ✔
              </span>
              Adecuada
            </span>
            {conParcial && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-amber-300 bg-amber-50 font-bold text-amber-800">
                  ·
                </span>
                Parcial
                <span className="text-[11px] text-slate-500">
                  (en estadísticas: Inadecuada)
                </span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-red-300 bg-red-50 font-semibold text-red-800">
                X
              </span>
              Inadecuada
            </span>
            {conOmitida && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-slate-300 bg-slate-100 font-semibold text-slate-700">
                  -
                </span>
                Omitida
              </span>
            )}
          </div>
          {!soloLectura && (
            <span className="text-slate-500">
              Haga clic en cualquier celda para rotar la calificación.
            </span>
          )}
        </div>

        {avisoLimite && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900"
          >
            {avisoLimite}
          </div>
        )}
      </div>

      {/* Especificación curricular de EBR Secundaria (fija oficial en Lectura/Matemática; manual en Escritura) */}
      {esEbrSecundaria && compArea.length > 0 && mostrarAsignacionCurricular && (
        esSecundariaFija ? (
          <div className="rounded-xl border border-emerald-200 bg-white p-5 space-y-4">
            <div className="border-b border-emerald-100 pb-3">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Matriz Oficial de Preguntas y {etiquetaCurricularCap}s ({evaluacion.grado} · EBR Secundaria)
              </h3>
              <p className="text-xs text-slate-600">
                {evaluacion.area === 'matematica'
                  ? `Las ${preguntas.length} preguntas quedan fijas con su competencia CNEB, situación y desempeño asignados según la matriz oficial de ${evaluacion.grado}.`
                  : `Las 18 preguntas (3 textos × 6 ítems) quedan fijas bajo la competencia "Lee diversos tipos de textos escritos en su lengua materna" y su capacidad preestablecida para ${evaluacion.grado}.`}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {preguntas.map((preg) => (
                <div
                  key={preg.codigo}
                  className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-emerald-900">
                      {preg.codigo}
                    </span>
                    {preg.clave_respuesta && (
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-900">
                        Clave: {preg.clave_respuesta}
                      </span>
                    )}
                  </div>
                  <div className="font-semibold text-emerald-800">
                    {preg.competencia_nombre}
                  </div>
                  {(preg.texto_titulo || preg.situacion_titulo) && (
                    <div className="text-[11px] font-medium text-slate-700">
                      {preg.texto_titulo || preg.situacion_titulo}
                    </div>
                  )}
                  {(preg.enunciado || preg.nocion_matematica) && (
                    <div className="text-[11px] text-slate-600 line-clamp-2">
                      {preg.enunciado || preg.nocion_matematica}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-3">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Asignación Manual de {etiquetaCurricularCap}s por Criterio (Docente · EBR Secundaria)
                </h3>
                <p className="text-xs text-slate-600">
                  Seleccione manualmente una de las 3 capacidades de Escritura para cada criterio de la rúbrica.
                </p>
              </div>
              {!soloLectura && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={guardandoMapa}
                    onClick={handleGuardarMapaDocente}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>
                      {guardandoMapa ? 'Guardando...' : 'Guardar asignación'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {msgMapa && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>{msgMapa}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {preguntas.map((preg) => {
                const actual = draftMapa[preg.codigo];
                const compSel = actual?.competencia_id
                  ? String(actual.competencia_id)
                  : '';

                return (
                  <div
                    key={preg.codigo}
                    className="rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-emerald-900 shrink-0">
                        {preg.codigo}
                      </span>
                      <select
                        aria-label={`${etiquetaCurricularCap} de ${preg.codigo}`}
                        disabled={soloLectura}
                        value={compSel}
                        onChange={(e) =>
                          handleCambiarCompPreguntaDocente(
                            preg.codigo,
                            e.target.value
                          )
                        }
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-800 disabled:bg-slate-100"
                      >
                        <option value="">-- Sin asignar --</option>
                        {compArea.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* Tabla de matriz */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="matrix-scroll overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              {evaluacion.area === 'lectura' && evaluacion.estructura_textos && (
                <tr className="bg-emerald-900 text-white">
                  <th
                    colSpan={2}
                    className="sticky left-0 z-20 border-b border-r border-emerald-800 bg-emerald-900 px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider"
                  >
                    Agrupación por Textos
                  </th>
                  {evaluacion.estructura_textos.map((texto) => (
                    <th
                      key={texto.texto_num}
                      colSpan={texto.num_preguntas}
                      className="border-b border-r border-emerald-800 px-2 py-2 text-center text-[11px] font-bold tracking-wide"
                    >
                      {texto.titulo}
                    </th>
                  ))}
                  <th
                    colSpan={summaryColsCount}
                    className="border-b border-emerald-800 px-3 py-2 text-center text-[11px] font-semibold uppercase tracking-wider"
                  >
                    Resumen y Nivel de Logro
                  </th>
                  {!soloLectura && <th className="border-b border-emerald-800" />}
                </tr>
              )}

              <tr className="bg-slate-100 text-slate-700">
                <th className="sticky left-0 z-20 w-10 min-w-[40px] border-b border-r border-slate-200 bg-slate-100 px-2 py-2.5 text-center font-semibold">
                  N°
                </th>
                <th className="sticky left-[40px] z-20 min-w-[210px] max-w-[240px] border-b border-r border-slate-300 bg-slate-100 px-3 py-2.5 text-left font-semibold shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                  {modoPrivacidad ? 'CÓDIGO / INICIALES' : 'APELLIDOS Y NOMBRES'}
                </th>
                {preguntas.map((preg) => (
                  <th
                    key={preg.codigo}
                    title={
                      [
                        preg.texto_titulo || preg.situacion_titulo,
                        preg.competencia_nombre,
                        preg.capacidad_nombre,
                        preg.nocion_matematica,
                        preg.enunciado,
                        preg.desempeno_texto,
                        preg.clave_respuesta ? `Clave: ${preg.clave_respuesta}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || preg.codigo
                    }
                    className="min-w-[48px] border-b border-r border-slate-200 px-1 py-2 text-center font-mono text-[11px] font-semibold"
                  >
                    <div>{preg.etiqueta}</div>
                    {mostrarCompetencias && preg.competencia_id && (
                      <div className="font-sans text-[9px] font-medium text-emerald-700 leading-tight">
                        {etiquetaCortaComp(preg.competencia_id)}
                      </div>
                    )}
                  </th>
                ))}
                <th className="min-w-[54px] border-b border-r border-slate-200 bg-emerald-50/70 px-2 py-2.5 text-center font-semibold text-emerald-900">
                  ADEC.
                </th>
                {conParcial && (
                  <th className="min-w-[54px] border-b border-r border-slate-200 bg-amber-50/70 px-2 py-2.5 text-center font-semibold text-amber-900">
                    PARC.
                  </th>
                )}
                <th className="min-w-[54px] border-b border-r border-slate-200 bg-red-50/70 px-2 py-2.5 text-center font-semibold text-red-900">
                  INAD.
                </th>
                {conOmitida && (
                  <th className="min-w-[54px] border-b border-r border-slate-200 bg-slate-100 px-2 py-2.5 text-center font-semibold text-slate-700">
                    OMIT.
                  </th>
                )}
                <th className="min-w-[54px] border-b border-r border-slate-200 px-2 py-2.5 text-center font-semibold">
                  %
                </th>
                <th className="min-w-[138px] border-b border-r border-slate-200 px-2.5 py-2.5 text-center font-semibold">
                  NIVEL DE LOGRO
                </th>
                {!soloLectura && (
                  <th className="min-w-[74px] border-b border-slate-200 px-2 py-2.5 text-center font-semibold">
                    ACCIONES
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {estudiantes.length === 0 ? (
                <tr>
                  <td
                    colSpan={preguntas.length + 2 + summaryColsCount + (soloLectura ? 0 : 1)}
                    className="px-6 py-10 text-center text-sm text-slate-500"
                  >
                    Aún no hay estudiantes registrados en esta matriz.
                    {!soloLectura && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={handleAgregarClick}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Agregar primer estudiante</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                estudiantes.map((est, idx) => {
                  const resEst = resumen.por_estudiante[idx];
                  const nivel = resEst?.nivel_logro || 'PREVIO AL INICIO';
                  const colorNivel = COLORES_NIVEL[nivel];
                  const parcBrutoEst = conParcial
                    ? preguntas.reduce(
                        (acc, preg) =>
                          acc + (est.respuestas[preg.codigo] === 'P' ? 1 : 0),
                        0
                      )
                    : 0;
                  const nombreMostrado = modoPrivacidad
                    ? mascararNombreEstudiante(est.apellidos_nombres, est.orden || idx + 1)
                    : est.apellidos_nombres;

                  return (
                    <tr
                      key={est.id}
                      className="group hover:bg-emerald-50/40 transition-colors"
                    >
                      <td className="sticky left-0 z-10 border-r border-slate-200 bg-white group-hover:bg-slate-50 px-2 py-2 text-center font-mono tabular-nums text-slate-600">
                        {est.orden || idx + 1}
                      </td>
                      <td className="sticky left-[40px] z-10 border-r border-slate-300 bg-white group-hover:bg-slate-50 px-3 py-2 font-medium text-slate-900 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                        <div className="truncate max-w-[220px]" title={nombreMostrado}>
                          {nombreMostrado}
                        </div>
                      </td>

                      {preguntas.map((preg) => {
                        let val = est.respuestas[preg.codigo] || valorDefecto;
                        if (!conParcial && val === 'P') val = 'I';
                        if (!conOmitida && val === 'O') val = 'I';
                        const info = SIMBOLO_RESPUESTA[val];
                        return (
                          <td
                            key={preg.codigo}
                            className="border-r border-slate-200 p-0.5 text-center"
                          >
                            <button
                              type="button"
                              disabled={soloLectura}
                              onClick={() => handleCellClick(est.id, preg.codigo)}
                              title={`${preg.codigo}: ${info.nombre}`}
                              aria-label={`${nombreMostrado}, ${preg.codigo}: ${info.nombre}`}
                              className={`h-7 w-full min-w-[34px] rounded border text-xs transition-colors ${info.bgClass} ${info.textClass} ${info.borderClass} disabled:cursor-default`}
                            >
                              {info.simbolo}
                            </button>
                          </td>
                        );
                      })}

                      <td className="border-r border-slate-200 bg-emerald-50/40 px-2 py-2 text-center font-mono font-semibold tabular-nums text-emerald-900">
                        {resEst?.adecuadas ?? 0}
                      </td>
                      {conParcial && (
                        <td className="border-r border-slate-200 bg-amber-50/40 px-2 py-2 text-center font-mono font-semibold tabular-nums text-amber-900">
                          {parcBrutoEst}
                        </td>
                      )}
                      <td className="border-r border-slate-200 bg-red-50/40 px-2 py-2 text-center font-mono font-semibold tabular-nums text-red-900">
                        {resEst?.inadecuadas ?? 0}
                      </td>
                      {conOmitida && (
                        <td className="border-r border-slate-200 px-2 py-2 text-center font-mono font-semibold tabular-nums text-slate-700">
                          {resEst?.omitidas ?? 0}
                        </td>
                      )}
                      <td className="border-r border-slate-200 px-2 py-2 text-center font-mono font-semibold tabular-nums text-slate-900">
                        {resEst?.porcentaje_adecuadas ?? 0}%
                      </td>
                      <td
                        className={`border-r border-slate-200 px-2.5 py-2 text-center text-[11px] font-bold ${colorNivel.bg} ${colorNivel.text}`}
                      >
                        {etiquetaNivelLogro(nivel, modEv)}
                      </td>

                      {!soloLectura && (
                        <td className="px-2 py-1.5 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEstudianteEditar(est);
                                setModalEstudianteOpen(true);
                              }}
                              title="Editar respuestas del estudiante"
                              className="rounded p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-800"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEstudianteEliminar(est)}
                              title="Eliminar estudiante"
                              className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>

            {estudiantes.length > 0 && (
              <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-mono text-[11px] tabular-nums">
                <tr>
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-slate-100" />
                  <td className="sticky left-[40px] z-10 border-r border-slate-300 bg-slate-100 px-3 py-2 font-sans font-bold text-slate-800 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                    ADECUADAS (✔)
                  </td>
                  {resumen.por_pregunta.map((p) => (
                    <td
                      key={p.codigo}
                      className="border-r border-slate-200 px-1 py-1.5 text-center font-semibold text-emerald-800"
                    >
                      {p.adecuadas}
                    </td>
                  ))}
                  <td className="border-r border-slate-200 px-2 py-1.5 text-center font-bold text-emerald-900">
                    {resumen.totales_globales.adecuadas}
                  </td>
                  {conParcial && (
                    <td className="border-r border-slate-200 px-2 py-1.5 text-center font-bold text-amber-900">
                      {totalParcialesBruto}
                    </td>
                  )}
                  <td className="border-r border-slate-200 px-2 py-1.5 text-center font-bold text-red-900">
                    {resumen.totales_globales.inadecuadas}
                  </td>
                  {conOmitida && (
                    <td className="border-r border-slate-200 px-2 py-1.5 text-center font-bold text-slate-700">
                      {resumen.totales_globales.omitidas}
                    </td>
                  )}
                  <td className="border-r border-slate-200 px-2 py-1.5 text-center font-bold text-emerald-800">
                    {resumen.promedio_adecuadas_pct}%
                  </td>
                  <td
                    colSpan={soloLectura ? 1 : 2}
                    className="px-2 py-1.5 text-center font-sans text-slate-600"
                  >
                    Promedio aula
                  </td>
                </tr>

                {conParcial && (
                  <tr>
                    <td className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50" />
                    <td className="sticky left-[40px] z-10 border-r border-slate-300 bg-slate-50 px-3 py-1.5 font-sans font-medium text-slate-700 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                      PARCIALES (·)
                    </td>
                    {resumen.por_pregunta.map((p, pIdx) => (
                      <td
                        key={p.codigo}
                        className="border-r border-slate-200 px-1 py-1 text-center text-amber-800"
                      >
                        {parcialesPorPregunta[pIdx] ?? 0}
                      </td>
                    ))}
                    <td colSpan={summaryColsCount + (soloLectura ? 0 : 1)} />
                  </tr>
                )}

                <tr>
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50" />
                  <td className="sticky left-[40px] z-10 border-r border-slate-300 bg-slate-50 px-3 py-1.5 font-sans font-medium text-slate-700 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                    INADECUADAS (X)
                  </td>
                  {resumen.por_pregunta.map((p) => (
                    <td
                      key={p.codigo}
                      className="border-r border-slate-200 px-1 py-1 text-center text-red-800"
                    >
                      {p.inadecuadas}
                    </td>
                  ))}
                  <td colSpan={summaryColsCount + (soloLectura ? 0 : 1)} />
                </tr>

                {conOmitida && (
                  <tr>
                    <td className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50" />
                    <td className="sticky left-[40px] z-10 border-r border-slate-300 bg-slate-50 px-3 py-1.5 font-sans font-medium text-slate-700 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                      OMITIDAS (-)
                    </td>
                    {resumen.por_pregunta.map((p) => (
                      <td
                        key={p.codigo}
                        className="border-r border-slate-200 px-1 py-1 text-center text-slate-600"
                      >
                        {p.omitidas}
                      </td>
                    ))}
                    <td colSpan={summaryColsCount + (soloLectura ? 0 : 1)} />
                  </tr>
                )}

                <tr className="bg-emerald-50/70">
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-emerald-50" />
                  <td className="sticky left-[40px] z-10 border-r border-slate-300 bg-emerald-50 px-3 py-2 font-sans font-bold text-emerald-950 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.08)]">
                    % DE LOGRO POR ÍTEM
                  </td>
                  {resumen.por_pregunta.map((p) => (
                    <td
                      key={p.codigo}
                      className={`border-r border-slate-200 px-1 py-2 text-center font-bold ${
                        p.porcentaje_logro < 40
                          ? 'text-red-700'
                          : p.porcentaje_logro >= 70
                          ? 'text-emerald-800'
                          : 'text-emerald-700'
                      }`}
                    >
                      {Math.round(p.porcentaje_logro)}%
                    </td>
                  ))}
                  <td colSpan={summaryColsCount + (soloLectura ? 0 : 1)} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      <EstudianteModal
        open={modalEstudianteOpen}
        evaluacion={evaluacion}
        competencias={competencias}
        plantilla={plantilla}
        estudianteEditar={estudianteEditar}
        onGuardar={onGuardarEstudiante}
        onClose={() => setModalEstudianteOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(estudianteEliminar)}
        titulo="Eliminar estudiante de la matriz"
        mensaje={`¿Confirma eliminar a "${estudianteEliminar?.apellidos_nombres}" y todas sus respuestas registradas? Esta acción no se puede deshacer.`}
        cargando={eliminando}
        onConfirm={confirmarEliminacion}
        onCancel={() => setEstudianteEliminar(null)}
      />
    </div>
  );
};
