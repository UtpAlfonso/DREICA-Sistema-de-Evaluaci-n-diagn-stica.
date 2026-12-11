import React, { useRef, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Title,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { AlertTriangle, Award, Download, FileDown } from 'lucide-react';
import {
  Evaluacion,
  MODALIDADES_CONFIG,
  PALETA_NIVELES,
  PALETA_RESPUESTAS,
  ResumenEvaluacion,
} from '../types/ecre';
import { permiteOmitidaArea } from '../utils/calculations';
import { etiquetaArea, exportarGraficosAPDF } from '../utils/exports';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface GraficosEvaluacionProps {
  evaluacion: Evaluacion;
  resumen: ResumenEvaluacion;
}

function descargarCanvas(canvasId: string, nombreArchivo: string) {
  const wrap = document.getElementById(canvasId);
  const canvas = wrap?.querySelector('canvas');
  if (!canvas) return;
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png', 1.0);
  a.download = nombreArchivo;
  a.click();
}

export const GraficosEvaluacion: React.FC<GraficosEvaluacionProps> = ({
  evaluacion,
  resumen,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [modoCantidad, setModoCantidad] = useState<'pct' | 'cant'>('pct');

  const modEv = evaluacion.modalidad || 'EBA';
  const conParcial = false; // En gráficos estadísticos, Parcial (·) se computa como Inadecuada (X)
  const conOmitida = permiteOmitidaArea(evaluacion);
  const labelPrevio =
    modEv === 'EBR_SECUNDARIA' ? 'Antes del proceso' : 'Previo al inicio';
  const mostrarD7 =
    modEv === 'EBR_SECUNDARIA' || modEv === 'EBR_PRIMARIA' || modEv === 'EBA';

  if (resumen.total_estudiantes_registrados === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-medium text-slate-700">
          Registre al menos un estudiante en la matriz para generar los gráficos
          estadísticos D1–D10.
        </p>
      </div>
    );
  }

  const totalNiveles =
    resumen.niveles['PREVIO AL INICIO'] +
    resumen.niveles.INICIO +
    resumen.niveles.PROCESO +
    resumen.niveles.SATISFACTORIO;

  const nivelesOrden = [
    resumen.niveles['PREVIO AL INICIO'],
    resumen.niveles.INICIO,
    resumen.niveles.PROCESO,
    resumen.niveles.SATISFACTORIO,
  ];
  const nivelesPct = nivelesOrden.map((n) =>
    totalNiveles > 0 ? Number(((n / totalNiveles) * 100).toFixed(1)) : 0
  );

  // D4: preguntas ordenadas de mayor a menor % adecuadas
  const pregDesc = [...resumen.por_pregunta].sort(
    (a, b) => b.porcentaje_logro - a.porcentaje_logro
  );

  // D9: ranking anónimo
  const rankingEstudiantes = [...resumen.por_estudiante]
    .sort((a, b) => b.porcentaje_adecuadas - a.porcentaje_adecuadas)
    .map((e, i) => ({
      codigo: `EST-${String(e.orden || i + 1).padStart(2, '0')}`,
      pct: e.porcentaje_adecuadas,
    }));

  const g = resumen.totales_globales;
  const distribucionGlobalLabels = [
    'Adecuadas (✔)',
    ...(conParcial ? ['Parciales (·)'] : []),
    'Inadecuadas (X)',
    ...(conOmitida ? ['Omitidas (-)'] : []),
  ];
  const distribucionGlobalValores = [
    modoCantidad === 'cant' ? g.adecuadas : g.adecuadas_pct,
    ...(conParcial ? [modoCantidad === 'cant' ? g.parciales : g.parciales_pct] : []),
    modoCantidad === 'cant' ? g.inadecuadas : g.inadecuadas_pct,
    ...(conOmitida ? [modoCantidad === 'cant' ? g.omitidas : g.omitidas_pct] : []),
  ];
  const distribucionGlobalColors = [
    PALETA_RESPUESTAS.adecuadas,
    ...(conParcial ? [PALETA_RESPUESTAS.parciales] : []),
    PALETA_RESPUESTAS.inadecuadas,
    ...(conOmitida ? [PALETA_RESPUESTAS.omitidas] : []),
  ];

  const handleExportarPdf = () => {
    exportarGraficosAPDF(
      `ECRE Diagnóstica 2026 – Gráficos del Docente (D1–D10)`,
      `${MODALIDADES_CONFIG[modEv].nombreCorto} | ${evaluacion.institucion?.nombre || evaluacion.codigo_modular} | ${evaluacion.grado} ${evaluacion.seccion} | ${etiquetaArea(evaluacion.area, modEv)}`,
      containerRef.current,
      `ECRE_2026_Graficos_Docente_${evaluacion.codigo_modular}_${evaluacion.grado}_${evaluacion.seccion}.pdf`
    );
  };

  return (
    <div className="space-y-6" ref={containerRef}>
      {/* Barra superior de control */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Tablero Estadístico del Docente (D1 – D10)
          </h2>
          <p className="text-xs text-slate-500">
            Paleta institucional oficial · Toggle Cantidad / % y exportación a PNG o PDF · Parcial (·) se computa en Inadecuadas (X)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-emerald-50/80 p-1 text-xs">
            <button
              type="button"
              onClick={() => setModoCantidad('pct')}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                modoCantidad === 'pct'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Porcentaje (%)
            </button>
            <button
              type="button"
              onClick={() => setModoCantidad('cant')}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                modoCantidad === 'cant'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Cantidad (n)
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportarPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Exportar todos los gráficos a PDF</span>
          </button>
        </div>
      </div>

      {/* KPI rápidos */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Matriculados</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {evaluacion.matriculados}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Evaluados registrados</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-800">
            {resumen.total_estudiantes_registrados}{' '}
            <span className="text-sm font-normal text-slate-500">
              / {evaluacion.evaluados}
            </span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">% Participación (D3)</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {resumen.participacion_pct}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Promedio adecuadas</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
            {resumen.promedio_adecuadas}{' '}
            <span className="text-sm font-normal text-slate-500">
              ({resumen.promedio_adecuadas_pct}%)
            </span>
          </p>
        </div>
      </div>

      {/* D1 y D2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div
          id="chart-d1"
          data-chart-title="D1 · Cantidad de estudiantes por nivel de logro"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                D1 · Estudiantes por Nivel de Logro (Cantidad)
              </h3>
              <p className="text-xs text-slate-500">
                {labelPrevio}, Inicio, Proceso y Satisfactorio
              </p>
            </div>
            <button
              type="button"
              onClick={() => descargarCanvas('chart-d1', `D1_niveles_cant_${evaluacion.codigo_modular}.png`)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>
          <div className="h-56">
            <Bar
              data={{
                labels: [labelPrevio, 'Inicio', 'Proceso', 'Satisfactorio'],
                datasets: [
                  {
                    label: 'Estudiantes',
                    data: nivelesOrden,
                    backgroundColor: [
                      PALETA_NIVELES['PREVIO AL INICIO'],
                      PALETA_NIVELES.INICIO,
                      PALETA_NIVELES.PROCESO,
                      PALETA_NIVELES.SATISFACTORIO,
                    ],
                    borderRadius: 5,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
              }}
            />
          </div>
        </div>

        <div
          id="chart-d2"
          data-chart-title="D2 · % de estudiantes por nivel de logro"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                D2 · Distribución Porcentual por Nivel de Logro
              </h3>
              <p className="text-xs text-slate-500">
                Proporción (%) sobre el total de estudiantes evaluados
              </p>
            </div>
            <button
              type="button"
              onClick={() => descargarCanvas('chart-d2', `D2_niveles_pct_${evaluacion.codigo_modular}.png`)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>
          <div className="mx-auto h-56 max-w-[260px]">
            <Doughnut
              data={{
                labels: [labelPrevio, 'Inicio', 'Proceso', 'Satisfactorio'],
                datasets: [
                  {
                    data: nivelesPct,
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
                plugins: {
                  legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* D3 y D10 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div
          id="chart-d3"
          data-chart-title="D3 · % de participación (evaluados vs matriculados)"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                D3 · Participación en la Evaluación Diagnóstica
              </h3>
              <p className="text-xs text-slate-500">
                Evaluados ({evaluacion.evaluados}) frente a matriculados ({evaluacion.matriculados})
              </p>
            </div>
            <button
              type="button"
              onClick={() => descargarCanvas('chart-d3', `D3_participacion_${evaluacion.codigo_modular}.png`)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>
          <div className="h-44">
            <Bar
              data={{
                labels: ['Evaluados (%)', 'No evaluados (%)'],
                datasets: [
                  {
                    label: '%',
                    data: [
                      resumen.participacion_pct,
                      Number((100 - resumen.participacion_pct).toFixed(1)),
                    ],
                    backgroundColor: ['#1D4ED8', PALETA_RESPUESTAS.omitidas],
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
          id="chart-d10"
          data-chart-title="D10 · Distribución global de respuestas del aula"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                D10 · Distribución Global de Respuestas del Aula
              </h3>
              <p className="text-xs text-slate-500">
                Totales acumulados ({modoCantidad === 'cant' ? 'cantidad' : '%'})
              </p>
            </div>
            <button
              type="button"
              onClick={() => descargarCanvas('chart-d10', `D10_global_${evaluacion.codigo_modular}.png`)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>
          <div className="mx-auto h-44 max-w-[260px]">
            <Doughnut
              data={{
                labels: distribucionGlobalLabels,
                datasets: [
                  {
                    data: distribucionGlobalValores,
                    backgroundColor: distribucionGlobalColors,
                    borderColor: '#FFFFFF',
                    borderWidth: 2,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* D4: % Adecuadas por pregunta ordenado desc */}
      <div
        id="chart-d4"
        data-chart-title="D4 · % de respuestas adecuadas por pregunta (orden descendente)"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              D4 · Porcentaje de Respuestas Adecuadas por Pregunta (Orden Descendente)
            </h3>
            <p className="text-xs text-slate-500">
              Permite identificar de un vistazo los ítems de mayor y menor logro en la sección
            </p>
          </div>
          <button
            type="button"
            onClick={() => descargarCanvas('chart-d4', `D4_adecuadas_desc_${evaluacion.codigo_modular}.png`)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>PNG</span>
          </button>
        </div>
        <div style={{ height: Math.max(260, pregDesc.length * 20) }}>
          <Bar
            data={{
              labels: pregDesc.map((p) => p.codigo),
              datasets: [
                {
                  label: modoCantidad === 'cant' ? 'Adecuadas (n)' : '% Adecuadas',
                  data: pregDesc.map((p) =>
                    modoCantidad === 'cant' ? p.adecuadas : p.porcentaje_logro
                  ),
                  backgroundColor: pregDesc.map((p) =>
                    p.porcentaje_logro < 40
                      ? PALETA_RESPUESTAS.inadecuadas
                      : PALETA_RESPUESTAS.adecuadas
                  ),
                  borderRadius: 4,
                },
              ],
            }}
            options={{
              indexAxis: 'y',
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                x: {
                  beginAtZero: true,
                  ...(modoCantidad === 'pct' ? { max: 100, ticks: { callback: (v) => `${v}%` } } : {}),
                },
              },
              plugins: { legend: { display: false } },
            }}
          />
        </div>
      </div>

      {/* D5: Barras apiladas 100% por pregunta */}
      <div
        id="chart-d5"
        data-chart-title="D5 · Distribución apilada 100% por pregunta"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              D5 · Distribución Apilada 100% de Respuestas por Ítem
            </h3>
            <p className="text-xs text-slate-500">
              Adecuadas (verde), {conParcial ? 'Parciales (amarillo), ' : ''}Inadecuadas (rojo){conOmitida ? ' y Omitidas (gris)' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => descargarCanvas('chart-d5', `D5_apiladas_${evaluacion.codigo_modular}.png`)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>PNG</span>
          </button>
        </div>
        <div className="h-72">
          <Bar
            data={{
              labels: resumen.por_pregunta.map((p) => p.codigo),
              datasets: [
                {
                  label: 'Adecuadas (✔)',
                  data: resumen.por_pregunta.map((p) =>
                    modoCantidad === 'cant'
                      ? p.adecuadas
                      : p.total_respuestas
                      ? Number(((p.adecuadas / p.total_respuestas) * 100).toFixed(1))
                      : 0
                  ),
                  backgroundColor: PALETA_RESPUESTAS.adecuadas,
                },
                ...(conParcial
                  ? [
                      {
                        label: 'Parciales (·)',
                        data: resumen.por_pregunta.map((p) =>
                          modoCantidad === 'cant'
                            ? p.parciales
                            : p.total_respuestas
                            ? Number(((p.parciales / p.total_respuestas) * 100).toFixed(1))
                            : 0
                        ),
                        backgroundColor: PALETA_RESPUESTAS.parciales,
                      },
                    ]
                  : []),
                {
                  label: 'Inadecuadas (X)',
                  data: resumen.por_pregunta.map((p) =>
                    modoCantidad === 'cant'
                      ? p.inadecuadas
                      : p.total_respuestas
                      ? Number(((p.inadecuadas / p.total_respuestas) * 100).toFixed(1))
                      : 0
                  ),
                  backgroundColor: PALETA_RESPUESTAS.inadecuadas,
                },
                ...(conOmitida
                  ? [
                      {
                        label: 'Omitidas (-)',
                        data: resumen.por_pregunta.map((p) =>
                          modoCantidad === 'cant'
                            ? p.omitidas
                            : p.total_respuestas
                            ? Number(((p.omitidas / p.total_respuestas) * 100).toFixed(1))
                            : 0
                        ),
                        backgroundColor: PALETA_RESPUESTAS.omitidas,
                      },
                    ]
                  : []),
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                x: { stacked: true },
                y: {
                  stacked: true,
                  ...(modoCantidad === 'pct' ? { max: 100, ticks: { callback: (v) => `${v}%` } } : {}),
                },
              },
              plugins: { legend: { position: 'bottom' } },
            }}
          />
        </div>
      </div>

      {/* D6: Solo Comprensión Lectora - Rendimiento por Texto */}
      {evaluacion.area === 'lectura' && resumen.por_texto.length > 0 && (
        <div
          id="chart-d6"
          data-chart-title="D6 · Rendimiento por Texto Evaluado (Comprensión Lectora)"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                D6 · Rendimiento por Texto Evaluado (Comprensión Lectora)
              </h3>
              <p className="text-xs text-slate-500">
                Comparativo por cada texto (Adecuadas, Inadecuadas/Parciales, Omitidas)
              </p>
            </div>
            <button
              type="button"
              onClick={() => descargarCanvas('chart-d6', `D6_por_texto_${evaluacion.codigo_modular}.png`)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>
          <div className="h-64">
            <Bar
              data={{
                labels: resumen.por_texto.map((t) => t.titulo),
                datasets: [
                  {
                    label: 'Adecuadas',
                    data: resumen.por_texto.map((t) =>
                      modoCantidad === 'cant'
                        ? t.adecuadas
                        : t.porcentaje_logro
                    ),
                    backgroundColor: PALETA_RESPUESTAS.adecuadas,
                  },
                  {
                    label: 'Inadecuadas',
                    data: resumen.por_texto.map((t) => {
                      const tot = t.adecuadas + t.parciales + t.inadecuadas + t.omitidas;
                      return modoCantidad === 'cant'
                        ? t.inadecuadas
                        : tot
                        ? Number(((t.inadecuadas / tot) * 100).toFixed(1))
                        : 0;
                    }),
                    backgroundColor: PALETA_RESPUESTAS.inadecuadas,
                  },
                  {
                    label: 'Omitidas',
                    data: resumen.por_texto.map((t) => {
                      const tot = t.adecuadas + t.parciales + t.inadecuadas + t.omitidas;
                      return modoCantidad === 'cant'
                        ? t.omitidas
                        : tot
                        ? Number(((t.omitidas / tot) * 100).toFixed(1))
                        : 0;
                    }),
                    backgroundColor: PALETA_RESPUESTAS.omitidas,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: {
                    beginAtZero: true,
                    ...(modoCantidad === 'pct' ? { max: 100, ticks: { callback: (v) => `${v}%` } } : {}),
                  },
                },
                plugins: { legend: { position: 'bottom' } },
              }}
            />
          </div>
        </div>
      )}

      {/* D7: Logro por Competencia / Capacidad (EBA, EBR Primaria oficial y EBR Secundaria manual) */}
      {mostrarD7 && resumen.por_competencia.length > 0 && (
        <div
          id="chart-d7"
          data-chart-title={`D7 · Logro por ${evaluacion.area === 'matematica' || modEv === 'EBA' ? 'Competencia' : 'Capacidad'} (apilado 100%)`}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                D7 · Desempeño por {evaluacion.area === 'matematica' || modEv === 'EBA' ? 'Competencia' : 'Capacidad'} del Área ({MODALIDADES_CONFIG[modEv].nombreCorto})
              </h3>
              <p className="text-xs text-slate-500">
                {modEv === 'EBR_PRIMARIA'
                  ? `Proporción consolidada según tabla de especificaciones oficial (${evaluacion.grado} · 10 ítems)`
                  : modEv === 'EBA'
                  ? `Proporción consolidada según matriz oficial EBA (${evaluacion.grado} · 10 ítems fijos)`
                  : evaluacion.area === 'escritura'
                  ? 'Proporción consolidada de criterios según asignación manual del docente'
                  : `Proporción consolidada según matriz oficial EBR Secundaria (${evaluacion.grado})`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => descargarCanvas('chart-d7', `D7_competencias_${evaluacion.codigo_modular}.png`)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>

          {resumen.por_competencia.every((c) => c.total === 0) ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
              {evaluacion.area === 'escritura' ? (
                <>
                  Aún no hay criterios asignados manualmente. Use el botón{' '}
                  <strong>Asignar capacidades</strong> en la matriz de respuestas para visualizar este desglose.
                </>
              ) : (
                'Aún no hay respuestas registradas en la matriz para consolidar este desglose.'
              )}
            </div>
          ) : (
            <div className="h-60">
              <Bar
                data={{
                  labels: resumen.por_competencia.map((c) => c.nombre),
                  datasets: [
                    {
                      label: 'Adecuadas',
                      data: resumen.por_competencia.map((c) =>
                        modoCantidad === 'cant' ? c.adecuadas : c.adecuadas_pct
                      ),
                      backgroundColor: PALETA_RESPUESTAS.adecuadas,
                    },
                    ...(conParcial
                      ? [
                          {
                            label: 'Parciales',
                            data: resumen.por_competencia.map((c) =>
                              modoCantidad === 'cant' ? c.parciales : c.parciales_pct
                            ),
                            backgroundColor: PALETA_RESPUESTAS.parciales,
                          },
                        ]
                      : []),
                    {
                      label: 'Inadecuadas',
                      data: resumen.por_competencia.map((c) =>
                        modoCantidad === 'cant' ? c.inadecuadas : c.inadecuadas_pct
                      ),
                      backgroundColor: PALETA_RESPUESTAS.inadecuadas,
                    },
                    ...(conOmitida
                      ? [
                          {
                            label: 'Omitidas',
                            data: resumen.por_competencia.map((c) =>
                              modoCantidad === 'cant' ? c.omitidas : c.omitidas_pct
                            ),
                            backgroundColor: PALETA_RESPUESTAS.omitidas,
                          },
                        ]
                      : []),
                  ],
                }}
                options={{
                  indexAxis: 'y',
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: {
                      stacked: true,
                      ...(modoCantidad === 'pct' ? { max: 100, ticks: { callback: (v) => `${v}%` } } : {}),
                    },
                    y: { stacked: true },
                  },
                  plugins: { legend: { position: 'bottom' } },
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* D8 y D9 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div
          id="chart-d8"
          data-chart-title="D8 · Top 3 preguntas más difíciles vs Top 3 más fáciles"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                D8 · Top 3 Más Difíciles vs Top 3 Más Fáciles
              </h3>
              <p className="text-xs text-slate-500">
                Prioridades de retroalimentación pedagógica
              </p>
            </div>
            <button
              type="button"
              onClick={() => descargarCanvas('chart-d8', `D8_dificiles_faciles_${evaluacion.codigo_modular}.png`)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>

          <div className="h-48">
            <Bar
              data={{
                labels: [
                  ...resumen.preguntas_mas_dificiles.map((p) => `${p.codigo} (Difícil)`),
                  ...resumen.preguntas_mas_faciles.map((p) => `${p.codigo} (Fácil)`),
                ],
                datasets: [
                  {
                    label: '% Logro',
                    data: [
                      ...resumen.preguntas_mas_dificiles.map((p) => p.porcentaje_logro),
                      ...resumen.preguntas_mas_faciles.map((p) => p.porcentaje_logro),
                    ],
                    backgroundColor: [
                      ...resumen.preguntas_mas_dificiles.map(() => PALETA_RESPUESTAS.inadecuadas),
                      ...resumen.preguntas_mas_faciles.map(() => PALETA_RESPUESTAS.adecuadas),
                    ],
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

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-red-200 bg-red-50/70 p-2.5">
              <div className="flex items-center gap-1 font-semibold text-red-900 mb-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>3 más difíciles</span>
              </div>
              {resumen.preguntas_mas_dificiles.map((p) => (
                <div key={p.codigo} className="font-mono text-red-800">
                  {p.codigo}: {p.porcentaje_logro}%
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5">
              <div className="flex items-center gap-1 font-semibold text-emerald-900 mb-1">
                <Award className="h-3.5 w-3.5" />
                <span>3 más fáciles</span>
              </div>
              {resumen.preguntas_mas_faciles.map((p) => (
                <div key={p.codigo} className="font-mono text-emerald-800">
                  {p.codigo}: {p.porcentaje_logro}%
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          id="chart-d9"
          data-chart-title="D9 · Ranking anónimo de estudiantes (% de adecuadas)"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                D9 · Ranking Anónimo de Estudiantes (% Adecuadas)
              </h3>
              <p className="text-xs text-slate-500">
                Identificados únicamente por código de orden para proteger la privacidad
              </p>
            </div>
            <button
              type="button"
              onClick={() => descargarCanvas('chart-d9', `D9_ranking_anonimo_${evaluacion.codigo_modular}.png`)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>
          <div style={{ height: Math.max(220, rankingEstudiantes.length * 24) }}>
            <Bar
              data={{
                labels: rankingEstudiantes.map((r) => r.codigo),
                datasets: [
                  {
                    label: '% Adecuadas',
                    data: rankingEstudiantes.map((r) => r.pct),
                    backgroundColor: '#1D4ED8',
                    borderRadius: 4,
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
      </div>
    </div>
  );
};
