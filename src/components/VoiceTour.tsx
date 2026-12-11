import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import dreIcaLogo from '../assets/images/dre_ica_emblem_1795815117873.jpg';

export interface TourPaso {
  titulo: string;
  subtitulo: string;
  textoVoz: string;
  detalle: string;
}

const PASOS_TOUR: TourPaso[] = [
  {
    titulo: 'Bienvenido a la DRE Ica · ECRE 2026',
    subtitulo: 'Tres Modalidades: EBA · EBR Primaria · EBR Secundaria',
    textoVoz:
      'Bienvenido al sistema ECRE Diagnóstica dos mil veintiséis de la Dirección Regional de Educación de Ica. Antes de iniciar sesión, seleccione su modalidad educativa: EBA Ciclo Avanzado de primero a cuarto grado con diez ítems fijos, EBR Primaria en segundo, cuarto y sexto grado con diez ítems oficiales, o EBR Secundaria de primero a quinto grado.',
    detalle:
      'Cada modalidad habilita exclusivamente sus grados, secciones hasta la U y áreas oficiales, guardando fichas, estudiantes y modelos PDF en el servidor.',
  },
  {
    titulo: 'Paso 1: Áreas, Competencias y Capacidades',
    subtitulo: 'Matrices oficiales fijas en EBA, Primaria y Secundaria',
    textoVoz:
      'Las áreas de Comunicación, Lectura, Escritura y Matemática permiten registrar adecuadas, parciales, inadecuadas y omitidas; en los gráficos estadísticos y reportes, las parciales se computan como inadecuadas. EBA Avanzado y EBR Primaria usan diez ítems fijos, mientras que EBR Secundaria integra automáticamente las dieciocho preguntas de Lectura y cuarenta y dos o cuarenta y tres preguntas de Matemática con sus capacidades, competencias y rangos fijos de logro.',
    detalle:
      'En EBR Secundaria rigen parámetros fijos por prueba oficial: Antes del proceso, Inicio, Proceso y Satisfactorio.',
  },
  {
    titulo: 'Paso 2: Acceso por roles y UGEL por provincia',
    subtitulo: 'Docente, Directivo de I.E., Representantes UGEL (Ica, Chincha, Pisco, Nasca, Palpa) y Admin',
    textoVoz:
      'El docente visualiza exclusivamente sus propias fichas creadas. El director accede mediante su código modular únicamente al consolidado de su institución educativa. Los representantes UGEL visualizan únicamente las instituciones de su provincia asignada o de toda la región según su cuenta.',
    detalle:
      'Puede registrar múltiples cuentas UGEL por provincia (Ica, Chincha, Pisco, Nasca y Palpa) o probar las credenciales de demostración.',
  },
  {
    titulo: 'Paso 3: Autocompletado de I.E. con padrón oficial',
    subtitulo: 'Códigos modulares oficiales de la Región Ica',
    textoVoz:
      'Al registrarse, crear una ficha o gestionar instituciones, ingrese el código modular de siete dígitos. El sistema reconoce automáticamente la institución oficial correspondiente mostrando su nombre, nivel o modalidad, UGEL y ubicación.',
    detalle:
      'Integra los códigos modulares oficiales de la región Ica con autocompletado inmediato al ingresar los 7 dígitos.',
  },
  {
    titulo: 'Paso 4: Matriz de evaluación y gráficos D1–D10',
    subtitulo: 'Símbolos ✔, ·, X y - en la matriz · Estadísticas precisas',
    textoVoz:
      'Registre las respuestas con atajos de teclado del uno al cuatro para adecuadas, inadecuadas, omitidas y parciales, revise los niveles de logro al instante y visualice los gráficos por pregunta, por texto y por competencia o capacidad en las tres modalidades.',
    detalle:
      'Exporte matrices, consolidados y gráficos en Excel y PDF institucional, y adjunte el cuadernillo en Modelo PDF.',
  },
  {
    titulo: 'Paso 5: Consolidado de Directivo y Supervisión UGEL',
    subtitulo: 'Bloques A, B y C · Seguimiento BD-IIEE',
    textoVoz:
      'El directivo consolida automáticamente las secciones y grados de su propia institución por código modular y valida el envío a la UGEL. El representante UGEL revisa las instituciones de su jurisdicción por distrito, gestión y grado en modo solo lectura.',
    detalle:
      'Incluye gráficos comparativos regionales U1 a U7 y exportación multihoja con detalle de competencias y capacidades.',
  },
];

interface VoiceTourProps {
  open: boolean;
  onClose: () => void;
}

export const VoiceTour: React.FC<VoiceTourProps> = ({ open, onClose }) => {
  const [pasoIdx, setPasoIdx] = useState(0);
  const [hablando, setHablando] = useState(false);
  const [silenciado, setSilenciado] = useState(false);
  const [autoAvance, setAutoAvance] = useState(true);
  const [velocidad, setVelocidad] = useState(1);
  const autoAvanceRef = useRef(autoAvance);

  useEffect(() => {
    autoAvanceRef.current = autoAvance;
  }, [autoAvance]);

  const soportaVoz =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const pasoActual = PASOS_TOUR[pasoIdx];

  const detenerVoz = () => {
    if (soportaVoz) {
      window.speechSynthesis.cancel();
    }
    setHablando(false);
  };

  const reproducirPaso = (idx: number, rate = velocidad) => {
    if (!soportaVoz || silenciado) return;
    window.speechSynthesis.cancel();

    const item = PASOS_TOUR[idx];
    if (!item) return;

    const utterance = new SpeechSynthesisUtterance(item.textoVoz);
    const voces = window.speechSynthesis.getVoices();
    const vozEspanol =
      voces.find((v) => v.lang.toLowerCase().includes('es-pe')) ||
      voces.find((v) => v.lang.toLowerCase().startsWith('es'));
    if (vozEspanol) {
      utterance.voice = vozEspanol;
    }
    utterance.lang = 'es-PE';
    utterance.rate = rate;
    utterance.pitch = 1;

    utterance.onstart = () => setHablando(true);
    utterance.onend = () => {
      setHablando(false);
      if (autoAvanceRef.current && idx < PASOS_TOUR.length - 1) {
        const sig = idx + 1;
        setPasoIdx(sig);
        reproducirPaso(sig, rate);
      }
    };
    utterance.onerror = () => setHablando(false);

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (open) {
      setPasoIdx(0);
      if (!silenciado) {
        reproducirPaso(0, velocidad);
      }
    } else {
      detenerVoz();
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const irAPaso = (nuevoIdx: number) => {
    const acotado = Math.max(0, Math.min(PASOS_TOUR.length - 1, nuevoIdx));
    setPasoIdx(acotado);
    if (!silenciado) {
      reproducirPaso(acotado, velocidad);
    } else {
      detenerVoz();
    }
  };

  const togglePlayPause = () => {
    if (!soportaVoz) return;
    if (hablando) {
      detenerVoz();
    } else {
      setSilenciado(false);
      reproducirPaso(pasoIdx, velocidad);
    }
  };

  const toggleMute = () => {
    const proximo = !silenciado;
    setSilenciado(proximo);
    if (proximo) {
      detenerVoz();
    } else {
      reproducirPaso(pasoIdx, velocidad);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="voice-tour-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-emerald-700 px-6 py-4 text-white">
              <div className="flex items-center gap-3">
                <img
                  src={dreIcaLogo}
                  alt="Logo DRE Ica"
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-lg bg-white p-0.5 object-contain"
                />
                <div>
                  <h2
                    id="voice-tour-title"
                    className="font-display text-base font-bold"
                  >
                    Tour Guiado con Voz · DRE Ica 2026
                  </h2>
                  <p className="text-xs text-emerald-100">
                    Paso {pasoIdx + 1} de {PASOS_TOUR.length}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  detenerVoz();
                  onClose();
                }}
                className="rounded-lg p-1.5 text-emerald-100 hover:bg-emerald-800 hover:text-white"
                aria-label="Cerrar tour guiado"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="h-1.5 w-full bg-emerald-100">
              <motion.div
                className="h-full bg-emerald-600"
                initial={false}
                animate={{
                  width: `${((pasoIdx + 1) / PASOS_TOUR.length) * 100}%`,
                }}
                transition={{ duration: 0.25 }}
              />
            </div>

            <div className="p-6 space-y-5">
              <motion.div
                key={pasoIdx}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  {pasoActual.subtitulo}
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {pasoActual.titulo}
                </h3>
                <p className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-4 text-sm leading-relaxed text-slate-800">
                  {pasoActual.textoVoz}
                </p>
                <p className="text-xs leading-relaxed text-slate-600">
                  {pasoActual.detalle}
                </p>
              </motion.div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!soportaVoz}
                    onClick={togglePlayPause}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    {hablando ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Pausar voz</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>Escuchar paso</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!soportaVoz}
                    onClick={() => {
                      setSilenciado(false);
                      reproducirPaso(pasoIdx, velocidad);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    title="Repetir narración"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Repetir</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoAvance}
                      onChange={(e) => setAutoAvance(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
                    />
                    <span>Continuo</span>
                  </label>
                  <select
                    aria-label="Velocidad de voz"
                    value={velocidad}
                    onChange={(e) => {
                      const vel = Number(e.target.value);
                      setVelocidad(vel);
                      if (hablando) reproducirPaso(pasoIdx, vel);
                    }}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-mono text-slate-700"
                  >
                    <option value={0.9}>0.9x</option>
                    <option value={1}>1.0x</option>
                    <option value={1.15}>1.15x</option>
                  </select>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                    aria-label={silenciado ? 'Activar voz' : 'Silenciar voz'}
                    title={silenciado ? 'Activar voz' : 'Silenciar voz'}
                  >
                    {silenciado ? (
                      <VolumeX className="h-4 w-4 text-red-600" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-emerald-700" />
                    )}
                  </button>
                </div>
              </div>

              {!soportaVoz && (
                <p className="text-xs text-amber-800">
                  Su navegador no soporta síntesis de voz; puede leer cada paso
                  directamente en pantalla.
                </p>
              )}

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <button
                  type="button"
                  disabled={pasoIdx === 0}
                  onClick={() => irAPaso(pasoIdx - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Anterior</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {PASOS_TOUR.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Ir al paso ${idx + 1}`}
                      onClick={() => irAPaso(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === pasoIdx
                          ? 'w-6 bg-emerald-600'
                          : 'w-2 bg-slate-300 hover:bg-emerald-400'
                      }`}
                    />
                  ))}
                </div>

                {pasoIdx < PASOS_TOUR.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => irAPaso(pasoIdx + 1)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      detenerVoz();
                      onClose();
                    }}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Finalizar tour
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
