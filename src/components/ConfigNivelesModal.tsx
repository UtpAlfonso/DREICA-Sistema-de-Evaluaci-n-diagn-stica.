import React, { useEffect, useState } from 'react';
import { X, Info } from 'lucide-react';
import {
  AreaEvaluacion,
  ConfigNivel,
  ModalidadEducativa,
  PARAMETROS_NIVEL_EBA,
  PARAMETROS_NIVEL_SECUNDARIA_POR_PRUEBA,
} from '../types/ecre';

interface ConfigNivelesModalProps {
  open: boolean;
  modalidad?: ModalidadEducativa | null;
  areaInicial: AreaEvaluacion;
  niveles: ConfigNivel[];
  habilitarEscritura?: boolean;
  soloLectura?: boolean;
  onGuardar: (actualizados: ConfigNivel[]) => Promise<void>;
  onClose: () => void;
}

const DEFAULT_RANGOS_ITEMS: Record<string, [number, number]> = {
  'PREVIO AL INICIO': [0, 2],
  INICIO: [3, 5],
  PROCESO: [6, 8],
  SATISFACTORIO: [9, 10],
};

function normalizarNivelesAItems(niveles: ConfigNivel[]): ConfigNivel[] {
  const tieneStalePct = niveles.some((n) => n.porcentaje_max > 10);
  if (!tieneStalePct) {
    return niveles.map((n) => ({ ...n }));
  }
  return niveles.map((n) => {
    const def = DEFAULT_RANGOS_ITEMS[n.nivel] || [0, 2];
    return {
      ...n,
      porcentaje_min: def[0],
      porcentaje_max: def[1],
    };
  });
}

export const ConfigNivelesModal: React.FC<ConfigNivelesModalProps> = ({
  open,
  modalidad,
  areaInicial,
  niveles,
  habilitarEscritura = true,
  soloLectura = false,
  onGuardar,
  onClose,
}) => {
  const esSecundariaDefinitivo = modalidad === 'EBR_SECUNDARIA';
  const esEbaDefinitivo = modalidad === 'EBA';
  const esParametroFijo = esSecundariaDefinitivo || esEbaDefinitivo;
  const bloquearEdicion = soloLectura || esParametroFijo;
  const [areaTab, setAreaTab] = useState<AreaEvaluacion>(areaInicial);
  const [draft, setDraft] = useState<ConfigNivel[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAreaTab(areaInicial);
      setDraft(normalizarNivelesAItems(niveles));
      setError(null);
    }
  }, [open, areaInicial, niveles]);

  if (!open) return null;

  const nivelesArea = draft
    .filter((n) => n.area === areaTab)
    .sort((a, b) => a.id - b.id);

  const handleChange = (
    id: number,
    campo: 'porcentaje_min' | 'porcentaje_max',
    valor: number
  ) => {
    const num = Math.max(0, Math.min(10, Number.isNaN(valor) ? 0 : valor));
    setDraft((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [campo]: num } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    for (const item of draft) {
      if (item.porcentaje_min > item.porcentaje_max) {
        setError(
          `En ${item.nivel} (${item.area}), la cantidad mínima de respuestas correctas no puede superar a la máxima.`
        );
        return;
      }
    }

    setGuardando(true);
    try {
      await onGuardar(draft);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al guardar los rangos.'
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-niveles-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3
              id="config-niveles-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Configuración de Niveles de Logro
            </h3>
            <p className="text-xs text-slate-500">
              Rangos por cantidad de respuestas correctas (escala oficial de 10 ítems)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar configuración"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              {esEbaDefinitivo ? (
                <>
                  <strong>Parámetros fijos permanentes · EBA Ciclo Avanzado (Comunicación y Matemática · 10 ítems):</strong>{' '}
                  Los niveles de logro quedan asignados de forma fija según la cantidad de respuestas correctas sobre 10 preguntas:
                  0–2 (1–2) Previo al inicio, 3–5 En inicio, 6–8 En proceso y 9–10 Satisfactorio.
                </>
              ) : esSecundariaDefinitivo ? (
                <>
                  <strong>Parámetros fijos permanentes · EBR Secundaria:</strong>{' '}
                  Los niveles de logro (Antes del proceso, Inicio, Proceso y Satisfactorio) quedan definidos automáticamente según la cantidad exacta de respuestas correctas de cada prueba oficial: 18 ítems en Comunicación Lectura, 42 ítems en Matemática (1.º, 2.º, 4.º y 5.º) y 43 ítems en Matemática (3.º). En Escritura se ajusta proporcionalmente a los criterios evaluados.
                </>
              ) : (
                <>
                  <strong>Criterio por respuestas correctas (no porcentaje):</strong>{' '}
                  1–2 respuestas correctas (0–2) = Previo al inicio, 3–5 = Inicio, 6–8 = Proceso y 9–10 = Satisfactorio
                  (escala oficial de 10 ítems, proporcional si la prueba tiene otra cantidad).
                </>
              )}
            </span>
          </div>

          {!esParametroFijo && (
            <div className="flex items-center gap-1 rounded-lg bg-emerald-50/80 p-1">
              <button
                type="button"
                onClick={() => setAreaTab('matematica')}
                className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                  areaTab === 'matematica'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Matemática
              </button>
              <button
                type="button"
                onClick={() => setAreaTab('lectura')}
                className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                  areaTab === 'lectura'
                    ? 'bg-white text-emerald-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Comp. Lectora
              </button>
              {habilitarEscritura && (
                <button
                  type="button"
                  onClick={() => setAreaTab('escritura')}
                  className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    areaTab === 'escritura'
                      ? 'bg-white text-emerald-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Escritura
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-slate-200">
            {esEbaDefinitivo ? (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Nivel de logro</th>
                    <th className="px-4 py-2.5 text-center">
                      Respuestas correctas (10 ítems · Com. y Mat.)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {PARAMETROS_NIVEL_EBA.map((p) => (
                    <tr key={p.nivel}>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">
                        {p.etiqueta}
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs font-semibold text-emerald-900">
                        {p.itemsEtiqueta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : esSecundariaDefinitivo ? (
              <div className="max-h-[340px] divide-y divide-slate-200 overflow-y-auto">
                {PARAMETROS_NIVEL_SECUNDARIA_POR_PRUEBA.map((tabla) => (
                  <div key={tabla.id}>
                    <div className="bg-emerald-50/75 px-4 py-2 text-xs font-bold text-emerald-950">
                      {tabla.titulo}
                    </div>
                    <table className="w-full text-xs sm:text-sm">
                      <thead className="bg-slate-50 text-[11px] font-semibold text-slate-700">
                        <tr>
                          <th className="px-4 py-1.5 text-left">Nivel de logro</th>
                          <th className="px-4 py-1.5 text-center">
                            Respuestas correctas
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {tabla.rangos.map((p) => (
                          <tr key={`${tabla.id}-${p.nivel}`}>
                            <td className="px-4 py-2 font-semibold text-slate-800">
                              {p.etiqueta}
                            </td>
                            <td className="px-4 py-2 text-center font-mono text-xs font-semibold text-emerald-900">
                              {p.itemsEtiqueta}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Nivel de logro</th>
                    <th className="px-4 py-2.5 text-center">Resp. mínimas</th>
                    <th className="px-4 py-2.5 text-center">Resp. máximas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {nivelesArea.map((n) => (
                    <tr key={n.id}>
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        {n.nivel}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={10}
                          disabled={bloquearEdicion}
                          value={n.porcentaje_min}
                          onChange={(e) =>
                            handleChange(
                              n.id,
                              'porcentaje_min',
                              parseInt(e.target.value, 10)
                            )
                          }
                          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-center font-mono text-sm tabular-nums disabled:bg-slate-100"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="number"
                          min={0}
                          max={10}
                          disabled={bloquearEdicion}
                          value={n.porcentaje_max}
                          onChange={(e) =>
                            handleChange(
                              n.id,
                              'porcentaje_max',
                              parseInt(e.target.value, 10)
                            )
                          }
                          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-center font-mono text-sm tabular-nums disabled:bg-slate-100"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {bloquearEdicion ? 'Cerrar' : 'Cancelar'}
            </button>
            {!bloquearEdicion && (
              <button
                type="submit"
                disabled={guardando}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {guardando ? 'Guardando...' : 'Guardar criterios'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
