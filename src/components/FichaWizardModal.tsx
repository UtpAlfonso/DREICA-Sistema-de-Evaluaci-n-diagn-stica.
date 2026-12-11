import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  PenTool,
  Search,
  X,
} from 'lucide-react';
import {
  AREAS_POR_MODALIDAD,
  AreaEvaluacion,
  AreaUsuario,
  Evaluacion,
  GRADOS_POR_MODALIDAD,
  GradoEscolar,
  Institucion,
  MODALIDADES_CONFIG,
  ModalidadEducativa,
  SECCIONES_DISPONIBLES,
} from '../types/ecre';
import { api } from '../services/api';
import { preguntasPorDefecto } from '../utils/calculations';
import { etiquetaArea } from '../utils/exports';
import {
  NuevaIeForm,
  UbigeoNuevaIeFields,
  crearNuevaIeInicial,
} from './UbigeoNuevaIeFields';

interface FichaWizardModalProps {
  open: boolean;
  modalidad: ModalidadEducativa;
  areaUsuario: AreaUsuario | null;
  codigoModularUsuario?: string | null;
  nombreUsuario: string;
  fichaEditar?: Evaluacion | null;
  onGuardar: (payload: {
    modalidad: ModalidadEducativa;
    codigo_modular: string;
    grado: GradoEscolar;
    seccion: string;
    matriculados: number;
    evaluados: number;
    docente_aplicador: string;
    observacion: string;
    area: AreaEvaluacion;
    usa_parcial: boolean;
    institucion_nueva?: NuevaIeForm;
  }) => Promise<void>;
  onClose: () => void;
}

const PASOS = [
  { num: 1, titulo: 'Institución Educativa' },
  { num: 2, titulo: 'Grado y Sección' },
  { num: 3, titulo: 'Estudiantes' },
  { num: 4, titulo: 'Docente Aplicador' },
  { num: 5, titulo: 'Área y Observación' },
];

const CODIGOS_POR_MODALIDAD: Record<ModalidadEducativa, string[]> = {
  EBA: ['0275941', '0581203', '0642198', '0715432', '0839104'],
  EBR_PRIMARIA: ['0284512', '0591420', '0649811', '0724108', '0841205'],
  EBR_SECUNDARIA: ['0276105', '0583911', '0719022', '0651204', '0843510'],
};

export const FichaWizardModal: React.FC<FichaWizardModalProps> = ({
  open,
  modalidad,
  areaUsuario,
  codigoModularUsuario,
  nombreUsuario,
  fichaEditar,
  onGuardar,
  onClose,
}) => {
  const cfgModalidad = MODALIDADES_CONFIG[modalidad];
  const gradosDisponibles = GRADOS_POR_MODALIDAD[modalidad];
  const areasDisponibles = AREAS_POR_MODALIDAD[modalidad];
  const codigosCatalogo = CODIGOS_POR_MODALIDAD[modalidad];

  const totalEstudiantesEditar =
    fichaEditar?.total_estudiantes_registrados ??
    fichaEditar?.estudiantes?.length ??
    0;
  const tieneEstudiantes = totalEstudiantesEditar > 0;
  const areasBaseUsuario: AreaEvaluacion[] =
    areaUsuario === 'comunicacion'
      ? areasDisponibles.filter((a) => a === 'lectura' || a === 'escritura')
      : areaUsuario && areasDisponibles.includes(areaUsuario)
      ? [areaUsuario]
      : areasDisponibles;

  const areasPaso5: AreaEvaluacion[] =
    fichaEditar && !areasBaseUsuario.includes(fichaEditar.area)
      ? [...areasBaseUsuario, fichaEditar.area]
      : areasBaseUsuario;

  const [paso, setPaso] = useState(1);
  const [codigoModular, setCodigoModular] = useState('');
  const [institucionEncontrada, setInstitucionEncontrada] =
    useState<Institucion | null>(null);
  const [esNuevaIe, setEsNuevaIe] = useState(false);
  const [nuevaIe, setNuevaIe] = useState<NuevaIeForm>(crearNuevaIeInicial);
  const [buscandoIe, setBuscandoIe] = useState(false);

  const [grado, setGrado] = useState<GradoEscolar>(cfgModalidad.gradoDefecto);
  const [seccion, setSeccion] = useState<string>('A');
  const [matriculados, setMatriculados] = useState<string>('15');
  const [evaluados, setEvaluados] = useState<string>('14');
  const [docenteAplicador, setDocenteAplicador] = useState('');
  const [area, setArea] = useState<AreaEvaluacion | null>(null);
  const [observacion, setObservacion] = useState('');

  const [errorPaso, setErrorPaso] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPaso(1);
    setErrorPaso(null);
    setEsNuevaIe(false);
    setNuevaIe(crearNuevaIeInicial());

    if (fichaEditar) {
      setCodigoModular(fichaEditar.codigo_modular);
      setInstitucionEncontrada(fichaEditar.institucion || null);
      setGrado(
        gradosDisponibles.includes(fichaEditar.grado)
          ? fichaEditar.grado
          : cfgModalidad.gradoDefecto
      );
      setSeccion(fichaEditar.seccion);
      setMatriculados(String(fichaEditar.matriculados));
      setEvaluados(String(fichaEditar.evaluados));
      setDocenteAplicador(fichaEditar.docente_aplicador);
      setArea(fichaEditar.area);
      setObservacion(fichaEditar.observacion || '');
    } else {
      setCodigoModular(codigoModularUsuario || '');
      setInstitucionEncontrada(null);
      setGrado(cfgModalidad.gradoDefecto);
      setSeccion('A');
      setMatriculados('15');
      setEvaluados('14');
      setDocenteAplicador(nombreUsuario);
      setArea(null);
      setObservacion('');
    }
  }, [
    open,
    fichaEditar,
    codigoModularUsuario,
    nombreUsuario,
    modalidad,
    cfgModalidad.gradoDefecto,
    gradosDisponibles,
    codigosCatalogo,
  ]);

  useEffect(() => {
    if (!open) return;
    const limpio = codigoModular.replace(/\D/g, '');
    if (limpio.length !== 7) {
      if (!fichaEditar) setInstitucionEncontrada(null);
      setEsNuevaIe(false);
      return;
    }

    let cancelado = false;
    setBuscandoIe(true);

    api
      .buscarInstitucion(limpio)
      .then((inst) => {
        if (!cancelado) {
          setInstitucionEncontrada(inst);
          setEsNuevaIe(false);
        }
      })
      .catch(() => {
        if (!cancelado) {
          setInstitucionEncontrada(null);
          setEsNuevaIe(true);
        }
      })
      .finally(() => {
        if (!cancelado) setBuscandoIe(false);
      });

    return () => {
      cancelado = true;
    };
  }, [codigoModular, open, fichaEditar]);

  if (!open) return null;

  const validarPaso = (p: number): boolean => {
    setErrorPaso(null);
    if (p === 1) {
      if (!/^\d{7}$/.test(codigoModular.trim())) {
        setErrorPaso(
          'El código modular debe tener exactamente 7 dígitos numéricos.'
        );
        return false;
      }
      if (!institucionEncontrada) {
        if (
          nuevaIe.nombre.trim().length < 3 ||
          !nuevaIe.departamento ||
          !nuevaIe.provincia ||
          !nuevaIe.distrito.trim()
        ) {
          setErrorPaso(
            'I.E. nueva: complete Nombre de I.E., Departamento, Provincia y Distrito.'
          );
          return false;
        }
      }
    }
    if (p === 2 && (!grado || !seccion || !gradosDisponibles.includes(grado))) {
      setErrorPaso('Seleccione un grado y una sección válidos para la modalidad.');
      return false;
    }
    if (p === 3) {
      const mat = Number(matriculados);
      const eva = Number(evaluados);
      if (!Number.isInteger(mat) || mat <= 0) {
        setErrorPaso(
          'La cantidad de matriculados debe ser un número entero mayor a 0.'
        );
        return false;
      }
      if (!Number.isInteger(eva) || eva <= 0) {
        setErrorPaso(
          'La cantidad de evaluados debe ser un número entero mayor a 0.'
        );
        return false;
      }
      if (eva > mat) {
        setErrorPaso(
          'La cantidad de estudiantes evaluados no puede ser mayor que los matriculados.'
        );
        return false;
      }
      if (totalEstudiantesEditar > 0 && eva < totalEstudiantesEditar) {
        setErrorPaso(
          `Ya hay ${totalEstudiantesEditar} estudiantes registrados en esta ficha.`
        );
        return false;
      }
    }
    if (p === 4 && docenteAplicador.trim().length < 3) {
      setErrorPaso(
        'Ingrese el nombre completo del docente que realiza la evaluación.'
      );
      return false;
    }
    if (p === 5 && !area) {
      setErrorPaso('Seleccione el área de evaluación para esta ficha.');
      return false;
    }
    return true;
  };

  const avanzar = (e?: React.MouseEvent) => {
    e?.preventDefault();
    if (validarPaso(paso)) {
      setPaso((prev) => Math.min(5, prev + 1));
    }
  };

  const retroceder = () => {
    setErrorPaso(null);
    setPaso((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paso < 5) {
      avanzar();
      return;
    }
    for (let i = 1; i <= 5; i += 1) {
      if (!validarPaso(i)) {
        setPaso(i);
        return;
      }
    }
    if (!area) return;

    setGuardando(true);
    setErrorPaso(null);
    try {
      await onGuardar({
        modalidad,
        codigo_modular: codigoModular.trim(),
        grado,
        seccion,
        matriculados: Number(matriculados),
        evaluados: Number(evaluados),
        docente_aplicador: docenteAplicador.trim(),
        observacion: observacion.trim(),
        area,
        usa_parcial: true,
        institucion_nueva:
          !institucionEncontrada && esNuevaIe ? nuevaIe : undefined,
      });
      onClose();
    } catch (err) {
      setErrorPaso(
        err instanceof Error ? err.message : 'No se pudo guardar la ficha.'
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ficha-wizard-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-2xl rounded-2xl border border-emerald-200 bg-white shadow-2xl my-auto overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-emerald-200 bg-emerald-50/70 px-6 py-4">
          <div>
            <h2
              id="ficha-wizard-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              {fichaEditar
                ? 'Editar Ficha de Evaluación'
                : 'Nueva Ficha de Evaluación Diagnóstica'}
            </h2>
            <p className="text-xs text-emerald-900">
              Hoja PRESENTACIÓN · DRE Ica · {cfgModalidad.nombre}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-100 hover:text-emerald-900"
            aria-label="Cerrar formulario"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-6 py-3">
          <ol className="grid grid-cols-5 gap-2">
            {PASOS.map((item) => {
              const completado = paso > item.num;
              const activo = paso === item.num;
              return (
                <li key={item.num}>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.num < paso || validarPaso(paso)) {
                        setPaso(item.num);
                      }
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                      activo
                        ? 'bg-emerald-600 text-white font-semibold'
                        : completado
                        ? 'bg-emerald-100 text-emerald-900 font-medium hover:bg-emerald-200/70'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-mono ${
                        activo
                          ? 'bg-white text-emerald-800'
                          : completado
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {completado ? <Check className="h-3 w-3" /> : item.num}
                    </span>
                    <span className="hidden sm:inline truncate">
                      {item.titulo}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorPaso && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorPaso}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={paso}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.16 }}
            >
              {/* PASO 1 */}
              {paso === 1 && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="ficha-codigo-modular"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Paso 1: Código modular de la I.E. (7 dígitos)
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="ficha-codigo-modular"
                        type="text"
                        inputMode="numeric"
                        maxLength={7}
                        disabled={Boolean(fichaEditar)}
                        value={codigoModular}
                        onChange={(e) =>
                          setCodigoModular(
                            e.target.value.replace(/\D/g, '').slice(0, 7)
                          )
                        }
                        placeholder="Ej. código modular de 7 dígitos"
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 font-mono text-base tracking-wider text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:bg-slate-100"
                      />
                      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                    {!fichaEditar && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span>Registradas ({cfgModalidad.nombreCorto}):</span>
                        {codigosCatalogo.map((cod) => (
                          <button
                            key={cod}
                            type="button"
                            onClick={() => setCodigoModular(cod)}
                            className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] text-emerald-900 hover:bg-emerald-100"
                          >
                            {cod}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {buscandoIe && (
                    <p className="text-xs text-emerald-700">
                      Verificando código modular en la base de datos...
                    </p>
                  )}

                  {institucionEncontrada && !buscandoIe && (
                    <>
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900">
                        <div className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
                          <span>
                            I.E. identificada en el padrón oficial: datos cargados automáticamente.
                          </span>
                        </div>
                        {institucionEncontrada.estado && (
                          <span
                            className={`font-semibold ${
                              institucionEncontrada.estado.toLowerCase() === 'inactivo'
                                ? 'text-amber-700'
                                : 'text-emerald-800'
                            }`}
                          >
                            {institucionEncontrada.estado}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-500">
                            Nombre de I.E.
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={institucionEncontrada.nombre}
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500">
                            Nivel / Modalidad oficial
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={institucionEncontrada.nivel_modalidad}
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500">
                            Gestión / Tipo
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={institucionEncontrada.gestion || institucionEncontrada.tipo_ie}
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500">
                            Departamento
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={institucionEncontrada.departamento}
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500">
                            Provincia
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={institucionEncontrada.provincia}
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500">
                            Distrito
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={institucionEncontrada.distrito}
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500">
                            UGEL
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={institucionEncontrada.ugel}
                            className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {esNuevaIe && !institucionEncontrada && !buscandoIe && (
                    <UbigeoNuevaIeFields
                      value={nuevaIe}
                      onChange={setNuevaIe}
                    />
                  )}
                </div>
              )}

              {/* PASO 2: Grado restringido por modalidad */}
              {paso === 2 && (
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-slate-800">
                    Paso 2: Grado y Sección evaluada ({cfgModalidad.nombreCorto})
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="ficha-grado"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Grado ({cfgModalidad.nombre})
                      </label>
                      <select
                        id="ficha-grado"
                        disabled={Boolean(fichaEditar) || gradosDisponibles.length === 1}
                        value={grado}
                        onChange={(e) => setGrado(e.target.value as GradoEscolar)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none disabled:bg-slate-100"
                      >
                        {gradosDisponibles.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-slate-500">
                        {modalidad === 'EBA'
                          ? 'EBA Ciclo Avanzado evalúa 1.º, 2.º, 3.º y 4.º Grado (10 ítems fijos).'
                          : `Grados habilitados: ${gradosDisponibles.join(', ')}.`}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="ficha-seccion"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Sección
                      </label>
                      <select
                        id="ficha-seccion"
                        value={seccion}
                        onChange={(e) => setSeccion(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                      >
                        {SECCIONES_DISPONIBLES.map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* PASO 3 */}
              {paso === 3 && (
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-slate-800">
                    Paso 3: Cantidad de estudiantes matriculados y evaluados
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="ficha-matriculados"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Estudiantes matriculados
                      </label>
                      <input
                        id="ficha-matriculados"
                        type="number"
                        min={1}
                        max={500}
                        value={matriculados}
                        onChange={(e) => setMatriculados(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-base tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ficha-evaluados"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Estudiantes evaluados
                      </label>
                      <input
                        id="ficha-evaluados"
                        type="number"
                        min={1}
                        max={Number(matriculados) || 500}
                        value={evaluados}
                        onChange={(e) => setEvaluados(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-base tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950">
                    <strong>Importante:</strong> Solo considere estudiantes que
                    rindieron la evaluación (evaluados ≤ matriculados).
                  </p>
                </div>
              )}

              {/* PASO 4 */}
              {paso === 4 && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="ficha-docente"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Paso 4: Nombre del docente que realiza la evaluación
                    </label>
                    <input
                      id="ficha-docente"
                      type="text"
                      value={docenteAplicador}
                      onChange={(e) => setDocenteAplicador(e.target.value)}
                      placeholder="Apellidos y nombres del docente"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* PASO 5: Área restringida por modalidad y sin autoselección */}
              {paso === 5 && (
                <div className="space-y-4">
                  <div>
                    <span className="block text-sm font-semibold text-slate-800">
                      Paso 5: Área de evaluación ({cfgModalidad.nombreCorto}) y observaciones
                    </span>
                    <p className="mt-1 text-xs text-slate-500">
                      {fichaEditar
                        ? tieneEstudiantes
                          ? 'El área no se puede cambiar porque ya existen estudiantes registrados en esta ficha.'
                          : 'Puede confirmar o cambiar el área de esta ficha antes de guardar.'
                        : areaUsuario === 'comunicacion'
                        ? 'Como docente de Comunicación, seleccione si esta ficha corresponde a Comprensión Lectora o Producción Escrita.'
                        : 'Haga clic para confirmar el área curricular de esta ficha antes de guardar.'}
                    </p>
                    <div
                      className={`mt-2 grid grid-cols-1 gap-3 ${
                        areasPaso5.length === 1
                          ? 'sm:grid-cols-1 max-w-sm'
                          : areasPaso5.length === 3
                          ? 'sm:grid-cols-3'
                          : 'sm:grid-cols-2'
                      }`}
                    >
                      {areasPaso5.map((ar) => {
                        const IconAr =
                          ar === 'matematica'
                            ? Calculator
                            : ar === 'escritura'
                            ? PenTool
                            : BookOpen;
                        const subLabel =
                          ar === 'matematica'
                            ? `${preguntasPorDefecto('matematica', grado, modalidad)} ítems · ${
                                modalidad === 'EBR_SECUNDARIA'
                                  ? '4 competencias (manual) · ✔ · X -'
                                  : modalidad === 'EBR_PRIMARIA' || modalidad === 'EBA'
                                  ? 'fijos · 4 competencias oficiales · ✔ · X -'
                                  : '✔ · X -'
                              }`
                            : ar === 'lectura'
                            ? modalidad === 'EBR_SECUNDARIA'
                              ? 'Por textos · 3 capacidades (manual) · ✔ · X -'
                              : modalidad === 'EBR_PRIMARIA'
                              ? 'Por textos (10 ítems) · 3 capacidades oficiales · ✔ · X -'
                              : '10 ítems fijos (P1–P9 Lee, P10 Escribe) · por textos · ✔ · X -'
                            : modalidad === 'EBR_SECUNDARIA'
                            ? 'Criterios adaptables · 3 capacidades · ✔ · X -'
                            : 'Criterios adaptables · ✔ · X -';
                        const seleccionado = area === ar;

                        return (
                          <button
                            key={ar}
                            type="button"
                            disabled={tieneEstudiantes}
                            onClick={() => {
                              setArea(ar);
                              setErrorPaso(null);
                            }}
                            className={`flex items-start justify-between gap-2.5 rounded-lg border p-3 text-left transition-colors disabled:opacity-70 ${
                              seleccionado
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600/30'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <IconAr className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
                              <div>
                                <div className="text-xs font-bold">
                                  {etiquetaArea(ar, modalidad)}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {subLabel}
                                </div>
                              </div>
                            </div>
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                seleccionado
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {seleccionado && <Check className="h-2.5 w-2.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="ficha-observacion"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Observación de la evaluación (opcional)
                    </label>
                    <textarea
                      id="ficha-observacion"
                      rows={3}
                      value={observacion}
                      onChange={(e) => setObservacion(e.target.value)}
                      placeholder="Incidencias durante la aplicación, turno, inasistencias justificadas, etc."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={paso === 1}
              onClick={retroceder}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Anterior</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>

              {paso < 5 ? (
                <button
                  key="wizard-btn-next"
                  type="button"
                  onClick={avanzar}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <span>Siguiente</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  key="wizard-btn-submit"
                  type="submit"
                  disabled={guardando}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {guardando
                      ? 'Guardando...'
                      : fichaEditar
                      ? 'Actualizar ficha'
                      : 'Guardar ficha y abrir matriz'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
