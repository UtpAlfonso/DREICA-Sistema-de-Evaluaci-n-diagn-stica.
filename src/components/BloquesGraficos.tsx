import React, { useEffect, useRef, useState } from 'react';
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
import { Bar } from 'react-chartjs-2';
import { Download, FileDown } from 'lucide-react';
import {
  AREAS_POR_MODALIDAD,
  AreaEvaluacion,
  GRADOS_POR_MODALIDAD,
  GradoEscolar,
  MODALIDADES_CONFIG,
  ModalidadEducativa,
  PALETA_NIVELES,
  PALETA_RESPUESTAS,
} from '../types/ecre';
import { AgregadoGradoArea } from '../utils/calculations';
import { etiquetaAreaMayus, exportarGraficosAPDF } from '../utils/exports';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface BloquesGraficosProps {
  bloques: Record<AreaEvaluacion, Record<GradoEscolar, AgregadoGradoArea>>;
  tituloAlcance: string;
  habilitarEscritura?: boolean;
  modalidad?: ModalidadEducativa;
  extrasSlot?: React.ReactNode;
}

function descargarCanvas(id: string, nombreArchivo: string) {
  const wrap = document.getElementById(id);
  const canvas = wrap?.querySelector('canvas');
  if (!canvas) return;
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png', 1.0);
  a.download = nombreArchivo;
  a.click();
}

export const BloquesGraficos: React.FC<BloquesGraficosProps> = ({
  bloques,
  tituloAlcance,
  modalidad = 'EBA',
  extrasSlot,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const areasDisponibles = AREAS_POR_MODALIDAD[modalidad];
  const grados = GRADOS_POR_MODALIDAD[modalidad];
  const modConfig = MODALIDADES_CONFIG[modalidad];

  const [bloqueActivo, setBloqueActivo] = useState<'A' | 'B' | 'C' | 'EXTRAS'>('B');
  const [areaBloqueA, setAreaBloqueA] = useState<AreaEvaluacion>(areasDisponibles[0]);
  const [areaBloqueC, setAreaBloqueC] = useState<AreaEvaluacion>(areasDisponibles[0]);
  const [modoValor, setModoValor] = useState<'pct' | 'cant'>('pct');
  const [modoBloqueB, setModoBloqueB] = useState<'agrupada' | 'apilada100'>('agrupada');
  const mostrarBloqueC =
    modalidad === 'EBR_SECUNDARIA' ||
    modalidad === 'EBR_PRIMARIA' ||
    modalidad === 'EBA';
  const labelPrevio =
    modalidad === 'EBR_SECUNDARIA' ? 'Antes del proceso' : 'Previo al inicio';
  const labelPrevioCorto =
    modalidad === 'EBR_SECUNDARIA' ? 'Antes proc.' : 'Previo';

  useEffect(() => {
    if (!areasDisponibles.includes(areaBloqueA)) {
      setAreaBloqueA(areasDisponibles[0]);
    }
    if (!areasDisponibles.includes(areaBloqueC)) {
      setAreaBloqueC(areasDisponibles[0]);
    }
    if (!mostrarBloqueC && bloqueActivo === 'C') {
      setBloqueActivo('B');
    }
  }, [modalidad, areasDisponibles, areaBloqueA, areaBloqueC, mostrarBloqueC, bloqueActivo]);

  const areaA = areasDisponibles.includes(areaBloqueA) ? areaBloqueA : areasDisponibles[0];
  const areaC = areasDisponibles.includes(areaBloqueC) ? areaBloqueC : areasDisponibles[0];

  const handleExportPdf = () => {
    exportarGraficosAPDF(
      `ECRE Diagnóstica 2026 (${modConfig.nombreCorto}) – Gráficos Consolidados (${tituloAlcance})`,
      `Bloque visible: ${bloqueActivo} | Modo: ${modoValor === 'pct' ? 'Porcentaje (%)' : 'Cantidad (n)'}`,
      containerRef.current,
      `ECRE_2026_${modalidad}_Graficos_${bloqueActivo}_${tituloAlcance.replace(/\s+/g, '_')}.pdf`
    );
  };

  return (
    <div className="space-y-6" ref={containerRef}>
      {/* Barra de navegación entre Bloques A, B, C y Extras */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-emerald-50/80 p-1 text-xs">
          <button
            type="button"
            onClick={() => setBloqueActivo('B')}
            className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
              bloqueActivo === 'B'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bloque B · Niveles de Logro ({areasDisponibles.length * 2})
          </button>
          <button
            type="button"
            onClick={() => setBloqueActivo('A')}
            className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
              bloqueActivo === 'A'
                ? 'bg-white text-emerald-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bloque A · Por Pregunta ({areasDisponibles.length * grados.length})
          </button>
          {mostrarBloqueC && (
            <button
              type="button"
              onClick={() => setBloqueActivo('C')}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                bloqueActivo === 'C'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bloque C · Competencias y Capacidades ({areasDisponibles.length * grados.length})
            </button>
          )}
          {extrasSlot && (
            <button
              type="button"
              onClick={() => setBloqueActivo('EXTRAS')}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                bloqueActivo === 'EXTRAS'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gráficos Adicionales
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-emerald-50/80 p-1 text-xs">
            <button
              type="button"
              onClick={() => setModoValor('pct')}
              className={`rounded-md px-2.5 py-1 font-semibold ${
                modoValor === 'pct'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              %
            </button>
            <button
              type="button"
              onClick={() => setModoValor('cant')}
              className={`rounded-md px-2.5 py-1 font-semibold ${
                modoValor === 'cant'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Cantidad
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Exportar gráficos a PDF</span>
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* BLOQUE A: GRÁFICOS POR PREGUNTA                                        */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {bloqueActivo === 'A' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {areasDisponibles.map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => setAreaBloqueA(ar)}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    areaA === ar
                      ? 'border-emerald-700 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {etiquetaAreaMayus(ar, modalidad)} ({grados.length === 1 ? grados[0] : `${grados.length} grados`})
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">
              {etiquetaAreaMayus(areaA, modalidad)}: Adecuadas, Inadecuadas (incl. Parciales) y Omitidas
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {grados.map((grado, gIdx) => {
              const ag = bloques[areaA]?.[grado];
              const code =
                areaA === 'matematica'
                  ? `A-M${gIdx + 1}`
                  : areaA === 'lectura'
                  ? `A-L${gIdx + 1}`
                  : `A-E${gIdx + 1}`;
              const chartTitle = `${code} · ${etiquetaAreaMayus(areaA, modalidad)} – ${grado} GRADO (${tituloAlcance})`;
              const pregs = ag?.por_pregunta || [];
              const conParcial = false;
              const conOmitida = true;

              const totA = pregs.reduce((s, p) => s + p.adecuadas, 0);
              const totP = pregs.reduce((s, p) => s + p.parciales, 0);
              const totI = pregs.reduce((s, p) => s + p.inadecuadas, 0);
              const totO = pregs.reduce((s, p) => s + p.omitidas, 0);

              return (
                <div
                  key={`${areaA}-${grado}`}
                  id={`chart-${code}`}
                  data-chart-title={chartTitle}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {chartTitle}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Fichas: {ag?.fichas_count || 0} · Evaluados: {ag?.evaluados || 0}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => descargarCanvas(`chart-${code}`, `${code}_${grado}.png`)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Descargar PNG</span>
                    </button>
                  </div>

                  {pregs.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Sin registros para {etiquetaAreaMayus(areaA, modalidad)} {grado} con los filtros actuales.
                    </p>
                  ) : (
                    <>
                      <div className="h-64">
                        <Bar
                          data={{
                            labels: pregs.map((p) => p.etiqueta),
                            datasets: [
                              {
                                label: 'Adecuadas',
                                data: pregs.map((p) =>
                                  modoValor === 'cant'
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
                                      label: 'Parciales',
                                      data: pregs.map((p) =>
                                        modoValor === 'cant'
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
                                label: 'Inadecuadas',
                                data: pregs.map((p) =>
                                  modoValor === 'cant'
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
                                      label: 'Omitidas',
                                      data: pregs.map((p) =>
                                        modoValor === 'cant'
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
                              y: {
                                beginAtZero: true,
                                ...(modoValor === 'pct'
                                  ? { max: 100, ticks: { callback: (v) => `${v}%` } }
                                  : {}),
                              },
                            },
                            plugins: { legend: { position: 'bottom' } },
                          }}
                        />
                      </div>

                      <div className="matrix-scroll overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full border-collapse text-[11px] font-mono tabular-nums">
                          <thead className="bg-slate-50 font-sans text-slate-600">
                            <tr>
                              <th className="px-2.5 py-1.5 text-left">Categoría</th>
                              {pregs.map((p) => (
                                <th key={p.codigo} className="px-2 py-1.5 text-center">
                                  {p.etiqueta}
                                </th>
                              ))}
                              <th className="px-2.5 py-1.5 text-right font-bold">TOTAL</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            <tr>
                              <td className="px-2.5 py-1 font-sans font-semibold text-emerald-800">
                                Adecuadas
                              </td>
                              {pregs.map((p) => (
                                <td key={p.codigo} className="px-2 py-1 text-center">
                                  {p.adecuadas}
                                </td>
                              ))}
                              <td className="px-2.5 py-1 text-right font-bold text-emerald-800">
                                {totA}
                              </td>
                            </tr>
                            {conParcial && (
                              <tr>
                                <td className="px-2.5 py-1 font-sans font-semibold text-amber-800">
                                  Parciales
                                </td>
                                {pregs.map((p) => (
                                  <td key={p.codigo} className="px-2 py-1 text-center">
                                    {p.parciales}
                                  </td>
                                ))}
                                <td className="px-2.5 py-1 text-right font-bold text-amber-800">
                                  {totP}
                                </td>
                              </tr>
                            )}
                            <tr>
                              <td className="px-2.5 py-1 font-sans font-semibold text-red-800">
                                Inadecuadas
                              </td>
                              {pregs.map((p) => (
                                <td key={p.codigo} className="px-2 py-1 text-center">
                                  {p.inadecuadas}
                                </td>
                              ))}
                              <td className="px-2.5 py-1 text-right font-bold text-red-800">
                                {totI}
                              </td>
                            </tr>
                            {conOmitida && (
                              <tr>
                                <td className="px-2.5 py-1 font-sans font-semibold text-slate-600">
                                  Omitidas
                                </td>
                                {pregs.map((p) => (
                                  <td key={p.codigo} className="px-2 py-1 text-center">
                                    {p.omitidas}
                                  </td>
                                ))}
                                <td className="px-2.5 py-1 text-right font-bold text-slate-700">
                                  {totO}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* BLOQUE B: NIVELES DE LOGRO                                             */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {bloqueActivo === 'B' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Totales globales por área (B1–B{areasDisponibles.length}) y comparativo por{' '}
              {grados.length === 1 ? `grado ${grados[0]}` : `grados ${grados.join(', ')}`} (B
              {areasDisponibles.length + 1}–B{areasDisponibles.length * 2})
            </p>
            <div className="inline-flex rounded-lg bg-emerald-50/80 p-1 text-xs">
              <button
                type="button"
                onClick={() => setModoBloqueB('agrupada')}
                className={`rounded-md px-3 py-1 font-semibold ${
                  modoBloqueB === 'agrupada'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Barras agrupadas
              </button>
              <button
                type="button"
                onClick={() => setModoBloqueB('apilada100')}
                className={`rounded-md px-3 py-1 font-semibold ${
                  modoBloqueB === 'apilada100'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Apiladas 100 %
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {areasDisponibles.map((area, idx) => {
              const codeTotal = `B${idx + 1}`;
              const titleTotal = `${codeTotal} · TOTAL DE ESTUDIANTES POR NIVELES DE LOGRO EN ${etiquetaAreaMayus(area, modalidad)} – ${tituloAlcance}`;
              const gradosArea = grados
                .map((g) => bloques[area]?.[g])
                .filter((x): x is AgregadoGradoArea => Boolean(x));
              const sumPrev = gradosArea.reduce((s, a) => s + a.niveles['PREVIO AL INICIO'], 0);
              const sumInic = gradosArea.reduce((s, a) => s + a.niveles.INICIO, 0);
              const sumProc = gradosArea.reduce((s, a) => s + a.niveles.PROCESO, 0);
              const sumSat = gradosArea.reduce((s, a) => s + a.niveles.SATISFACTORIO, 0);
              const totalEst = sumPrev + sumInic + sumProc + sumSat;

              const vals = [sumPrev, sumInic, sumProc, sumSat].map((v) =>
                modoValor === 'cant'
                  ? v
                  : totalEst
                  ? Number(((v / totalEst) * 100).toFixed(1))
                  : 0
              );

              return (
                <div
                  key={codeTotal}
                  id={`chart-${codeTotal}`}
                  data-chart-title={titleTotal}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900">
                      {titleTotal}
                    </h3>
                    <button
                      type="button"
                      onClick={() => descargarCanvas(`chart-${codeTotal}`, `${codeTotal}_${area}.png`)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>PNG</span>
                    </button>
                  </div>

                  <div className="h-52">
                    <Bar
                      data={{
                        labels: [labelPrevio, 'Inicio', 'Proceso', 'Satisfactorio'],
                        datasets: [
                          {
                            label: modoValor === 'cant' ? 'Estudiantes' : '% Estudiantes',
                            data: vals,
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
                        scales: {
                          y: {
                            beginAtZero: true,
                            ...(modoValor === 'pct' ? { max: 100, ticks: { callback: (v) => `${v}%` } } : {}),
                          },
                        },
                      }}
                    />
                  </div>

                  <table className="w-full border-collapse text-xs font-mono tabular-nums border border-slate-200">
                    <thead className="bg-slate-50 font-sans text-slate-600">
                      <tr>
                        <th className="px-2 py-1 text-left">{labelPrevioCorto}</th>
                        <th className="px-2 py-1 text-left">Inicio</th>
                        <th className="px-2 py-1 text-left">Proceso</th>
                        <th className="px-2 py-1 text-left">Satisfactorio</th>
                        <th className="px-2 py-1 text-right">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t border-slate-200 font-semibold">
                        <td className="px-2 py-1.5 text-red-700">{sumPrev}</td>
                        <td className="px-2 py-1.5 text-orange-700">{sumInic}</td>
                        <td className="px-2 py-1.5 text-yellow-700">{sumProc}</td>
                        <td className="px-2 py-1.5 text-emerald-700">{sumSat}</td>
                        <td className="px-2 py-1.5 text-right text-slate-900">{totalEst}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}

            {areasDisponibles.map((area, idx) => {
              const codeGrado = `B${idx + 1 + areasDisponibles.length}`;
              const rangoGradosLabel =
                grados.length === 1 ? grados[0] : `${grados[0]} A ${grados[grados.length - 1]}`;
              const titleGrado = `${codeGrado} · NIVELES DE LOGRO EN ${etiquetaAreaMayus(area, modalidad)} POR GRADOS (${rangoGradosLabel})`;
              const gradosArea = grados
                .map((g) => bloques[area]?.[g])
                .filter((x): x is AgregadoGradoArea => Boolean(x));
              const usarPct = modoBloqueB === 'apilada100' || modoValor === 'pct';

              return (
                <div
                  key={codeGrado}
                  id={`chart-${codeGrado}`}
                  data-chart-title={titleGrado}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900">
                      {titleGrado}
                    </h3>
                    <button
                      type="button"
                      onClick={() => descargarCanvas(`chart-${codeGrado}`, `${codeGrado}_${area}_grados.png`)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>PNG</span>
                    </button>
                  </div>

                  <div className="h-56">
                    <Bar
                      data={{
                        labels: gradosArea.map((a) => a.grado),
                        datasets: [
                          {
                            label: labelPrevio,
                            data: gradosArea.map((a) =>
                              usarPct ? a.niveles_pct['PREVIO AL INICIO'] : a.niveles['PREVIO AL INICIO']
                            ),
                            backgroundColor: PALETA_NIVELES['PREVIO AL INICIO'],
                          },
                          {
                            label: 'Inicio',
                            data: gradosArea.map((a) =>
                              usarPct ? a.niveles_pct.INICIO : a.niveles.INICIO
                            ),
                            backgroundColor: PALETA_NIVELES.INICIO,
                          },
                          {
                            label: 'Proceso',
                            data: gradosArea.map((a) =>
                              usarPct ? a.niveles_pct.PROCESO : a.niveles.PROCESO
                            ),
                            backgroundColor: PALETA_NIVELES.PROCESO,
                          },
                          {
                            label: 'Satisfactorio',
                            data: gradosArea.map((a) =>
                              usarPct ? a.niveles_pct.SATISFACTORIO : a.niveles.SATISFACTORIO
                            ),
                            backgroundColor: PALETA_NIVELES.SATISFACTORIO,
                          },
                        ],
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                          x: { stacked: modoBloqueB === 'apilada100' },
                          y: {
                            beginAtZero: true,
                            stacked: modoBloqueB === 'apilada100',
                            ...(modoBloqueB === 'apilada100' || usarPct
                              ? { max: 100, ticks: { callback: (v) => `${v}%` } }
                              : {}),
                          },
                        },
                        plugins: { legend: { position: 'bottom' } },
                      }}
                    />
                  </div>

                  <table className="w-full border-collapse text-[11px] font-mono tabular-nums border border-slate-200">
                    <thead className="bg-slate-50 font-sans text-slate-600">
                      <tr>
                        <th className="px-2 py-1 text-left">Grado</th>
                        <th className="px-2 py-1 text-right">{labelPrevioCorto}</th>
                        <th className="px-2 py-1 text-right">Inicio</th>
                        <th className="px-2 py-1 text-right">Proceso</th>
                        <th className="px-2 py-1 text-right">Satisf.</th>
                        <th className="px-2 py-1 text-right">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {gradosArea.map((a) => {
                        const t =
                          a.niveles['PREVIO AL INICIO'] +
                          a.niveles.INICIO +
                          a.niveles.PROCESO +
                          a.niveles.SATISFACTORIO;
                        return (
                          <tr key={a.grado}>
                            <td className="px-2 py-1 font-sans font-semibold text-slate-700">
                              {a.grado}
                            </td>
                            <td className="px-2 py-1 text-right text-red-700">
                              {a.niveles['PREVIO AL INICIO']}
                            </td>
                            <td className="px-2 py-1 text-right text-orange-700">
                              {a.niveles.INICIO}
                            </td>
                            <td className="px-2 py-1 text-right text-yellow-700">
                              {a.niveles.PROCESO}
                            </td>
                            <td className="px-2 py-1 text-right text-emerald-700">
                              {a.niveles.SATISFACTORIO}
                            </td>
                            <td className="px-2 py-1 text-right font-bold text-slate-900">
                              {t}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* BLOQUE C: COMPETENCIAS Y CAPACIDADES (EXCLUSIVO EBR SECUNDARIA)        */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {mostrarBloqueC && bloqueActivo === 'C' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {areasDisponibles.map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => setAreaBloqueC(ar)}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    areaC === ar
                      ? 'border-emerald-700 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {etiquetaAreaMayus(ar, modalidad)}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">
              {modalidad === 'EBR_PRIMARIA'
                ? 'Consolidado según tablas oficiales de EBR Primaria (10 ítems)'
                : modalidad === 'EBA'
                ? 'Consolidado según matriz oficial EBA Ciclo Avanzado (10 ítems fijos)'
                : areaC === 'escritura'
                ? 'Consolidado según asignación manual de criterios de Escritura (EBR Secundaria)'
                : 'Consolidado según matrices oficiales fijas de EBR Secundaria (1.º a 5.º)'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {grados.map((grado, gIdx) => {
              const ag = bloques[areaC]?.[grado];
              const code =
                areaC === 'lectura'
                  ? `C-L${gIdx + 1}`
                  : areaC === 'escritura'
                  ? `C-E${gIdx + 1}`
                  : `C-M${gIdx + 1}`;
              const title = `${code} · LOGRO POR ${areaC === 'matematica' || modalidad === 'EBA' ? 'COMPETENCIA' : 'CAPACIDAD'} – ${etiquetaAreaMayus(areaC, modalidad)} ${grado} (${tituloAlcance})`;
              const comps = ag?.por_competencia || [];
              const conParcial = false;
              const conOmitida = true;

              return (
                <React.Fragment key={`${areaC}-${grado}`}>
                  <div
                    id={`chart-${code}`}
                    data-chart-title={title}
                    className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900">
                        {title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => descargarCanvas(`chart-${code}`, `${code}_${grado}.png`)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PNG</span>
                      </button>
                    </div>

                    <div className="h-56">
                      <Bar
                        data={{
                          labels: comps.map((c) => c.nombre),
                          datasets: [
                            {
                              label: 'Adecuadas',
                              data: comps.map((c) =>
                                modoValor === 'cant' ? c.adecuadas : c.adecuadas_pct
                              ),
                              backgroundColor: PALETA_RESPUESTAS.adecuadas,
                            },
                            ...(conParcial
                              ? [
                                  {
                                    label: 'Parciales',
                                    data: comps.map((c) =>
                                      modoValor === 'cant' ? c.parciales : c.parciales_pct
                                    ),
                                    backgroundColor: PALETA_RESPUESTAS.parciales,
                                  },
                                ]
                              : []),
                            {
                              label: 'Inadecuadas',
                              data: comps.map((c) =>
                                modoValor === 'cant' ? c.inadecuadas : c.inadecuadas_pct
                              ),
                              backgroundColor: PALETA_RESPUESTAS.inadecuadas,
                            },
                            ...(conOmitida
                              ? [
                                  {
                                    label: 'Omitidas',
                                    data: comps.map((c) =>
                                      modoValor === 'cant' ? c.omitidas : c.omitidas_pct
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
                              ...(modoValor === 'pct'
                                ? { max: 100, ticks: { callback: (v) => `${v}%` } }
                                : {}),
                            },
                            y: { stacked: true },
                          },
                          plugins: { legend: { position: 'bottom' } },
                        }}
                      />
                    </div>

                    <table className="w-full border-collapse text-[11px] font-mono tabular-nums border border-slate-200">
                      <thead className="bg-slate-50 font-sans text-slate-600">
                        <tr>
                          <th className="px-2 py-1 text-left">Competencia</th>
                          <th className="px-2 py-1 text-right">Adec.</th>
                          {conParcial && <th className="px-2 py-1 text-right">Parc.</th>}
                          <th className="px-2 py-1 text-right">Inad.</th>
                          {conOmitida && <th className="px-2 py-1 text-right">Omit.</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {comps.map((c) => (
                          <tr key={c.competencia_id}>
                            <td className="px-2 py-1 font-sans text-slate-700 truncate max-w-[180px]" title={c.nombre}>
                              {c.nombre}
                            </td>
                            <td className="px-2 py-1 text-right text-emerald-800">
                              {c.adecuadas} ({c.adecuadas_pct}%)
                            </td>
                            {conParcial && (
                              <td className="px-2 py-1 text-right text-amber-800">
                                {c.parciales} ({c.parciales_pct}%)
                              </td>
                            )}
                            <td className="px-2 py-1 text-right text-red-800">
                              {c.inadecuadas} ({c.inadecuadas_pct}%)
                            </td>
                            {conOmitida && (
                              <td className="px-2 py-1 text-right text-slate-600">
                                {c.omitidas} ({c.omitidas_pct}%)
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* EXTRAS (E1–E3 Directivo o U1–U7 UGEL)                                  */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {bloqueActivo === 'EXTRAS' && extrasSlot}
    </div>
  );
};
