import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileCheck2,
  GraduationCap,
  PenTool,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import {
  AREAS_POR_MODALIDAD,
  AreaUsuario,
  Institucion,
  MODALIDADES_CONFIG,
  ModalidadEducativa,
  RolUsuario,
  UGELES_REGION_ICA,
  Usuario,
} from '../types/ecre';
import { api } from '../services/api';
import { etiquetaArea } from '../utils/exports';
import {
  NuevaIeForm,
  UbigeoNuevaIeFields,
  crearNuevaIeInicial,
} from './UbigeoNuevaIeFields';
import dreIcaLogo from '../assets/images/dre_ica_emblem_1795815117873.jpg';
import heroClassroomImg from '../assets/images/hero_educacion_ica_1795815119289.jpg';
import deskEvalImg from '../assets/images/educacion_evaluacion_aula_1795815120247.jpg';

interface AuthViewProps {
  modalidad: ModalidadEducativa;
  onCambiarModalidad: () => void;
  onAuthenticated: (usuario: Usuario) => void;
  onAbrirTourVoz: () => void;
}

interface CredencialDemoItem {
  id: number;
  rolLabel: string;
  correo: string;
  pass: string;
  detalle: string;
  destacado: boolean;
  icon: typeof Building2;
}

const CREDENCIALES_POR_MODALIDAD: Record<ModalidadEducativa, CredencialDemoItem[]> = {
  EBA: [
    {
      id: 4,
      rolLabel: 'Representante UGEL · EBA',
      correo: 'especialista.eba@ugelica.gob.pe',
      pass: 'Ugel2026!',
      detalle: 'Especialista exclusivo EBA · Consolidado regional (solo lectura)',
      destacado: true,
      icon: Building2,
    },
    {
      id: 3,
      rolLabel: 'Directivo de I.E. (EBA)',
      correo: 'director.polo@ceba.edu.pe',
      pass: 'Director2026!',
      detalle: 'CEBA José Toribio Polo · Consolidado 1.º a 4.º grado',
      destacado: false,
      icon: FileCheck2,
    },
    {
      id: 1,
      rolLabel: 'Docente Matemática (EBA)',
      correo: 'cmendoza@ceba.edu.pe',
      pass: 'Docente2026!',
      detalle: 'CEBA José Toribio Polo · 1.º a 4.º · 10 ítems fijos',
      destacado: false,
      icon: Calculator,
    },
    {
      id: 2,
      rolLabel: 'Docente Comunicación (EBA)',
      correo: 'rhuaman@ceba.edu.pe',
      pass: 'Docente2026!',
      detalle: 'CEBA José Toribio Polo · Lectura + Escritura (10 ítems)',
      destacado: false,
      icon: BookOpen,
    },
    {
      id: 19,
      rolLabel: 'UGEL Palpa · EBA',
      correo: 'ugel.palpa@ugelica.gob.pe',
      pass: 'Ugel2026!',
      detalle: 'Consolidado exclusivo UGEL Palpa · EBA',
      destacado: false,
      icon: Building2,
    },
    {
      id: 5,
      rolLabel: 'Administrador DRE Ica',
      correo: 'admin@ugelica.gob.pe',
      pass: 'Admin2026!',
      detalle: 'Catálogo BD-IIEE, usuarios UGEL por modalidad y rangos',
      destacado: false,
      icon: ShieldCheck,
    },
  ],
  EBR_PRIMARIA: [
    {
      id: 13,
      rolLabel: 'Representante UGEL · EBR Primaria',
      correo: 'especialista.primaria@ugelica.gob.pe',
      pass: 'Ugel2026!',
      detalle: 'Especialista regional EBR Primaria (2.º, 4.º y 6.º)',
      destacado: true,
      icon: Building2,
    },
    {
      id: 8,
      rolLabel: 'Directivo Primaria',
      correo: 'directora.primaria@primariaica.edu.pe',
      pass: 'Director2026!',
      detalle: 'I.E. 22303 Santa Margarita · 2.º, 4.º y 6.º',
      destacado: false,
      icon: FileCheck2,
    },
    {
      id: 6,
      rolLabel: 'Docente Matemática Primaria',
      correo: 'erojas@primariaica.edu.pe',
      pass: 'Docente2026!',
      detalle: 'I.E. 22303 · 10 ítems · 4 competencias oficiales',
      destacado: false,
      icon: Calculator,
    },
    {
      id: 7,
      rolLabel: 'Docente Comp. Lectora Primaria',
      correo: 'mquispe@primariaica.edu.pe',
      pass: 'Docente2026!',
      detalle: 'I.E. 22303 · Textos oficiales (10 ítems · 3 capacidades)',
      destacado: false,
      icon: BookOpen,
    },
    {
      id: 15,
      rolLabel: 'UGEL Ica · Primaria',
      correo: 'ugel.ica@ugelica.gob.pe',
      pass: 'Ugel2026!',
      detalle: 'Consolidado exclusivo UGEL Ica',
      destacado: false,
      icon: Building2,
    },
    {
      id: 16,
      rolLabel: 'UGEL Chincha · Primaria',
      correo: 'ugel.chincha@ugelica.gob.pe',
      pass: 'Ugel2026!',
      detalle: 'Consolidado exclusivo UGEL Chincha',
      destacado: false,
      icon: Building2,
    },
    {
      id: 5,
      rolLabel: 'Administrador DRE Ica',
      correo: 'admin@ugelica.gob.pe',
      pass: 'Admin2026!',
      detalle: 'Catálogo BD-IIEE, usuarios UGEL por modalidad y rangos',
      destacado: false,
      icon: ShieldCheck,
    },
  ],
  EBR_SECUNDARIA: [
    {
      id: 14,
      rolLabel: 'Representante UGEL · EBR Secundaria',
      correo: 'especialista.secundaria@ugelica.gob.pe',
      pass: 'Ugel2026!',
      detalle: 'Especialista regional EBR Secundaria (1.º a 5.º)',
      destacado: true,
      icon: Building2,
    },
    {
      id: 12,
      rolLabel: 'Directivo Secundaria',
      correo: 'director.sanluis@sanluis.edu.pe',
      pass: 'Director2026!',
      detalle: 'I.E. San Luis Gonzaga · 1.º a 5.º Grado',
      destacado: false,
      icon: FileCheck2,
    },
    {
      id: 9,
      rolLabel: 'Docente Matemática Secundaria',
      correo: 'vaparcana@sanluis.edu.pe',
      pass: 'Docente2026!',
      detalle: 'Matriz oficial (42/43 ítems) · 4 Competencias · 1.º a 5.º',
      destacado: false,
      icon: Calculator,
    },
    {
      id: 10,
      rolLabel: 'Docente Comunicación Secundaria',
      correo: 'scardenas@sanluis.edu.pe',
      pass: 'Docente2026!',
      detalle: 'Lectura y Escritura · Elige el apartado al crear cada ficha',
      destacado: false,
      icon: BookOpen,
    },
    {
      id: 17,
      rolLabel: 'UGEL Pisco · Secundaria',
      correo: 'ugel.pisco@ugelica.gob.pe',
      pass: 'Ugel2026!',
      detalle: 'Consolidado exclusivo UGEL Pisco',
      destacado: false,
      icon: Building2,
    },
    {
      id: 18,
      rolLabel: 'UGEL Nasca · Secundaria',
      correo: 'ugel.nasca@ugelica.gob.pe',
      pass: 'Ugel2026!',
      detalle: 'Consolidado exclusivo UGEL Nasca',
      destacado: false,
      icon: Building2,
    },
    {
      id: 5,
      rolLabel: 'Administrador DRE Ica',
      correo: 'admin@ugelica.gob.pe',
      pass: 'Admin2026!',
      detalle: 'Catálogo BD-IIEE, usuarios UGEL por modalidad y rangos',
      destacado: false,
      icon: ShieldCheck,
    },
  ],
};

export const AuthView: React.FC<AuthViewProps> = ({
  modalidad,
  onCambiarModalidad,
  onAuthenticated,
  onAbrirTourVoz,
}) => {
  const cfgModalidad = MODALIDADES_CONFIG[modalidad];
  const areasPermitidas = AREAS_POR_MODALIDAD[modalidad];
  const areasRegistro: AreaUsuario[] =
    modalidad === 'EBR_SECUNDARIA'
      ? ['matematica', 'comunicacion']
      : areasPermitidas;
  const credencialesLista = CREDENCIALES_POR_MODALIDAD[modalidad];

  const [modo, setModo] = useState<'login' | 'registro'>('login');
  const [rolRegistro, setRolRegistro] = useState<'docente' | 'directivo' | 'ugel'>('docente');
  const [ugelAsignada, setUgelAsignada] = useState<string>(UGELES_REGION_ICA[0]);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [codigoModular, setCodigoModular] = useState('');
  const [instEncontrada, setInstEncontrada] = useState<Institucion | null>(null);
  const [esNuevaIe, setEsNuevaIe] = useState(false);
  const [buscandoCodigo, setBuscandoCodigo] = useState(false);
  const [nuevaIe, setNuevaIe] = useState<NuevaIeForm>(crearNuevaIeInicial);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [area, setArea] = useState<AreaUsuario>(areasRegistro[0]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<number | null>(null);

  useEffect(() => {
    setArea(
      modalidad === 'EBR_SECUNDARIA'
        ? 'matematica'
        : AREAS_POR_MODALIDAD[modalidad][0]
    );
  }, [modalidad]);

  useEffect(() => {
    if (modo !== 'registro' || rolRegistro === 'ugel') return;
    const limpio = codigoModular.replace(/\D/g, '');
    if (limpio.length !== 7) {
      setInstEncontrada(null);
      setEsNuevaIe(false);
      return;
    }

    let cancelado = false;
    setBuscandoCodigo(true);
    api
      .buscarInstitucion(limpio)
      .then((inst) => {
        if (!cancelado) {
          setInstEncontrada(inst);
          setEsNuevaIe(false);
        }
      })
      .catch(() => {
        if (!cancelado) {
          setInstEncontrada(null);
          setEsNuevaIe(true);
        }
      })
      .finally(() => {
        if (!cancelado) setBuscandoCodigo(false);
      });

    return () => {
      cancelado = true;
    };
  }, [codigoModular, modo, rolRegistro]);

  const verificarCodigoModularManual = async () => {
    setError(null);
    const limpio = codigoModular.replace(/\D/g, '');
    if (limpio.length !== 7) {
      setError('Ingrese un código modular de 7 dígitos para verificar.');
      return;
    }
    setBuscandoCodigo(true);
    try {
      const inst = await api.buscarInstitucion(limpio);
      setInstEncontrada(inst);
      setEsNuevaIe(false);
    } catch {
      setInstEncontrada(null);
      setEsNuevaIe(true);
    } finally {
      setBuscandoCodigo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!correo.trim() || !password) {
      setError('Complete su correo institucional y contraseña.');
      return;
    }

    let instResuelta = instEncontrada;
    let requiereNuevaIe = esNuevaIe;

    if (modo === 'registro') {
      if (nombre.trim().length < 3) {
        setError('Ingrese sus apellidos y nombres completos.');
        return;
      }
      if (rolRegistro !== 'ugel') {
        const codLimpio = codigoModular.trim();
        if (!/^\d{7}$/.test(codLimpio)) {
          setError('Ingrese un código modular válido de 7 dígitos.');
          return;
        }
        if (!instResuelta && !requiereNuevaIe) {
          setCargando(true);
          try {
            instResuelta = await api.buscarInstitucion(codLimpio);
            setInstEncontrada(instResuelta);
            setEsNuevaIe(false);
          } catch {
            setInstEncontrada(null);
            setEsNuevaIe(true);
            requiereNuevaIe = true;
            setCargando(false);
            setError(
              'Código modular no registrado en el catálogo. Complete los datos de la nueva I.E. debajo y presione Registrar.'
            );
            return;
          }
        }
        if (!instResuelta && requiereNuevaIe) {
          if (
            nuevaIe.nombre.trim().length < 3 ||
            !nuevaIe.departamento ||
            !nuevaIe.provincia ||
            !nuevaIe.distrito.trim()
          ) {
            setError(
              'Complete el nombre de la nueva I.E., Departamento, Provincia y Distrito.'
            );
            return;
          }
        }
      }
      if (password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
    }

    setCargando(true);
    try {
      const resp =
        modo === 'login'
          ? await api.login(correo, password, modalidad)
          : await api.registro({
              nombre,
              correo,
              password,
              rol: rolRegistro as RolUsuario,
              modalidad,
              codigo_modular: rolRegistro === 'ugel' ? null : codigoModular.trim(),
              area: rolRegistro === 'docente' ? area : null,
              ugel_asignada: rolRegistro === 'ugel' ? ugelAsignada : undefined,
              institucion_nueva:
                rolRegistro !== 'ugel' && !instResuelta && requiereNuevaIe
                  ? nuevaIe
                  : undefined,
            });
      onAuthenticated(resp.usuario);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo completar el acceso.'
      );
    } finally {
      setCargando(false);
    }
  };

  const handleDemoLogin = async (usuarioId: number) => {
    setError(null);
    setCargando(true);
    try {
      const resp = await api.loginDemo(usuarioId);
      onAuthenticated(resp.usuario);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión.');
    } finally {
      setCargando(false);
    }
  };

  const copiarCredencial = (
    e: React.MouseEvent,
    id: number,
    mail: string,
    pass: string
  ) => {
    e.stopPropagation();
    setCorreo(mail);
    setPassword(pass);
    setModo('login');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${mail} / ${pass}`).catch(() => {});
    }
    setCopiadoId(id);
    setTimeout(() => setCopiadoId(null), 1800);
  };

  const renderAreaIcon = (ar: AreaUsuario) => {
    if (ar === 'matematica') return Calculator;
    if (ar === 'escritura') return PenTool;
    return BookOpen;
  };

  return (
    <div className="min-h-screen bg-[#f5fbf6] flex flex-col">
      {/* Cabecera institucional DRE Ica verde claro */}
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
                {cfgModalidad.nombre} · {cfgModalidad.subtitulo}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCambiarModalidad}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Cambiar modalidad</span>
            </button>
            <button
              type="button"
              onClick={onAbrirTourVoz}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shadow-xs"
            >
              <Volume2 className="h-4 w-4" />
              <span className="hidden sm:inline">Tour guiado en voz</span>
              <span className="sm:hidden">Tour</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-8 space-y-7">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Columna izquierda: Hero DRE Ica + Modalidad activa + Credenciales */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            {/* Hero con imagen educativa DRE Ica */}
            <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white">
              <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                      Dirección Regional de Educación de Ica · {cfgModalidad.nombreCorto}
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance leading-tight">
                      {cfgModalidad.nombre}
                    </h1>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {cfgModalidad.descripcion}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onAbrirTourVoz}
                      className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100"
                    >
                      <Volume2 className="h-4 w-4 text-emerald-700" />
                      <span>Escuchar guía en voz</span>
                    </button>
                  </div>
                </div>

                {/* Fotografía principal de aula Ica */}
                <div className="md:col-span-5 relative min-h-[220px] bg-emerald-100 overflow-hidden">
                  <img
                    src={heroClassroomImg}
                    alt="Docente y estudiantes en aula de la región Ica"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-emerald-950/20 to-transparent flex items-end p-4">
                    <div className="text-white">
                      <p className="text-xs font-bold">{cfgModalidad.nombre}</p>
                      <p className="text-[11px] text-emerald-100">
                        Ica · Chincha · Nasca · Palpa · Pisco
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tira inferior con áreas habilitadas para esta modalidad */}
              <div
                className={`grid grid-cols-1 gap-3 border-t border-emerald-100 bg-emerald-50/45 p-4 ${
                  areasPermitidas.length === 3 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
                }`}
              >
                {areasPermitidas.map((ar) => {
                  const IconArea = renderAreaIcon(ar);
                  let detalleArea = 'Evaluación diagnóstica ECRE';
                  if (ar === 'matematica') {
                    detalleArea =
                      modalidad === 'EBR_SECUNDARIA'
                        ? '4 competencias CNEB (asignación manual). Símbolos ✔ · X -.'
                        : modalidad === 'EBA'
                        ? '1.º a 4.º grado · 10 ítems fijos · 4 competencias CNEB. Símbolos ✔ · X -.'
                        : '10 ítems · 4 competencias oficiales. Símbolos ✔ · X -.';
                  } else if (ar === 'lectura') {
                    detalleArea =
                      modalidad === 'EBR_SECUNDARIA'
                        ? '3 capacidades de lectura (asignación manual). Símbolos ✔ · X -.'
                        : modalidad === 'EBR_PRIMARIA'
                        ? 'Por textos (10 ítems) · 3 capacidades oficiales. Símbolos ✔ · X -.'
                        : '1.º a 4.º · 10 ítems fijos (P1–P9 Lee, P10 Escribe). Símbolos ✔ · X -.';
                  } else if (ar === 'escritura') {
                    detalleArea =
                      modalidad === 'EBR_SECUNDARIA'
                        ? 'Criterios adaptables · 3 capacidades (asignación manual). Símbolos ✔ · X -.'
                        : 'Criterios adaptables. Símbolos ✔ · X -.';
                  }

                  return (
                    <motion.div
                      key={ar}
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.15 }}
                      className="rounded-xl border border-emerald-200/80 bg-white p-3"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                        <IconArea className="h-3.5 w-3.5 text-emerald-700" />
                        <span>{etiquetaArea(ar, modalidad)}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{detalleArea}</p>
                    </motion.div>
                  );
                })}

                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.15 }}
                  className="relative overflow-hidden rounded-xl border border-emerald-200/80 bg-emerald-100 min-h-[74px]"
                >
                  <img
                    src={deskEvalImg}
                    alt="Revisión de cuadernillos diagnósticos ECRE en aula"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-2">
                    <span className="text-[11px] font-semibold text-white">
                      Diagnóstico en aula
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Credenciales de acceso UGEL y otros roles para esta modalidad */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="rounded-2xl border border-emerald-200 bg-white p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-emerald-700" />
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    Credenciales de demostración · {cfgModalidad.nombreCorto}
                  </h2>
                </div>
                <span className="text-xs font-medium text-emerald-700">
                  Clic en la tarjeta para ingresar o copie los datos
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {credencialesLista.map((item, idx) => {
                  const Icono = item.icon;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: 0.04 * idx }}
                      whileHover={{ y: -2 }}
                      onClick={() => handleDemoLogin(item.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleDemoLogin(item.id);
                        }
                      }}
                      className={`group cursor-pointer flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                        item.destacado
                          ? 'sm:col-span-2 border-emerald-400 bg-emerald-50/75 hover:bg-emerald-100/75'
                          : 'border-emerald-200/80 bg-emerald-50/30 hover:border-emerald-400 hover:bg-emerald-50'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <Icono className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                          <span className="truncate">{item.rolLabel}</span>
                          {item.destacado && (
                            <span className="text-[11px] font-semibold text-emerald-700">
                              · Ver Consolidado UGEL
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 truncate">
                          {item.detalle}
                        </p>
                        <p className="font-mono text-[11px] text-emerald-900 truncate">
                          Usuario: {item.correo} · Clave: {item.pass}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) =>
                            copiarCredencial(e, item.id, item.correo, item.pass)
                          }
                          title="Rellenar formulario con estas credenciales"
                          className="rounded-md border border-emerald-200 bg-white p-1.5 text-emerald-700 hover:bg-emerald-50"
                        >
                          {copiadoId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <ArrowRight className="h-4 w-4 text-emerald-700 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </motion.section>

          {/* Columna derecha: Login y Registro con nueva IE + Ubigeo */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="w-full rounded-2xl border border-emerald-200 bg-white p-6 sm:p-7 shadow-sm">
              <div className="grid grid-cols-2 rounded-lg bg-emerald-50 p-1 mb-5 border border-emerald-100">
                <button
                  type="button"
                  onClick={() => {
                    setModo('login');
                    setError(null);
                  }}
                  className={`rounded-md py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    modo === 'login'
                      ? 'bg-white text-emerald-900 font-semibold shadow-sm'
                      : 'text-slate-600 hover:text-emerald-900'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModo('registro');
                    setError(null);
                  }}
                  className={`rounded-md py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    modo === 'registro'
                      ? 'bg-white text-emerald-900 font-semibold shadow-sm'
                      : 'text-slate-600 hover:text-emerald-900'
                  }`}
                >
                  Registrar cuenta
                </button>
              </div>

              <h2 className="font-display text-xl font-bold text-slate-900">
                {modo === 'login'
                  ? `Ingreso · ${cfgModalidad.nombreCorto}`
                  : `Registro · ${cfgModalidad.nombreCorto}`}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {modo === 'login'
                  ? 'Ingrese su correo y contraseña o seleccione un acceso rápido.'
                  : rolRegistro === 'ugel'
                  ? 'Registre su cuenta de representante UGEL seleccionando la provincia correspondiente (solo lectura regional).'
                  : 'Ingrese manualmente el código modular de 7 dígitos de su I.E. Presione "Verificar" para validar en catálogo o registrar una I.E. nueva.'}
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {modo === 'registro' && (
                  <>
                    <div>
                      <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Perfil a registrar
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setRolRegistro('docente')}
                          className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                            rolRegistro === 'docente'
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          Docente aplicador
                        </button>
                        <button
                          type="button"
                          onClick={() => setRolRegistro('directivo')}
                          className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                            rolRegistro === 'directivo'
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          Directivo de I.E.
                        </button>
                        <button
                          type="button"
                          onClick={() => setRolRegistro('ugel')}
                          className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                            rolRegistro === 'ugel'
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          Representante UGEL
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-nombre"
                        className="block text-sm font-medium text-slate-700"
                      >
                        Apellidos y nombres completos
                      </label>
                      <input
                        id="auth-nombre"
                        type="text"
                        required
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        placeholder="Ej. María Elena Quispe Torres"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                      />
                    </div>

                    {rolRegistro === 'ugel' ? (
                      <div>
                        <label
                          htmlFor="auth-ugel-asignada"
                          className="block text-sm font-medium text-slate-700"
                        >
                          UGEL asignada (Región Ica)
                        </label>
                        <select
                          id="auth-ugel-asignada"
                          value={ugelAsignada}
                          onChange={(e) => setUgelAsignada(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                        >
                          {UGELES_REGION_ICA.map((ug) => (
                            <option key={ug} value={ug}>
                              {ug}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-[11px] text-emerald-800">
                          Visualizará únicamente las instituciones educativas pertenecientes a {ugelAsignada}.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div>
                          <label
                            htmlFor="auth-codmod"
                            className="block text-sm font-medium text-slate-700"
                          >
                            Código modular de la I.E. (7 dígitos)
                          </label>
                          <div className="mt-1 flex gap-2">
                            <input
                              id="auth-codmod"
                              type="text"
                              inputMode="numeric"
                              maxLength={7}
                              required
                              value={codigoModular}
                              onChange={(e) => {
                                const limpio = e.target.value
                                  .replace(/\D/g, '')
                                  .slice(0, 7);
                                setCodigoModular(limpio);
                                if (instEncontrada?.codigo_modular !== limpio) {
                                  setInstEncontrada(null);
                                }
                              }}
                              placeholder="Ingrese 7 dígitos (ej. 0275941)"
                              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm tracking-wider text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                            />
                            <button
                              type="button"
                              disabled={buscandoCodigo || codigoModular.length !== 7}
                              onClick={verificarCodigoModularManual}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap"
                            >
                              {buscandoCodigo ? 'Buscando...' : 'Verificar'}
                            </button>
                          </div>
                          {instEncontrada && (
                            <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/90 px-3 py-2 text-xs text-emerald-950 space-y-1">
                              <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                                <span>{instEncontrada.nombre}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-emerald-900">
                                <span>
                                  <strong>Nivel/Modalidad:</strong> {instEncontrada.nivel_modalidad}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  <strong>UGEL:</strong> {instEncontrada.ugel}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {instEncontrada.departamento} / {instEncontrada.provincia} /{' '}
                                  {instEncontrada.distrito}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-600">
                                <span>
                                  <strong>Gestión:</strong> {instEncontrada.gestion}
                                </span>
                                {instEncontrada.estado && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className={
                                        instEncontrada.estado.toLowerCase() === 'inactivo'
                                          ? 'font-semibold text-amber-700'
                                          : 'font-semibold text-emerald-700'
                                      }
                                    >
                                      Estado oficial: {instEncontrada.estado}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          )}
                          {!instEncontrada && !buscandoCodigo && (
                            <button
                              type="button"
                              onClick={() => setEsNuevaIe((v) => !v)}
                              className="mt-1.5 text-[11px] font-semibold text-emerald-700 hover:underline"
                            >
                              {esNuevaIe
                                ? 'Ocultar formulario de nueva I.E.'
                                : '¿I.E. nueva no registrada? Completar datos manualmente'}
                            </button>
                          )}
                        </div>

                        {esNuevaIe && !instEncontrada && (
                          <UbigeoNuevaIeFields
                            value={nuevaIe}
                            onChange={setNuevaIe}
                            compacto
                          />
                        )}
                      </>
                    )}
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-correo"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="auth-correo"
                    type="email"
                    required
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    placeholder="usuario@dreica.edu.pe"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Contraseña
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="auth-password"
                      type={mostrarPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                      aria-label={
                        mostrarPassword
                          ? 'Ocultar contraseña'
                          : 'Ver contraseña'
                      }
                    >
                      {mostrarPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {modo === 'registro' && rolRegistro === 'docente' && (
                  <div>
                    <span className="block text-sm font-medium text-slate-700">
                      Área curricular principal ({cfgModalidad.nombreCorto})
                    </span>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {areasRegistro.map((ar) => {
                        const IconAr = renderAreaIcon(ar);
                        return (
                          <button
                            key={ar}
                            type="button"
                            onClick={() => setArea(ar)}
                            className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                              area === ar
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <IconAr className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {etiquetaArea(ar, modalidad)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {modalidad === 'EBR_SECUNDARIA' && area === 'comunicacion' && (
                      <p className="mt-1.5 text-[11px] text-emerald-800">
                        El docente de Comunicación podrá crear fichas de Comprensión Lectora o Producción Escrita desde su panel.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={cargando}
                  className="mt-2 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-60"
                >
                  {cargando
                    ? 'Verificando en servidor...'
                    : modo === 'login'
                    ? 'Ingresar a la plataforma'
                    : 'Registrar cuenta y continuar'}
                </button>
              </form>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
};
