import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Layers,
  PenTool,
  School,
  Volume2,
} from 'lucide-react';
import {
  MODALIDADES_CONFIG,
  MODALIDADES_LISTA,
  ModalidadEducativa,
} from '../types/ecre';
import {
  CAPACIDADES_ESCRITURA_SECUNDARIA,
  CAPACIDADES_LECTURA_SECUNDARIA,
  COMPETENCIAS_MATEMATICA_SECUNDARIA,
} from '../data/cnebCurriculo';
import dreIcaLogo from '../assets/images/dre_ica_emblem_1795815117873.jpg';
import heroClassroomImg from '../assets/images/hero_educacion_ica_1795815119289.jpg';
import deskEvalImg from '../assets/images/educacion_evaluacion_aula_1795815120247.jpg';

interface ModalidadSelectorViewProps {
  onSelectModalidad: (modalidad: ModalidadEducativa) => void;
  onAbrirTourVoz: () => void;
}

const MODALIDAD_ICONOS: Record<ModalidadEducativa, typeof GraduationCap> = {
  EBA: GraduationCap,
  EBR_PRIMARIA: School,
  EBR_SECUNDARIA: Layers,
};

const MODALIDAD_ETIQUETA_GRADOS: Record<ModalidadEducativa, string> = {
  EBA: '1.º, 2.º, 3.º y 4.º Grado',
  EBR_PRIMARIA: '2.º, 4.º y 6.º Grado',
  EBR_SECUNDARIA: '1.º, 2.º, 3.º, 4.º y 5.º Grado',
};

export const ModalidadSelectorView: React.FC<ModalidadSelectorViewProps> = ({
  onSelectModalidad,
  onAbrirTourVoz,
}) => {
  const [mostrarCurriculoSec, setMostrarCurriculoSec] = useState(false);

  return (
    <div className="min-h-screen bg-[#f5fbf6] flex flex-col">
      {/* Cabecera institucional DRE Ica */}
      <header className="border-b border-emerald-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={dreIcaLogo}
              alt="Logo institucional DRE Ica"
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-lg border border-emerald-200 object-contain bg-white p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <span className="block font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                DRE Ica · ECRE Diagnóstica 2026
              </span>
              <span className="hidden sm:block text-xs text-emerald-800">
                Dirección Regional de Educación de Ica · Registro, Consolidado y Resultados
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onAbrirTourVoz}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0 shadow-xs"
          >
            <Volume2 className="h-4 w-4" />
            <span>Tour guiado en voz</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-8 space-y-8">
        {/* Hero institucional con fotografía de aula DRE Ica */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Evaluación Censal Regional · Región Ica
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight">
                  Seleccione la Modalidad Educativa para Iniciar Sesión
                </h1>
                <p className="text-sm leading-relaxed text-slate-600">
                  Antes de ingresar con su cuenta de <strong>Docente</strong>,{' '}
                  <strong>Directivo de I.E.</strong> o{' '}
                  <strong>Especialista UGEL / DRE Ica</strong>, elija el nivel o
                  modalidad educativa correspondiente para cargar sus grados,
                  áreas evaluadas y competencias oficiales del CNEB.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onAbrirTourVoz}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
                >
                  <Volume2 className="h-4 w-4 text-emerald-700" />
                  <span>Escuchar guía en voz</span>
                </button>
                <span className="text-xs text-slate-500">
                  Ica · Chincha · Nasca · Palpa · Pisco
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-1 bg-emerald-100 min-h-[210px]">
              <div className="relative overflow-hidden">
                <img
                  src={heroClassroomImg}
                  alt="Estudiantes y docente en aula de la región Ica"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-transparent to-transparent flex items-end p-3">
                  <span className="text-[11px] font-semibold text-white">
                    Evaluación en Aula
                  </span>
                </div>
              </div>
              <div className="relative overflow-hidden">
                <img
                  src={deskEvalImg}
                  alt="Revisión de cuadernillos ECRE Diagnóstica 2026"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-transparent to-transparent flex items-end p-3">
                  <span className="text-[11px] font-semibold text-white">
                    Resultados e Indicadores
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Tarjetas de selección de las 3 Modalidades */}
        <section aria-label="Selector de modalidad educativa" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900">
              1. Elija su modalidad educativa
            </h2>
            <span className="text-xs font-medium text-emerald-800">
              Haga clic en una tarjeta para continuar al acceso del sistema
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {MODALIDADES_LISTA.map((modId, idx) => {
              const cfg = MODALIDADES_CONFIG[modId];
              const Icono = MODALIDAD_ICONOS[modId];
              const esSecundaria = modId === 'EBR_SECUNDARIA';

              return (
                <motion.article
                  key={modId}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: 0.06 * idx }}
                  whileHover={{ y: -3 }}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition-all hover:shadow-md ${
                    esSecundaria
                      ? 'border-emerald-400 ring-1 ring-emerald-200'
                      : 'border-emerald-200 hover:border-emerald-400'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                        <Icono className="h-6 w-6" />
                      </div>
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-900">
                        {MODALIDAD_ETIQUETA_GRADOS[modId]}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                        {cfg.subtitulo}
                      </p>
                      <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900">
                        {cfg.nombre}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {cfg.descripcion}
                      </p>
                    </div>

                    {/* Grados permitidos */}
                    <div className="space-y-1.5 border-t border-emerald-100 pt-3">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Grados habilitados
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {cfg.grados.map((g) => (
                          <span
                            key={g}
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Áreas y alcance curricular */}
                    <div className="space-y-2 border-t border-emerald-100 pt-3">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Áreas y enfoque curricular
                      </span>

                      <div className="space-y-1.5 text-xs text-slate-700">
                        {modId === 'EBA' && (
                          <>
                            <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50/50 px-2.5 py-1.5">
                              <BookOpen className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                              <span>
                                <strong>Comunicación</strong> (10 ítems fijos: P1–P9 Lee, P10 Escribe · ✔ · X -)
                              </span>
                            </div>
                            <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50/50 px-2.5 py-1.5">
                              <Calculator className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                              <span>
                                <strong>Matemática</strong> (10 ítems fijos · 4 competencias CNEB · ✔ · X -)
                              </span>
                            </div>
                          </>
                        )}

                        {modId === 'EBR_PRIMARIA' && (
                          <>
                            <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50/50 px-2.5 py-1.5">
                              <Calculator className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                              <span>
                                <strong>Matemática</strong> (10 ítems · 4 competencias oficiales · ✔ · X -)
                              </span>
                            </div>
                            <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50/50 px-2.5 py-1.5">
                              <BookOpen className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                              <span>
                                <strong>Comprensión Lectora</strong> (por textos · 10 ítems · 3 capacidades · ✔ · X -)
                              </span>
                            </div>
                          </>
                        )}

                        {modId === 'EBR_SECUNDARIA' && (
                          <>
                            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5">
                              <Calculator className="mt-0.5 h-3.5 w-3.5 text-emerald-700 shrink-0" />
                              <span>
                                <strong>Matemática</strong>: matriz fija oficial (42/43 ítems · 4 competencias · ✔ · X -)
                              </span>
                            </div>
                            <div className="flex items-start gap-2 rounded-lg border border-emerald-100 bg-emerald-50/40 px-2.5 py-1.5">
                              <BookOpen className="mt-0.5 h-3.5 w-3.5 text-emerald-700 shrink-0" />
                              <span>
                                <strong>Comunicación (Lectura)</strong>: 18 ítems fijos en 3 textos · 3 capacidades · ✔ · X -
                              </span>
                            </div>
                            <div className="flex items-start gap-2 rounded-lg border border-emerald-100 bg-emerald-50/40 px-2.5 py-1.5">
                              <PenTool className="mt-0.5 h-3.5 w-3.5 text-emerald-700 shrink-0" />
                              <span>
                                <strong>Escritura</strong>: 3 capacidades · criterios adaptables (asignación manual · ✔ · X -)
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectModalidad(modId)}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <span>Ingresar a {cfg.nombreCorto}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* Detalle curricular oficial CNEB para EBR Secundaria */}
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6">
          <button
            type="button"
            onClick={() => setMostrarCurriculoSec((v) => !v)}
            className="flex w-full items-center justify-between gap-4 text-left"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Marco Curricular CNEB · Tablas Oficiales Fijas en EBA, Primaria y Secundaria (Lectura/Matemática)
              </p>
              <h2 className="font-display text-base font-bold text-slate-900">
                Ver competencias de Matemática (4) y capacidades de Lectura (3) y Escritura (3)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 shrink-0">
              <span>{mostrarCurriculoSec ? 'Ocultar' : 'Desplegar'}</span>
              {mostrarCurriculoSec ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {mostrarCurriculoSec && (
            <div className="mt-5 space-y-6 border-t border-emerald-100 pt-5">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-950">
                En <strong>EBA Avanzado (1.º a 4.º)</strong> y <strong>EBR Primaria (2.º, 4.º y 6.º)</strong> los instrumentos son de 10 ítems fijos con competencias/capacidades preestablecidas. En <strong>EBR Secundaria (1.º a 5.º)</strong>, <strong>Comunicación Lectura</strong> (18 ítems en 3 textos) y <strong>Matemática</strong> (42 ítems en 1.º, 2.º, 4.º y 5.º; 43 en 3.º) ya cuentan con su matriz oficial fija y rangos fijos de logro; únicamente <strong>Escritura</strong> mantiene criterios manuales adaptables.
              </p>

              <div>
                <h3 className="text-sm font-bold text-emerald-900 mb-3">
                  Matemática (EBR Secundaria) — 4 Competencias
                </h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {COMPETENCIAS_MATEMATICA_SECUNDARIA.map((comp) => (
                    <div
                      key={comp.id}
                      className="rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-4 space-y-1.5"
                    >
                      <div className="text-xs font-bold text-emerald-950">
                        {comp.orden}. {comp.nombre}
                      </div>
                      <p className="text-xs text-slate-600">
                        {comp.descripcion}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="text-sm font-bold text-emerald-900 mb-3">
                    Lectura (EBR Secundaria) — 3 Capacidades
                  </h3>
                  <div className="space-y-3">
                    {CAPACIDADES_LECTURA_SECUNDARIA.map((cap) => (
                      <div
                        key={cap.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1"
                      >
                        <div className="text-xs font-bold text-slate-900">
                          {cap.orden}. {cap.nombre}
                        </div>
                        <p className="text-xs text-slate-600">{cap.descripcion}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-emerald-900 mb-3">
                    Escritura (EBR Secundaria) — 3 Capacidades
                  </h3>
                  <div className="space-y-3">
                    {CAPACIDADES_ESCRITURA_SECUNDARIA.map((cap) => (
                      <div
                        key={cap.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1"
                      >
                        <div className="text-xs font-bold text-slate-900">
                          {cap.orden}. {cap.nombre}
                        </div>
                        <p className="text-xs text-slate-600">{cap.descripcion}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-emerald-200/80 bg-white py-4 px-6 text-center text-xs text-slate-500">
        DRE Ica · ECRE Diagnóstica 2026 · EBA Avanzado (1.º a 4.º) · EBR Primaria (2.º, 4.º y 6.º) · EBR Secundaria (1.º a 5.º)
      </footer>
    </div>
  );
};
