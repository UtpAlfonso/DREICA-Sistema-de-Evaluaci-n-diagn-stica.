import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';
import {
  AREAS_POR_MODALIDAD,
  AreaEvaluacion,
  ConsolidadoItem,
  Evaluacion,
  GRADOS_POR_MODALIDAD,
  GradoEscolar,
  Institucion,
  MODALIDADES_CONFIG,
  MODALIDADES_LISTA,
  ModalidadEducativa,
  PALETA_NIVELES,
} from '../types/ecre';
import { AgregadoGradoArea } from '../utils/calculations';
import { api } from '../services/api';
import {
  etiquetaArea,
  etiquetaAreaMayus,
  exportarConsolidadoUGELCSV,
  exportarConsolidadoUGELExcel,
} from '../utils/exports';
import { BloquesGraficos } from './BloquesGraficos';
import { PanelDirectivo } from './PanelDirectivo';

interface PanelUgelProps {
  modalidad?: ModalidadEducativa;
  permitirCambiarModalidad?: boolean;
  onCambiarModalidad?: (m: ModalidadEducativa) => void;
  habilitarEscritura?: boolean;
  ugelAsignada?: string | null;
  onAbrirFichaSoloLectura: (evaluacion: Evaluacion) => void;
}

type TabUgel = 'consolidado' | 'preguntas_comp' | 'graficos';

type SortKey =
  | 'distrito'
  | 'codigo_modular'
  | 'nombre'
  | 'grado'
  | 'area'
  | 'evaluados'
  | 'adecuadas_pct'
  | 'satisfactorio';

export const PanelUgel: React.FC<PanelUgelProps> = ({
  modalidad = 'EBA',
  permitirCambiarModalidad = false,
  onCambiarModalidad,
  ugelAsignada,
  onAbrirFichaSoloLectura,
}) => {
  const ugelFija =
    ugelAsignada && ugelAsignada !== 'TODAS' ? ugelAsignada : '';
  const [modalidadLocal, setModalidadLocal] = useState<ModalidadEducativa>(modalidad);
  useEffect(() => {
    setModalidadLocal(modalidad);
  }, [modalidad]);

  const modalidadActiva = permitirCambiarModalidad
    ? onCambiarModalidad
      ? modalidad
      : modalidadLocal
    : modalidad;
  const cambiarModalidad = (m: ModalidadEducativa) => {
    setFiltroGrado('');
    setAreaTabTabla('TODAS');
    setIeInspeccion(null);
    setPagina(1);
    if (onCambiarModalidad) {
      onCambiarModalidad(m);
    } else {
      setModalidadLocal(m);
    }
  };

  const modConfig = MODALIDADES_CONFIG[modalidadActiva];
  const gradosModalidad = GRADOS_POR_MODALIDAD[modalidadActiva];
  const areasDisponibles = AREAS_POR_MODALIDAD[modalidadActiva];

  const [tab, setTab] = useState<TabUgel>('consolidado');
  const [areaTabTabla, setAreaTabTabla] = useState<'TODAS' | AreaEvaluacion>('TODAS');
  const [areaTabPreg, setAreaTabPreg] = useState<AreaEvaluacion>(areasDisponibles[0]);
  const [gradoTabPreg, setGradoTabPreg] = useState<GradoEscolar>(gradosModalidad[0]);

  useEffect(() => {
    if (!areasDisponibles.includes(areaTabPreg)) {
      setAreaTabPreg(areasDisponibles[0]);
    }
    if (!gradosModalidad.includes(gradoTabPreg)) {
      setGradoTabPreg(gradosModalidad[0]);
    }
    if (areaTabTabla !== 'TODAS' && !areasDisponibles.includes(areaTabTabla)) {
      setAreaTabTabla('TODAS');
    }
  }, [modalidadActiva, areasDisponibles, gradosModalidad, areaTabPreg, gradoTabPreg, areaTabTabla]);

  const areaActivaPreg = areasDisponibles.includes(areaTabPreg)
    ? areaTabPreg
    : areasDisponibles[0];
  const gradoActivoPreg = gradosModalidad.includes(gradoTabPreg)
    ? gradoTabPreg
    : gradosModalidad[0];

  const [items, setItems] = useState<ConsolidadoItem[]>([]);
  const [bloques, setBloques] = useState<Record<
    AreaEvaluacion,
    Record<GradoEscolar, AgregadoGradoArea>
  > | null>(null);
  const [catalogoTotal, setCatalogoTotal] = useState(0);
  const [ieRegistradas, setIeRegistradas] = useState(0);
  const [cargando, setCargando] = useState(true);

  const [ieInspeccion, setIeInspeccion] = useState<string | null>(null);

  const [filtroUgel, setFiltroUgel] = useState(ugelFija);
  useEffect(() => {
    setFiltroUgel(ugelFija);
    setPagina(1);
  }, [ugelFija]);
  const [filtroProvincia, setFiltroProvincia] = useState('');
  const [filtroDistrito, setFiltroDistrito] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroGrado, setFiltroGrado] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const [sortKey, setSortKey] = useState<SortKey>('adecuadas_pct');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [pagina, setPagina] = useState(1);
  const porPagina = 12;

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const res = await api.obtenerConsolidadoUGEL({
        modalidad: modalidadActiva,
        ugel: filtroUgel,
        provincia: filtroProvincia,
        distrito: filtroDistrito,
        tipo: filtroTipo,
        grado: filtroGrado,
        estado: filtroEstado,
        q: busqueda,
      });
      setItems(res.items || []);
      setBloques(res.bloques || null);
      setCatalogoTotal(res.catalogo_total || 0);
      setIeRegistradas(res.ie_registradas || 0);
    } finally {
      setCargando(false);
    }
  }, [
    modalidadActiva,
    filtroUgel,
    filtroProvincia,
    filtroDistrito,
    filtroTipo,
    filtroGrado,
    filtroEstado,
    busqueda,
  ]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const [todasIeCatalogo, setTodasIeCatalogo] = useState<Institucion[]>([]);
  useEffect(() => {
    api.listarInstituciones(modalidadActiva).then(setTodasIeCatalogo).catch(() => {});
  }, [modalidadActiva]);

  const opcionesFiltros = useMemo(() => {
    const base = todasIeCatalogo.length ? todasIeCatalogo : items.map((i) => i.institucion);
    return {
      ugeles: Array.from(new Set(base.map((i) => i.ugel))).sort(),
      provincias: Array.from(new Set(base.map((i) => i.provincia))).sort(),
      distritos: Array.from(new Set(base.map((i) => i.distrito))).sort(),
    };
  }, [todasIeCatalogo, items]);

  const filtradosPorPestana = useMemo(() => {
    if (areaTabTabla === 'TODAS') return items;
    return items.filter((i) => i.evaluacion.area === areaTabTabla);
  }, [items, areaTabTabla]);

  const ordenados = useMemo(() => {
    const copia = [...filtradosPorPestana];
    copia.sort((a, b) => {
      let va: string | number = '';
      let vb: string | number = '';
      switch (sortKey) {
        case 'distrito':
          va = a.institucion.distrito;
          vb = b.institucion.distrito;
          break;
        case 'codigo_modular':
          va = a.institucion.codigo_modular;
          vb = b.institucion.codigo_modular;
          break;
        case 'nombre':
          va = a.institucion.nombre;
          vb = b.institucion.nombre;
          break;
        case 'grado':
          va = gradosModalidad.indexOf(a.evaluacion.grado);
          vb = gradosModalidad.indexOf(b.evaluacion.grado);
          break;
        case 'area':
          va = a.evaluacion.area;
          vb = b.evaluacion.area;
          break;
        case 'evaluados':
          va = a.evaluacion.evaluados;
          vb = b.evaluacion.evaluados;
          break;
        case 'adecuadas_pct':
          va = a.resumen.totales_globales.adecuadas_pct;
          vb = b.resumen.totales_globales.adecuadas_pct;
          break;
        case 'satisfactorio':
          va = a.resumen.niveles.SATISFACTORIO;
          vb = b.resumen.niveles.SATISFACTORIO;
          break;
      }
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });
    return copia;
  }, [filtradosPorPestana, sortKey, sortDir, gradosModalidad]);

  const totalPaginas = Math.max(1, Math.ceil(ordenados.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const paginados = ordenados.slice(
    (paginaActual - 1) * porPagina,
    paginaActual * porPagina
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const totales = useMemo(() => {
    const sum = {
      matriculados: 0,
      evaluados: 0,
      adecuadas: 0,
      parciales: 0,
      inadecuadas: 0,
      omitidas: 0,
      celdas: 0,
      previo: 0,
      inicio: 0,
      proceso: 0,
      satisfactorio: 0,
    };
    filtradosPorPestana.forEach(({ evaluacion, resumen }) => {
      sum.matriculados += evaluacion.matriculados;
      sum.evaluados += evaluacion.evaluados;
      sum.adecuadas += resumen.totales_globales.adecuadas;
      sum.parciales += resumen.totales_globales.parciales;
      sum.inadecuadas += resumen.totales_globales.inadecuadas;
      sum.omitidas += resumen.totales_globales.omitidas;
      sum.celdas += resumen.totales_globales.total_celdas;
      sum.previo += resumen.niveles['PREVIO AL INICIO'];
      sum.inicio += resumen.niveles.INICIO;
      sum.proceso += resumen.niveles.PROCESO;
      sum.satisfactorio += resumen.niveles.SATISFACTORIO;
    });
    return {
      ...sum,
      adecuadas_pct: sum.celdas
        ? Number(((sum.adecuadas / sum.celdas) * 100).toFixed(1))
        : 0,
      parciales_pct: sum.celdas
        ? Number(((sum.parciales / sum.celdas) * 100).toFixed(1))
        : 0,
      inadecuadas_pct: sum.celdas
        ? Number(((sum.inadecuadas / sum.celdas) * 100).toFixed(1))
        : 0,
      omitidas_pct: sum.celdas
        ? Number(((sum.omitidas / sum.celdas) * 100).toFixed(1))
        : 0,
    };
  }, [filtradosPorPestana]);

  const extrasUgelData = useMemo(() => {
    const porDistritoMap = new Map<string, { ad: number; tot: number }>();
    const porTipoMap = new Map<string, { ad: number; tot: number }>();
    const porUgelMap = new Map<string, { ad: number; tot: number }>();
    const porIeRanking = new Map<
      string,
      { nombre: string; ad: number; tot: number }
    >();

    items.forEach(({ institucion, resumen }) => {
      const d = institucion.distrito;
      const curD = porDistritoMap.get(d) || { ad: 0, tot: 0 };
      curD.ad += resumen.totales_globales.adecuadas;
      curD.tot += resumen.totales_globales.total_celdas;
      porDistritoMap.set(d, curD);

      const t = institucion.tipo_ie;
      const curT = porTipoMap.get(t) || { ad: 0, tot: 0 };
      curT.ad += resumen.totales_globales.adecuadas;
      curT.tot += resumen.totales_globales.total_celdas;
      porTipoMap.set(t, curT);

      const u = institucion.ugel;
      const curU = porUgelMap.get(u) || { ad: 0, tot: 0 };
      curU.ad += resumen.totales_globales.adecuadas;
      curU.tot += resumen.totales_globales.total_celdas;
      porUgelMap.set(u, curU);

      const curIe = porIeRanking.get(institucion.codigo_modular) || {
        nombre: institucion.nombre.replace('CEBA ', '').replace('I.E. ', ''),
        ad: 0,
        tot: 0,
      };
      curIe.ad += resumen.totales_globales.adecuadas;
      curIe.tot += resumen.totales_globales.total_celdas;
      porIeRanking.set(institucion.codigo_modular, curIe);
    });

    const rankingList = Array.from(porIeRanking.values())
      .map((x) => ({
        nombre: x.nombre,
        pct: x.tot ? Number(((x.ad / x.tot) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.pct - a.pct);

    return {
      distritos: Array.from(porDistritoMap.entries()).map(([k, v]) => ({
        label: k,
        pct: v.tot ? Number(((v.ad / v.tot) * 100).toFixed(1)) : 0,
      })),
      tipos: Array.from(porTipoMap.entries()).map(([k, v]) => ({
        label: k,
        pct: v.tot ? Number(((v.ad / v.tot) * 100).toFixed(1)) : 0,
      })),
      ugeles: Array.from(porUgelMap.entries()).map(([k, v]) => ({
        label: k,
        pct: v.tot ? Number(((v.ad / v.tot) * 100).toFixed(1)) : 0,
      })),
      ranking: rankingList,
    };
  }, [items]);

  if (ieInspeccion) {
    return (
      <PanelDirectivo
        codigoModular={ieInspeccion}
        modalidad={modalidadActiva}
        habilitarEscritura={modConfig.tieneEscritura}
        soloLectura={true}
        onVolver={() => setIeInspeccion(null)}
        onAbrirFichaSoloLectura={onAbrirFichaSoloLectura}
      />
    );
  }

  const tituloAlcance =
    ugelFija || filtroUgel || 'TODAS LAS UGEL (REGIÓN ICA)';
  const labelPrevio =
    modalidadActiva === 'EBR_SECUNDARIA'
      ? 'Antes del proceso'
      : 'Previo al inicio';

  const extrasUgelSlot = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div
        data-chart-title="U1 · Avance de registro de I.E. del catálogo BD-IIEE"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-slate-900">
          U1 · Cobertura de I.E. ({modConfig.nombreCorto}: {ieRegistradas}/{catalogoTotal})
        </h3>
        <div className="mx-auto h-52 max-w-[240px]">
          <Doughnut
            data={{
              labels: ['I.E. con registro', 'I.E. pendientes'],
              datasets: [
                {
                  data: [ieRegistradas, Math.max(0, catalogoTotal - ieRegistradas)],
                  backgroundColor: ['#16A34A', '#94A3B8'],
                  borderWidth: 2,
                  borderColor: '#FFFFFF',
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
      </div>

      <div
        data-chart-title="U2 · Comparativo por Distrito (% de Adecuadas)"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-slate-900">
          U2 · Comparativo por Distrito (% Adecuadas)
        </h3>
        <div className="h-52">
          <Bar
            data={{
              labels: extrasUgelData.distritos.map((d) => d.label),
              datasets: [
                {
                  label: '% Adecuadas',
                  data: extrasUgelData.distritos.map((d) => d.pct),
                  backgroundColor: '#1D4ED8',
                  borderRadius: 5,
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
        data-chart-title="U3 · Comparativo por Tipo de I.E. (Pública vs Privada)"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-slate-900">
          U3 · Comparativo por Tipo de I.E. (Pública vs Privada)
        </h3>
        <div className="h-52">
          <Bar
            data={{
              labels: extrasUgelData.tipos.map((t) => t.label),
              datasets: [
                {
                  label: '% Adecuadas',
                  data: extrasUgelData.tipos.map((t) => t.pct),
                  backgroundColor: ['#1E3A8A', '#0284C7'],
                  borderRadius: 5,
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
        data-chart-title="U4 · Ranking de I.E. por % de Adecuadas"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-slate-900">
          U4 · Ranking de I.E. por % de Adecuadas
        </h3>
        <div className="h-52">
          <Bar
            data={{
              labels: extrasUgelData.ranking.map((r) => r.nombre),
              datasets: [
                {
                  label: '% Adecuadas',
                  data: extrasUgelData.ranking.map((r) => r.pct),
                  backgroundColor: '#16A34A',
                  borderRadius: 5,
                },
              ],
            }}
            options={{
              indexAxis: 'y',
              responsive: true,
              maintainAspectRatio: false,
              scales: { x: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%` } } },
              plugins: { legend: { display: false } },
            }}
          />
        </div>
      </div>

      <div
        data-chart-title="U5 · Comparativo entre UGEL (% Adecuadas)"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-slate-900">
          U5 · Comparativo por UGEL (% de Adecuadas)
        </h3>
        <div className="h-52">
          <Bar
            data={{
              labels: extrasUgelData.ugeles.map((u) => u.label),
              datasets: [
                {
                  label: '% Adecuadas',
                  data: extrasUgelData.ugeles.map((u) => u.pct),
                  backgroundColor: '#2563EB',
                  borderRadius: 5,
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
        data-chart-title="U6/U7 · Distribución Global de Niveles de Logro UGEL"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h3 className="font-display text-sm font-bold text-slate-900">
          U6/U7 · Distribución Global de Niveles de Logro ({tituloAlcance})
        </h3>
        <div className="mx-auto h-52 max-w-[260px]">
          <Doughnut
            data={{
              labels: [labelPrevio, 'Inicio', 'Proceso', 'Satisfactorio'],
              datasets: [
                {
                  data: [
                    totales.previo,
                    totales.inicio,
                    totales.proceso,
                    totales.satisfactorio,
                  ],
                  backgroundColor: [
                    PALETA_NIVELES['PREVIO AL INICIO'],
                    PALETA_NIVELES.INICIO,
                    PALETA_NIVELES.PROCESO,
                    PALETA_NIVELES.SATISFACTORIO,
                  ],
                  borderColor: '#FFFFFF',
                  borderWidth: 2,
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
      </div>
    </div>
  );

  const agActivoPreg = bloques?.[areaActivaPreg]?.[gradoActivoPreg];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              DRE Ica · Panel Consolidado UGEL · Solo Lectura
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Consolidado Regional ECRE Diagnóstica 2026 · {modConfig.nombre}
            </h1>
            <p className="text-sm text-slate-600">
              {modConfig.descripcion}
            </p>

            {permitirCambiarModalidad ? (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/70 p-1 text-xs">
                  {MODALIDADES_LISTA.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => cambiarModalidad(m)}
                      className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                        modalidadActiva === m
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white/80'
                      }`}
                    >
                      {MODALIDADES_CONFIG[m].nombreCorto}
                    </button>
                  ))}
                </div>
                {ugelFija && (
                  <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900">
                    Jurisdicción asignada: {ugelFija}
                  </span>
                )}
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900">
                <span>
                  Especialista UGEL exclusivo · {modConfig.nombre}
                  {ugelFija ? ` · ${ugelFija}` : ''}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportarConsolidadoUGELExcel(
                  items,
                  bloques || undefined,
                  modConfig.tieneEscritura,
                  modalidadActiva
                )
              }
              disabled={items.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Exportar Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => exportarConsolidadoUGELCSV(items, modalidadActiva)}
              disabled={items.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-emerald-700" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-emerald-50/80 p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('consolidado')}
            className={`rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
              tab === 'consolidado'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tablas Consolidadas por Área
          </button>
          <button
            type="button"
            onClick={() => setTab('preguntas_comp')}
            className={`rounded-md px-3.5 py-1.5 font-semibold transition-colors ${
              tab === 'preguntas_comp'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {modalidadActiva === 'EBR_SECUNDARIA' ||
            modalidadActiva === 'EBR_PRIMARIA' ||
            modalidadActiva === 'EBA'
              ? 'Preguntas y Competencias (DATOS)'
              : 'Resultados por Pregunta (DATOS)'}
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
            Gráficos UGEL (
            {modalidadActiva === 'EBR_SECUNDARIA' ||
            modalidadActiva === 'EBR_PRIMARIA' ||
            modalidadActiva === 'EBA'
              ? 'Bloques A, B, C'
              : 'Bloques A y B'}{' '}
            + U1–U7)
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          <div className="lg:col-span-2 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
              placeholder="Buscar por código modular, I.E. o docente..."
              aria-label="Buscar en consolidado"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar por UGEL"
            disabled={Boolean(ugelFija)}
            value={ugelFija || filtroUgel}
            onChange={(e) => {
              if (ugelFija) return;
              setFiltroUgel(e.target.value);
              setPagina(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 disabled:bg-slate-100 disabled:font-semibold disabled:text-emerald-900"
          >
            {ugelFija ? (
              <option value={ugelFija}>{ugelFija}</option>
            ) : (
              <>
                <option value="">Todas las UGEL</option>
                {opcionesFiltros.ugeles.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </>
            )}
          </select>

          <select
            aria-label="Filtrar por Provincia"
            value={filtroProvincia}
            onChange={(e) => {
              setFiltroProvincia(e.target.value);
              setPagina(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
          >
            <option value="">Todas las provincias</option>
            {opcionesFiltros.provincias.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por Distrito"
            value={filtroDistrito}
            onChange={(e) => {
              setFiltroDistrito(e.target.value);
              setPagina(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
          >
            <option value="">Todos los distritos</option>
            {opcionesFiltros.distritos.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por Grado"
            value={filtroGrado}
            onChange={(e) => {
              setFiltroGrado(e.target.value);
              setPagina(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
          >
            <option value="">Todos los grados</option>
            {gradosModalidad.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Filtrar por Tipo IE"
              value={filtroTipo}
              onChange={(e) => {
                setFiltroTipo(e.target.value);
                setPagina(1);
              }}
              className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-800"
            >
              <option value="">Tipo IE</option>
              <option value="PÚBLICA">PÚBLICA</option>
              <option value="PRIVADA">PRIVADA</option>
            </select>

            <select
              aria-label="Filtrar por Estado"
              value={filtroEstado}
              onChange={(e) => {
                setFiltroEstado(e.target.value);
                setPagina(1);
              }}
              className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-800"
            >
              <option value="">Estado</option>
              <option value="enviado">Enviado</option>
              <option value="borrador">Borrador</option>
            </select>
          </div>
        </div>
      </div>

      {tab === 'consolidado' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAreaTabTabla('TODAS');
                setPagina(1);
              }}
              className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${
                areaTabTabla === 'TODAS'
                  ? 'border-emerald-700 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              TODAS ({items.length})
            </button>
            {areasDisponibles.map((ar) => (
              <button
                key={ar}
                type="button"
                onClick={() => {
                  setAreaTabTabla(ar);
                  setPagina(1);
                }}
                className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${
                  areaTabTabla === ar
                    ? 'border-emerald-700 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {etiquetaAreaMayus(ar, modalidadActiva)} (
                {items.filter((i) => i.evaluacion.area === ar).length})
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="matrix-scroll overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead className="bg-emerald-900 text-white">
                  <tr>
                    <th className="px-2.5 py-3 text-center font-semibold">N°</th>
                    <th className="px-3 py-3 text-left font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('distrito')}
                        className="inline-flex items-center gap-1 hover:text-emerald-200"
                      >
                        <span>Distrito</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-center font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('codigo_modular')}
                        className="inline-flex items-center gap-1 hover:text-emerald-200"
                      >
                        <span>Cód. Modular</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="min-w-[190px] px-3 py-3 text-left font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('nombre')}
                        className="inline-flex items-center gap-1 hover:text-emerald-200"
                      >
                        <span>Nombre de I.E.</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-2.5 py-3 text-center font-semibold">Tipo I.E.</th>
                    <th className="px-2.5 py-3 text-center font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('grado')}
                        className="inline-flex items-center gap-1 hover:text-emerald-200"
                      >
                        <span>Grado</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-2.5 py-3 text-center font-semibold">Sección</th>
                    <th className="px-3 py-3 text-left font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('area')}
                        className="inline-flex items-center gap-1 hover:text-emerald-200"
                      >
                        <span>Área</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-2.5 py-3 text-left font-semibold">UGEL</th>
                    <th className="px-2.5 py-3 text-right font-semibold">Matric.</th>
                    <th className="px-2.5 py-3 text-right font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('evaluados')}
                        className="inline-flex items-center gap-1 hover:text-emerald-200"
                      >
                        <span>Eval.</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-semibold text-emerald-200">
                      <button
                        type="button"
                        onClick={() => toggleSort('adecuadas_pct')}
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        <span>Adecuadas</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-3 py-3 text-right font-semibold text-red-200">
                      Inadecuadas
                    </th>
                    <th className="px-3 py-3 text-right font-semibold text-slate-300">
                      Omitidas
                    </th>
                    <th className="px-2 py-3 text-center font-semibold">
                      {modalidadActiva === 'EBR_SECUNDARIA' ? 'Antes proc.' : 'Previo'}
                    </th>
                    <th className="px-2 py-3 text-center font-semibold">Inicio</th>
                    <th className="px-2 py-3 text-center font-semibold">Proceso</th>
                    <th className="px-2 py-3 text-center font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('satisfactorio')}
                        className="inline-flex items-center gap-1 hover:text-emerald-200"
                      >
                        <span>Satisf.</span>
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-2.5 py-3 text-center font-semibold">Estado</th>
                    <th className="px-2.5 py-3 text-center font-semibold">PDF</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {cargando ? (
                    <tr>
                      <td colSpan={20} className="px-6 py-10 text-center text-slate-500">
                        Cargando consolidado regional...
                      </td>
                    </tr>
                  ) : paginados.length === 0 ? (
                    <tr>
                      <td colSpan={20} className="px-6 py-10 text-center text-slate-500">
                        No se encontraron fichas para {modConfig.nombreCorto} con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    paginados.map((item, idx) => {
                      const { evaluacion, institucion, resumen } = item;
                      const g = resumen.totales_globales;
                      return (
                        <tr
                          key={evaluacion.id}
                          onClick={() => setIeInspeccion(institucion.codigo_modular)}
                          className="cursor-pointer hover:bg-emerald-50/50 transition-colors"
                          title="Clic para ver el consolidado completo de la I.E. en modo solo lectura"
                        >
                          <td className="px-2.5 py-2.5 text-center font-mono tabular-nums text-slate-500">
                            {(paginaActual - 1) * porPagina + idx + 1}
                          </td>
                          <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                            {institucion.distrito}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono font-semibold text-emerald-800">
                            {institucion.codigo_modular}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-900">
                            {institucion.nombre}
                          </td>
                          <td className="px-2.5 py-2.5 text-center text-slate-600">
                            {institucion.tipo_ie}
                          </td>
                          <td className="px-2.5 py-2.5 text-center text-slate-700 font-semibold">
                            {evaluacion.grado}
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-semibold text-slate-800">
                            {evaluacion.seccion}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap font-medium text-emerald-800">
                            {etiquetaArea(evaluacion.area, evaluacion.modalidad || modalidadActiva)}
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap text-slate-600">
                            {institucion.ugel}
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                            {evaluacion.matriculados}
                          </td>
                          <td className="px-2.5 py-2.5 text-right font-mono tabular-nums font-semibold">
                            {evaluacion.evaluados}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-800 font-semibold whitespace-nowrap">
                            {g.adecuadas} ({g.adecuadas_pct}%)
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-red-800 whitespace-nowrap">
                            {g.inadecuadas} ({g.inadecuadas_pct}%)
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {g.omitidas} ({g.omitidas_pct}%)
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono tabular-nums font-semibold text-red-700">
                            {resumen.niveles['PREVIO AL INICIO']}
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono tabular-nums font-semibold text-orange-700">
                            {resumen.niveles.INICIO}
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono tabular-nums font-semibold text-yellow-700">
                            {resumen.niveles.PROCESO}
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono tabular-nums font-semibold text-emerald-700">
                            {resumen.niveles.SATISFACTORIO}
                          </td>
                          <td className="px-2.5 py-2.5 text-center text-[11px] font-semibold uppercase">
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
                          <td className="px-2.5 py-2.5 text-center">
                            {evaluacion.pdf_nombre ? (
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  onAbrirFichaSoloLectura(evaluacion);
                                }}
                                title={`Ver ficha y PDF: ${evaluacion.pdf_nombre}`}
                                className="inline-flex items-center justify-center rounded bg-red-50 p-1 text-red-700 hover:bg-red-100"
                              >
                                <FileText className="h-4 w-4" />
                              </button>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>

                {ordenados.length > 0 && (
                  <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-mono text-xs font-bold tabular-nums text-slate-900">
                    <tr>
                      <td colSpan={9} className="px-3 py-3 text-left font-sans">
                        TOTALES Y PROMEDIOS ({ordenados.length} fichas)
                      </td>
                      <td className="px-2.5 py-3 text-right">{totales.matriculados}</td>
                      <td className="px-2.5 py-3 text-right">{totales.evaluados}</td>
                      <td className="px-3 py-3 text-right text-emerald-800 whitespace-nowrap">
                        {totales.adecuadas} ({totales.adecuadas_pct}%)
                      </td>
                      <td className="px-3 py-3 text-right text-red-800 whitespace-nowrap">
                        {totales.inadecuadas} ({totales.inadecuadas_pct}%)
                      </td>
                      <td className="px-3 py-3 text-right text-slate-600 whitespace-nowrap">
                        {totales.omitidas} ({totales.omitidas_pct}%)
                      </td>
                      <td className="px-2 py-3 text-center text-red-700">{totales.previo}</td>
                      <td className="px-2 py-3 text-center text-orange-700">{totales.inicio}</td>
                      <td className="px-2 py-3 text-center text-yellow-700">{totales.proceso}</td>
                      <td className="px-2 py-3 text-center text-emerald-700">
                        {totales.satisfactorio}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Mostrando {paginados.length} de {ordenados.length} fichas · Haga
                clic en una fila para inspeccionar el consolidado completo de esa I.E. · En reportes estadísticos, Parcial (·) se computa en Inadecuadas (X).
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={paginaActual <= 1}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Anterior</span>
                </button>
                <span className="font-mono">
                  Pág. {paginaActual} / {totalPaginas}
                </span>
                <button
                  type="button"
                  disabled={paginaActual >= totalPaginas}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'preguntas_comp' && bloques && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              {areasDisponibles.map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => setAreaTabPreg(ar)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    areaActivaPreg === ar
                      ? 'border-emerald-700 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {etiquetaAreaMayus(ar, modalidadActiva)}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {gradosModalidad.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradoTabPreg(g)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    gradoActivoPreg === g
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
                RESULTADOS POR PREGUNTA UGEL · {etiquetaAreaMayus(areaActivaPreg, modalidadActiva)} ({gradoActivoPreg})
              </h3>
              <div className="max-h-96 overflow-y-auto rounded-lg border border-slate-200">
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
                    {(agActivoPreg?.por_pregunta || []).map((p) => (
                      <tr key={p.codigo}>
                        <td className="px-2.5 py-1.5 font-semibold">{p.codigo}</td>
                        <td className="px-2.5 py-1.5 text-right text-emerald-800">
                          {p.adecuadas}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-red-800">
                          {p.inadecuadas}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-slate-600">
                          {p.omitidas}
                        </td>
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
                  DATOS DE {areaActivaPreg === 'matematica' || modalidadActiva === 'EBA' ? 'COMPETENCIAS' : 'CAPACIDADES'} UGEL · {etiquetaAreaMayus(areaActivaPreg, modalidadActiva)} ({gradoActivoPreg})
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full border-collapse text-xs font-mono tabular-nums">
                    <thead className="bg-slate-100 font-sans text-slate-700">
                      <tr>
                        <th className="px-3 py-2 text-left">
                          {areaActivaPreg === 'matematica' || modalidadActiva === 'EBA'
                            ? 'Competencia'
                            : 'Capacidad'}
                        </th>
                        <th className="px-2.5 py-2 text-right">Adec.</th>
                        <th className="px-2.5 py-2 text-right">Inad.</th>
                        <th className="px-2.5 py-2 text-right">Omit.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(agActivoPreg?.por_competencia || []).map((c) => (
                        <tr key={c.competencia_id}>
                          <td className="px-3 py-2 font-sans text-slate-800">{c.nombre}</td>
                          <td className="px-2.5 py-2 text-right font-semibold text-emerald-800">
                            {c.adecuadas} ({c.adecuadas_pct}%)
                          </td>
                          <td className="px-2.5 py-2 text-right text-red-800">
                            {c.inadecuadas} ({c.inadecuadas_pct}%)
                          </td>
                          <td className="px-2.5 py-2 text-right text-slate-600">
                            {c.omitidas} ({c.omitidas_pct}%)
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

      {tab === 'graficos' && bloques && (
        <BloquesGraficos
          bloques={bloques}
          tituloAlcance={tituloAlcance}
          modalidad={modalidadActiva}
          extrasSlot={extrasUgelSlot}
        />
      )}
    </div>
  );
};
