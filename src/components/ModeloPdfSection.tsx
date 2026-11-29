import React, { useRef, useState } from 'react';
import { Download, Eye, FileText, Trash2, Upload, X } from 'lucide-react';
import { Evaluacion } from '../types/ecre';
import { formatearTamanoBytes } from '../utils/calculations';
import { ConfirmDialog } from './ConfirmDialog';

interface ModeloPdfSectionProps {
  evaluacion: Evaluacion;
  soloLectura?: boolean;
  onSubirPdf: (file: File) => Promise<void>;
  onEliminarPdf: () => Promise<void>;
}

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export const ModeloPdfSection: React.FC<ModeloPdfSectionProps> = ({
  evaluacion,
  soloLectura = false,
  onSubirPdf,
  onEliminarPdf,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [confirmEliminarOpen, setConfirmEliminarOpen] = useState(false);
  const [visorOpen, setVisorOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const esPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!esPdf) {
      setError('Solo se permiten archivos en formato PDF (.pdf).');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('El archivo PDF supera el límite máximo permitido de 10 MB.');
      e.target.value = '';
      return;
    }

    setSubiendo(true);
    try {
      await onSubirPdf(file);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo adjuntar el PDF.'
      );
    } finally {
      setSubiendo(false);
      e.target.value = '';
    }
  };

  const handleDescargar = () => {
    if (evaluacion.pdf_url) {
      const a = document.createElement('a');
      a.href = evaluacion.pdf_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = evaluacion.pdf_nombre || 'modelo_evaluacion.pdf';
      a.click();
      return;
    }
    // Respaldo informativo si es un registro demo previo sin archivo binario subido aún
    const contenido = `Documento de ejemplo: ${evaluacion.pdf_nombre}\nInstitución: ${
      evaluacion.institucion?.nombre || evaluacion.codigo_modular
    }\nNota: Suba un PDF real desde su equipo para previsualizar el binario completo.`;
    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${evaluacion.pdf_nombre || 'modelo'}_info.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const confirmarEliminar = async () => {
    setEliminando(true);
    try {
      await onEliminarPdf();
      setConfirmEliminarOpen(false);
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900">
            Mi modelo de evaluación (PDF)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Adjunte el cuadernillo o instrumento diagnóstico aplicado (solo .pdf,
            máximo 10 MB). El especialista UGEL podrá visualizarlo y descargarlo.
          </p>
        </div>

        {!soloLectura && (
          <div>
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={subiendo}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              <span>
                {subiendo
                  ? 'Subiendo PDF...'
                  : evaluacion.pdf_nombre
                  ? 'Reemplazar PDF'
                  : 'Subir modelo PDF'}
              </span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {evaluacion.pdf_nombre ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 border border-red-200 text-red-700">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {evaluacion.pdf_nombre}
              </p>
              <p className="text-xs text-slate-500 font-mono">
                {formatearTamanoBytes(evaluacion.pdf_tamano)}
                {evaluacion.pdf_actualizado_en
                  ? ` · Actualizado ${new Date(
                      evaluacion.pdf_actualizado_en
                    ).toLocaleDateString('es-PE')}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {evaluacion.pdf_url && (
              <button
                type="button"
                onClick={() => setVisorOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Eye className="h-3.5 w-3.5 text-emerald-700" />
                <span>Ver PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDescargar}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5 text-emerald-700" />
              <span>Descargar</span>
            </button>
            {!soloLectura && (
              <button
                type="button"
                onClick={() => setConfirmEliminarOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Eliminar</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            No se ha adjuntado ningún modelo PDF en esta ficha.
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {soloLectura
              ? 'El docente aplicador aún no ha subido el instrumento en PDF.'
              : 'Use el botón "Subir modelo PDF" para adjuntar la prueba aplicada.'}
          </p>
        </div>
      )}

      {/* Visor modal embebido para PDF subido */}
      {visorOpen && evaluacion.pdf_url && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-[85vh] w-full max-w-4xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <span className="text-sm font-semibold text-slate-900 truncate">
                {evaluacion.pdf_nombre}
              </span>
              <button
                type="button"
                onClick={() => setVisorOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar visor PDF"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <iframe
              title={evaluacion.pdf_nombre || 'Vista previa PDF'}
              src={evaluacion.pdf_url}
              className="flex-1 w-full bg-slate-100"
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmEliminarOpen}
        titulo="Eliminar modelo PDF"
        mensaje={`¿Confirma eliminar el archivo "${evaluacion.pdf_nombre}" adjunto a esta ficha?`}
        cargando={eliminando}
        onConfirm={confirmarEliminar}
        onCancel={() => setConfirmEliminarOpen(false)}
      />
    </div>
  );
};
