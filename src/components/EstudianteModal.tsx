import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eraser, Keyboard, X } from 'lucide-react';
import {
  Competencia,
  Estudiante,
  Evaluacion,
  PlantillaPregunta,
  PreguntaDefinicion,
  SIMBOLO_RESPUESTA,
  ValorRespuesta,
} from '../types/ecre';
import {
  generarDefinicionPreguntas,
  permiteOmitidaArea,
  permiteParcialArea,
} from '../utils/calculations';
import { etiquetaArea } from '../utils/exports';

interface EstudianteModalProps {
  open: boolean;
  evaluacion: Evaluacion;
  competencias?: Competencia[];
  plantilla?: PlantillaPregunta[];
  estudianteEditar?: Estudiante | null;
  onGuardar: (payload: {
    id?: number;
    apellidos_nombres: string;
    respuestas: Record<string, ValorRespuesta>;
  }) => Promise<void>;
  onClose: () => void;
}

export const EstudianteModal: React.FC<EstudianteModalProps> = ({
  open,
  evaluacion,
  competencias = [],
  plantilla = [],
  estudianteEditar,
  onGuardar,
  onClose,
}) => {
  const preguntas = useMemo(
    () => generarDefinicionPreguntas(evaluacion, competencias, plantilla),
    [evaluacion, competencias, plantilla]
  );

  const conParcial = permiteParcialArea(evaluacion);
  const conOmitida = permiteOmitidaArea(evaluacion);
  const valorDefecto: ValorRespuesta = 'O';

  const opcionesDisponibles: ValorRespuesta[] = useMemo(
    () => ['A', 'I', 'O', 'P'],
    []
  );

  const [apellidosNombres, setApellidosNombres] = useState('');
  const [respuestas, setRespuestas] = useState<Record<string, ValorRespuesta>>({});
  const [preguntaActivaIdx, setPreguntaActivaIdx] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputNombreRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPreguntaActivaIdx(0);

    if (estudianteEditar) {
      setApellidosNombres(estudianteEditar.apellidos_nombres);
      const copia: Record<string, ValorRespuesta> = {};
      preguntas.forEach((p) => {
        let v = estudianteEditar.respuestas[p.codigo] || valorDefecto;
        if (!conParcial && v === 'P') v = 'I';
        if (!conOmitida && v === 'O') v = 'I';
        copia[p.codigo] = v;
      });
      setRespuestas(copia);
    } else {
      setApellidosNombres('');
      const vacias: Record<string, ValorRespuesta> = {};
      preguntas.forEach((p) => {
        vacias[p.codigo] = valorDefecto;
      });
      setRespuestas(vacias);
    }

    setTimeout(() => {
      inputNombreRef.current?.focus();
    }, 60);
  }, [open, estudianteEditar, preguntas, valorDefecto, conParcial, conOmitida]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      let valor: ValorRespuesta | null = null;
      if (e.key === '1') valor = 'A';
      else if (e.key === '2') valor = 'I';
      else if (e.key === '3' && conOmitida) valor = 'O';
      else if (e.key === '4' && conParcial) valor = 'P';

      if (valor) {
        e.preventDefault();
        const preg = preguntas[preguntaActivaIdx];
        if (!preg) return;
        setRespuestas((prev) => ({ ...prev, [preg.codigo]: valor! }));
        setPreguntaActivaIdx((idx) => Math.min(preguntas.length - 1, idx + 1));
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setPreguntaActivaIdx((idx) => Math.min(preguntas.length - 1, idx + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setPreguntaActivaIdx((idx) => Math.max(0, idx - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, preguntaActivaIdx, preguntas, conOmitida, conParcial]);

  if (!open) return null;

  const marcarPregunta = (idx: number, val: ValorRespuesta) => {
    const preg = preguntas[idx];
    if (!preg) return;
    setRespuestas((prev) => ({ ...prev, [preg.codigo]: val }));
    if (idx < preguntas.length - 1) {
      setPreguntaActivaIdx(idx + 1);
    }
  };

  const marcarTodas = (val: ValorRespuesta) => {
    const nuevo: Record<string, ValorRespuesta> = {};
    preguntas.forEach((p) => {
      nuevo[p.codigo] = val;
    });
    setRespuestas(nuevo);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (apellidosNombres.trim().length < 2) {
      setError('Ingrese los apellidos y nombres o código del estudiante.');
      inputNombreRef.current?.focus();
      return;
    }

    setGuardando(true);
    try {
      await onGuardar({
        id: estudianteEditar?.id,
        apellidos_nombres: apellidosNombres.trim(),
        respuestas,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar el estudiante.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const grupos: { titulo: string | null; items: { preg: PreguntaDefinicion; idx: number }[] }[] = [];
  if (evaluacion.area === 'lectura' && evaluacion.estructura_textos?.length) {
    evaluacion.estructura_textos.forEach((texto) => {
      const items = preguntas
        .map((preg, idx) => ({ preg, idx }))
        .filter((x) => x.preg.texto_num === texto.texto_num);
      grupos.push({
        titulo: texto.titulo || `TEXTO ${String(texto.texto_num).padStart(2, '0')}`,
        items,
      });
    });
  } else {
    grupos.push({
      titulo: null,
      items: preguntas.map((preg, idx) => ({ preg, idx })),
    });
  }

  const areaTexto = etiquetaArea(evaluacion.area, evaluacion.modalidad || 'EBA');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="estudiante-modal-title"
    >
      <div className="w-full max-w-4xl rounded-xl border border-slate-200 bg-white shadow-xl my-auto">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3
              id="estudiante-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              {estudianteEditar
                ? 'Editar Respuestas del Estudiante'
                : 'Agregar Estudiante a la Matriz'}
            </h3>
            <p className="text-xs text-slate-500">
              {evaluacion.institucion?.nombre || evaluacion.codigo_modular} ·{' '}
              {evaluacion.grado} {evaluacion.seccion} · {areaTexto}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="est-apellidos-nombres"
              className="block text-sm font-semibold text-slate-800"
            >
              Apellidos y nombres (o código/iniciales por privacidad)
            </label>
            <input
              ref={inputNombreRef}
              id="est-apellidos-nombres"
              type="text"
              required
              value={apellidosNombres}
              onChange={(e) => setApellidosNombres(e.target.value)}
              placeholder="APELLIDO PATERNO MATERNO, NOMBRES o EST-01"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200/70 bg-emerald-50/40 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Keyboard className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                Atajos:{' '}
                <strong className="font-mono text-emerald-800">1=✔</strong>{' '}
                <strong className="font-mono text-red-800">2=X</strong>
                {conOmitida && (
                  <>
                    {' '}
                    <strong className="font-mono text-slate-700">3=-</strong>
                  </>
                )}
                {conParcial && (
                  <>
                    {' '}
                    <strong className="font-mono text-amber-800">4=·</strong>
                  </>
                )}{' '}
                (avanza automáticamente)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => marcarTodas('A')}
                className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
              >
                Marcar todas ✔
              </button>
              <button
                type="button"
                onClick={() => marcarTodas(valorDefecto)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>Reiniciar ({SIMBOLO_RESPUESTA[valorDefecto].simbolo})</span>
              </button>
            </div>
          </div>

          <div className="max-h-[48vh] overflow-y-auto pr-1 space-y-5">
            {grupos.map((grupo, gIdx) => (
              <div key={gIdx} className="space-y-2.5">
                {grupo.titulo && (
                  <div className="border-b border-emerald-200 pb-1 text-xs font-bold uppercase tracking-wider text-emerald-900">
                    {grupo.titulo} ({grupo.items.length} preguntas)
                  </div>
                )}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {grupo.items.map(({ preg, idx }) => {
                    const actual = respuestas[preg.codigo] || valorDefecto;
                    const esActiva = preguntaActivaIdx === idx;
                    return (
                      <div
                        key={preg.codigo}
                        onClick={() => setPreguntaActivaIdx(idx)}
                        className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 transition-colors cursor-pointer ${
                          esActiva
                            ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                            {preg.codigo}
                          </span>
                          {preg.competencia_nombre && (
                            <span
                              className="block truncate text-[10px] text-slate-500 max-w-[140px]"
                              title={preg.competencia_nombre}
                            >
                              {preg.competencia_nombre}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {opcionesDisponibles.map((op) => {
                            const info = SIMBOLO_RESPUESTA[op];
                            const seleccionado = actual === op;
                            return (
                              <button
                                key={op}
                                type="button"
                                title={`${info.nombre} (Tecla ${info.atajo})`}
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  marcarPregunta(idx, op);
                                }}
                                className={`h-8 w-8 rounded-md border text-xs transition-colors ${
                                  seleccionado
                                    ? `${info.bgClass} ${info.textClass} ${info.borderClass} ring-1 ring-inset ring-current/25`
                                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                                }`}
                              >
                                {info.simbolo}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              <span>{guardando ? 'Guardando...' : 'Guardar estudiante'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
