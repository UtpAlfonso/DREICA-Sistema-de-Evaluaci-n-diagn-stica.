import React, { useEffect, useState } from 'react';
import { X, Info } from 'lucide-react';
import { AreaEvaluacion, ConfigNivel } from '../types/ecre';

interface ConfigNivelesModalProps {
  open: boolean;
  areaInicial: AreaEvaluacion;
  niveles: ConfigNivel[];
  habilitarEscritura?: boolean;
  soloLectura?: boolean;
  onGuardar: (actualizados: ConfigNivel[]) => Promise<void>;
  onClose: () => void;
}

export const ConfigNivelesModal: React.FC<ConfigNivelesModalProps> = ({
  open,
  areaInicial,
  niveles,
  habilitarEscritura = true,
  soloLectura = false,
  onGuardar,
  onClose,
}) => {
  const [areaTab, setAreaTab] = useState<AreaEvaluacion>(areaInicial);
  const [draft, setDraft] = useState<ConfigNivel[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAreaTab(areaInicial);
      setDraft(niveles.map((n) => ({ ...n })));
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
    const num = Math.max(0, Math.min(100, Number.isNaN(valor) ? 0 : valor));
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
          `En ${item.nivel} (${item.area}), el porcentaje mínimo no puede superar al máximo.`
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
              Rangos porcentuales de respuestas adecuadas por área curricular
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
              <strong>Nota institucional:</strong> Valores por defecto editables.
              Ajustar según criterios oficiales del MINEDU y orientaciones de
              la UGEL correspondiente.
            </span>
          </div>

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

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                <tr>
                  <th className="px-4 py-2.5 text-left">Nivel de logro</th>
                  <th className="px-4 py-2.5 text-center">% Mínimo</th>
                  <th className="px-4 py-2.5 text-center">% Máximo</th>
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
                        max={100}
                        disabled={soloLectura}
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
                        max={100}
                        disabled={soloLectura}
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
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {soloLectura ? 'Cerrar' : 'Cancelar'}
            </button>
            {!soloLectura && (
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
