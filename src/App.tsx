import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AreaEvaluacion,
  Competencia,
  ConfigNivel,
  Estudiante,
  Evaluacion,
  GradoEscolar,
  MODALIDADES_CONFIG,
  ModalidadEducativa,
  PlantillaPregunta,
  SistemaConfig,
  Usuario,
  ValorRespuesta,
} from './types/ecre';
import { api } from './services/api';
import { calcularResumenEvaluacion } from './utils/calculations';
import { etiquetaArea } from './utils/exports';
import { ModalidadSelectorView } from './components/ModalidadSelectorView';
import { AuthView } from './components/AuthView';
import { FichaWizardModal } from './components/FichaWizardModal';
import { MatrizEvaluacion } from './components/MatrizEvaluacion';
import { GraficosEvaluacion } from './components/GraficosEvaluacion';
import { ModeloPdfSection } from './components/ModeloPdfSection';
import { PanelDirectivo } from './components/PanelDirectivo';
import { PanelUgel } from './components/PanelUgel';
import { AdminPanel } from './components/AdminPanel';
import { ConfigNivelesModal } from './components/ConfigNivelesModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { VoiceTour } from './components/VoiceTour';
import { NuevaIeForm } from './components/UbigeoNuevaIeFields';
import dreIcaLogo from './assets/images/dre_ica_emblem_1795815117873.jpg';

type IconProps = React.SVGProps<SVGSVGElement>;

const ArrowLeft = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="m12 19-7-7 7-7" /><path d="M19 12H5" />
  </svg>
);
const BarChart3 = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M3 3v18h18" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" />
  </svg>
);
const FileSpreadsheet = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8M12 13v4" />
  </svg>
);
const FileText = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" />
  </svg>
);
const LogOut = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5M21 12H9" />
  </svg>
);
const Pencil = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M12 20h9" /><path d="m16.5 3.5 4 4L8 20l-5 1 1-5z" />
  </svg>
);
const Plus = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" {...props}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const Trash2 = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" />
  </svg>
);
const Volume2 = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
  </svg>
);

type SeccionApp = 'fichas' | 'directivo' | 'ugel' | 'admin';
type TabFicha = 'matriz' | 'graficos' | 'pdf';

const DEMO_ROLES_POR_MODALIDAD: Record<
  ModalidadEducativa,
  { id: number; label: string }[]
> = {
  EBA: [
    { id: 1, label: 'EBA · Docente Mat. (4.º)' },
    { id: 2, label: 'EBA · Docente Lec. (4.º)' },
    { id: 3, label: 'EBA · Directivo CEBA' },
    { id: 4, label: 'UGEL · EBA (Todas)' },
    { id: 19, label: 'UGEL Palpa · EBA' },
    { id: 5, label: 'Admin DRE Ica' },
  ],
  EBR_PRIMARIA: [
    { id: 6, label: 'Primaria · Docente Mat.' },
    { id: 7, label: 'Primaria · Docente Lec.' },
    { id: 8, label: 'Primaria · Directivo I.E.' },
    { id: 13, label: 'UGEL · Primaria (Todas)' },
    { id: 15, label: 'UGEL Ica · Primaria' },
    { id: 16, label: 'UGEL Chincha · Primaria' },
    { id: 5, label: 'Admin DRE Ica' },
  ],
  EBR_SECUNDARIA: [
    { id: 9, label: 'Secundaria · Docente Mat.' },
    { id: 10, label: 'Secundaria · Comunicación' },
    { id: 12, label: 'Secundaria · Directivo I.E.' },
    { id: 14, label: 'UGEL · Secundaria (Todas)' },
    { id: 17, label: 'UGEL Pisco · Secundaria' },
    { id: 18, label: 'UGEL Nasca · Secundaria' },
    { id: 5, label: 'Admin DRE Ica' },
  ],
};

export default function App() {
  const [modalidadSeleccionada, setModalidadSeleccionada] =
    useState<ModalidadEducativa | null>(null);
  const [modalidadUgel, setModalidadUgel] = useState<ModalidadEducativa>('EBA');
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [seccionActiva, setSeccionActiva] = useState<SeccionApp>('fichas');

  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  const [configNiveles, setConfigNiveles] = useState<ConfigNivel[]>([]);
  const [competencias, setCompetencias] = useState<Competencia[]>([]);
  const [plantillaPreguntas, setPlantillaPreguntas] = useState<PlantillaPregunta[]>([]);
  const [sistemaConfig, setSistemaConfig] = useState<SistemaConfig>({
    habilitar_escritura: true,
  });
  const [cargandoLista, setCargandoLista] = useState(false);

  const [fichaActiva, setFichaActiva] = useState<Evaluacion | null>(null);
  const [estudiantesActivos, setEstudiantesActivos] = useState<Estudiante[]>([]);
  const [tabFicha, setTabFicha] = useState<TabFicha>('matriz');
  const [modoSoloLectura, setModoSoloLectura] = useState(false);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [fichaEditar, setFichaEditar] = useState<Evaluacion | null>(null);
  const [fichaEliminar, setFichaEliminar] = useState<Evaluacion | null>(null);
  const [eliminandoFicha, setEliminandoFicha] = useState(false);
  const [configNivelesOpen, setConfigNivelesOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const cargarDatosIniciales = useCallback(
    async (user: Usuario, modFallback: ModalidadEducativa | null) => {
      setCargandoLista(true);
      try {
        const modParam =
          user.rol === 'docente' || user.rol === 'ugel'
            ? user.modalidad || modFallback || undefined
            : undefined;
        const [niveles, listaEval, comps, plantilla, sysCfg] = await Promise.all([
          api.obtenerConfigNiveles(),
          api.listarEvaluaciones(modParam),
          api.obtenerCompetencias(),
          api.obtenerPlantillaPreguntas(),
          api.obtenerSistemaConfig(),
        ]);
        setConfigNiveles(niveles);
        setEvaluaciones(listaEval);
        setCompetencias(comps);
        setPlantillaPreguntas(plantilla);
        setSistemaConfig(sysCfg);

        if (user.rol === 'directivo') {
          setSeccionActiva('directivo');
        } else if (user.rol === 'ugel' || user.rol === 'admin') {
          setSeccionActiva('ugel');
        } else {
          setSeccionActiva('fichas');
        }
      } finally {
        setCargandoLista(false);
      }
    },
    []
  );

  useEffect(() => {
    if (usuario) {
      cargarDatosIniciales(usuario, modalidadSeleccionada);
    }
  }, [usuario, modalidadSeleccionada, cargarDatosIniciales]);

  const resumenFichaActiva = useMemo(() => {
    if (!fichaActiva) return null;
    return calcularResumenEvaluacion(
      fichaActiva,
      estudiantesActivos,
      configNiveles,
      competencias,
      plantillaPreguntas
    );
  }, [
    fichaActiva,
    estudiantesActivos,
    configNiveles,
    competencias,
    plantillaPreguntas,
  ]);

  const abrirFicha = async (ev: Evaluacion, soloLectura: boolean) => {
    const completa = await api.obtenerEvaluacion(ev.id);
    setFichaActiva(completa);
    setEstudiantesActivos(completa.estudiantes || []);
    setModoSoloLectura(soloLectura);
    setTabFicha('matriz');
  };

  const cambiarRolDemo = async (usuarioId: number) => {
    const resp = await api.loginDemo(usuarioId);
    setFichaActiva(null);
    setUsuario(resp.usuario);
    if (resp.usuario.modalidad) {
      setModalidadSeleccionada(resp.usuario.modalidad);
      setModalidadUgel(resp.usuario.modalidad);
    }
  };

  const cerrarSesion = () => {
    api.clearSession();
    setUsuario(null);
    setFichaActiva(null);
    setEvaluaciones([]);
    setModalidadSeleccionada(null);
  };

  const handleGuardarFichaWizard = async (payload: {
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
  }) => {
    if (fichaEditar) {
      const actualizada = await api.actualizarEvaluacion(fichaEditar.id, payload);
      setEvaluaciones((prev) =>
        prev.map((e) => (e.id === actualizada.id ? actualizada : e))
      );
      if (fichaActiva?.id === actualizada.id) {
        setFichaActiva(actualizada);
      }
      setFichaEditar(null);
    } else {
      const creada = await api.crearEvaluacion(payload);
      setEvaluaciones((prev) => [creada, ...prev]);
      await abrirFicha(creada, false);
    }
  };

  const confirmarEliminarFicha = async () => {
    if (!fichaEliminar) return;
    setEliminandoFicha(true);
    try {
      await api.eliminarEvaluacion(fichaEliminar.id);
      setEvaluaciones((prev) => prev.filter((e) => e.id !== fichaEliminar.id));
      if (fichaActiva?.id === fichaEliminar.id) {
        setFichaActiva(null);
      }
      setFichaEliminar(null);
    } finally {
      setEliminandoFicha(false);
    }
  };

  const handleGuardarConfigEvaluacion = async (
    patch: Partial<
      Pick<
        Evaluacion,
        'num_preguntas' | 'estructura_textos' | 'usa_parcial' | 'mapa_preguntas'
      >
    >
  ) => {
    if (!fichaActiva) return;
    const actualizada = await api.actualizarEvaluacion(fichaActiva.id, patch);
    setFichaActiva(actualizada);
    setEvaluaciones((prev) =>
      prev.map((e) => (e.id === actualizada.id ? actualizada : e))
    );
  };

  const handleGuardarEstudiante = async (payload: {
    id?: number;
    apellidos_nombres: string;
    respuestas: Record<string, ValorRespuesta>;
  }) => {
    if (!fichaActiva) return;
    const guardado = await api.guardarEstudiante(fichaActiva.id, payload);
    setEstudiantesActivos((prev) => {
      const existe = prev.some((s) => s.id === guardado.id);
      if (existe) {
        return prev.map((s) => (s.id === guardado.id ? guardado : s));
      }
      return [...prev, guardado];
    });
  };

  const handleGuardarMatrizLote = async (actualizados: Estudiante[]) => {
    if (!fichaActiva) return;
    await api.guardarMatrizCompleta(fichaActiva.id, actualizados);
  };

  const handleEliminarEstudiante = async (estudianteId: number) => {
    if (!fichaActiva) return;
    await api.eliminarEstudiante(fichaActiva.id, estudianteId);
    setEstudiantesActivos((prev) =>
      prev
        .filter((s) => s.id !== estudianteId)
        .map((s, idx) => ({ ...s, orden: idx + 1 }))
    );
  };

  const handleSubirPdf = async (file: File) => {
    if (!fichaActiva) return;
    const actualizada = await api.subirPdf(fichaActiva.id, file);
    setFichaActiva(actualizada);
    setEvaluaciones((prev) =>
      prev.map((e) => (e.id === actualizada.id ? actualizada : e))
    );
  };

  const handleEliminarPdf = async () => {
    if (!fichaActiva) return;
    const actualizada = await api.eliminarPdf(fichaActiva.id);
    setFichaActiva(actualizada);
    setEvaluaciones((prev) =>
      prev.map((e) => (e.id === actualizada.id ? actualizada : e))
    );
  };

  const handleGuardarNiveles = async (actualizados: ConfigNivel[]) => {
    const res = await api.actualizarConfigNiveles(actualizados);
    setConfigNiveles(res);
  };

  if (!usuario) {
    if (!modalidadSeleccionada) {
      return (
        <>
          <ModalidadSelectorView
            onSelectModalidad={(m) => {
              setModalidadSeleccionada(m);
              setModalidadUgel(m);
            }}
            onAbrirTourVoz={() => setTourOpen(true)}
          />
          <VoiceTour open={tourOpen} onClose={() => setTourOpen(false)} />
        </>
      );
    }

    return (
      <>
        <AuthView
          modalidad={modalidadSeleccionada}
          onCambiarModalidad={() => setModalidadSeleccionada(null)}
          onAuthenticated={(u) => {
            setUsuario(u);
            if (u.modalidad) {
              setModalidadSeleccionada(u.modalidad);
              setModalidadUgel(u.modalidad);
            }
          }}
          onAbrirTourVoz={() => setTourOpen(true)}
        />
        <VoiceTour open={tourOpen} onClose={() => setTourOpen(false)} />
      </>
    );
  }

  const esDocente = usuario.rol === 'docente';
  const esDirectivo = usuario.rol === 'directivo';
  const esUgel = usuario.rol === 'ugel';
  const esAdmin = usuario.rol === 'admin';
  const esUgelOAdmin = esUgel || esAdmin;

  const modalidadUsuario: ModalidadEducativa =
    usuario.modalidad || modalidadSeleccionada || 'EBA';
  const modalidadVista: ModalidadEducativa = esUgel
    ? usuario.modalidad || 'EBA'
    : esAdmin
    ? modalidadUgel
    : modalidadUsuario;
  const modConfig = MODALIDADES_CONFIG[modalidadVista];
  const demoRolesDisponibles = DEMO_ROLES_POR_MODALIDAD[modalidadVista];

  return (
    <div className="min-h-screen bg-[#f5fbf6] flex flex-col">
      {/* Barra superior institucional DRE Ica verde claro */}
      <header className="sticky top-0 z-30 border-b border-emerald-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setFichaActiva(null);
                setSeccionActiva(
                  esDirectivo ? 'directivo' : esUgelOAdmin ? 'ugel' : 'fichas'
                );
              }}
              className="flex items-center gap-2.5 font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              <img
                src={dreIcaLogo}
                alt="Logo DRE Ica"
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-lg object-cover border border-emerald-200 shadow-xs"
              />
              <span>DRE Ica · ECRE 2026</span>
            </button>
            <span className="hidden sm:inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-900 whitespace-nowrap">
              {modConfig.nombreCorto}
            </span>
          </div>

          <nav className="flex items-center gap-5 overflow-x-auto text-sm font-medium">
            {esDocente && (
              <button
                type="button"
                onClick={() => {
                  setFichaActiva(null);
                  setSeccionActiva('fichas');
                }}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                  seccionActiva === 'fichas'
                    ? 'border-b-2 border-emerald-700 text-emerald-900 font-semibold'
                    : 'text-slate-600 hover:text-emerald-800'
                }`}
              >
                Mis fichas
              </button>
            )}
            {esDirectivo && (
              <button
                type="button"
                onClick={() => {
                  setFichaActiva(null);
                  setSeccionActiva('directivo');
                }}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                  seccionActiva === 'directivo'
                    ? 'border-b-2 border-emerald-700 text-emerald-900 font-semibold'
                    : 'text-slate-600 hover:text-emerald-800'
                }`}
              >
                Consolidado de mi I.E.
              </button>
            )}
            {esUgelOAdmin && (
              <button
                type="button"
                onClick={() => {
                  setFichaActiva(null);
                  setSeccionActiva('ugel');
                }}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                  seccionActiva === 'ugel'
                    ? 'border-b-2 border-emerald-700 text-emerald-900 font-semibold'
                    : 'text-slate-600 hover:text-emerald-800'
                }`}
              >
                Consolidado UGEL
              </button>
            )}
            {usuario.rol === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setFichaActiva(null);
                  setSeccionActiva('admin');
                }}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                  seccionActiva === 'admin'
                    ? 'border-b-2 border-emerald-700 text-emerald-900 font-semibold'
                    : 'text-slate-600 hover:text-emerald-800'
                }`}
              >
                Administración
              </button>
            )}
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
            >
              <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
              <span>Tour en voz</span>
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Cambiar rol de demostración"
              value={
                demoRolesDisponibles.some((r) => r.id === usuario.id)
                  ? usuario.id
                  : ''
              }
              onChange={(e) => {
                const id = Number(e.target.value);
                if (id) cambiarRolDemo(id);
              }}
              className="hidden xl:block rounded-lg border border-emerald-200 bg-emerald-50/50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="" disabled>
                Cambiar perfil demo...
              </option>
              {demoRolesDisponibles.map((r) => (
                <option key={r.id} value={r.id}>
                  Demo: {r.label}
                </option>
              ))}
            </select>

            <div className="hidden md:block text-right">
              <p className="text-xs font-semibold text-slate-800 truncate max-w-[180px]">
                {usuario.nombre}
              </p>
              <p className="text-[11px] text-emerald-800 capitalize">
                {usuario.rol}
                {esUgel
                  ? ` · ${
                      usuario.ugel_asignada && usuario.ugel_asignada !== 'TODAS'
                        ? `${usuario.ugel_asignada} · `
                        : ''
                    }${modConfig.nombreCorto}`
                  : ''}
                {usuario.codigo_modular ? ` · ${usuario.codigo_modular}` : ''}
                {usuario.area
                  ? ` · ${etiquetaArea(usuario.area, modalidadUsuario)}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={cerrarSesion}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        <AnimatePresence mode="wait">
          {fichaActiva && resumenFichaActiva ? (
            <motion.div
              key={`ficha-${fichaActiva.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setFichaActiva(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>
                    {modoSoloLectura ? 'Volver al panel' : 'Volver a mis fichas'}
                  </span>
                </button>

                <div className="flex items-center gap-1 rounded-lg bg-emerald-100/70 p-1">
                  <button
                    type="button"
                    onClick={() => setTabFicha('matriz')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      tabFicha === 'matriz'
                        ? 'bg-white text-emerald-950 shadow-sm'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>Matriz de respuestas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTabFicha('graficos')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      tabFicha === 'graficos'
                        ? 'bg-white text-emerald-950 shadow-sm'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Gráficos D1–D10</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTabFicha('pdf')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      tabFicha === 'pdf'
                        ? 'bg-white text-emerald-950 shadow-sm'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Modelo PDF</span>
                  </button>
                </div>
              </div>

              {modoSoloLectura && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-950">
                  Visualizando ficha en modo <strong>solo lectura</strong>. Puede
                  revisar la matriz, explorar los gráficos D1–D10 y descargar los
                  reportes o el modelo PDF adjunto.
                </div>
              )}

              {tabFicha === 'matriz' && (
                <MatrizEvaluacion
                  evaluacion={fichaActiva}
                  estudiantes={estudiantesActivos}
                  resumen={resumenFichaActiva}
                  configNiveles={configNiveles}
                  competencias={competencias}
                  plantilla={plantillaPreguntas}
                  soloLectura={modoSoloLectura}
                  onCambiarEstudiantes={setEstudiantesActivos}
                  onGuardarEvaluacionConfig={handleGuardarConfigEvaluacion}
                  onGuardarEstudiante={handleGuardarEstudiante}
                  onGuardarMatrizLote={handleGuardarMatrizLote}
                  onEliminarEstudiante={handleEliminarEstudiante}
                  onAbrirConfigNiveles={() => setConfigNivelesOpen(true)}
                />
              )}

              {tabFicha === 'graficos' && (
                <GraficosEvaluacion
                  evaluacion={fichaActiva}
                  resumen={resumenFichaActiva}
                />
              )}

              {tabFicha === 'pdf' && (
                <ModeloPdfSection
                  evaluacion={fichaActiva}
                  soloLectura={modoSoloLectura}
                  onSubirPdf={handleSubirPdf}
                  onEliminarPdf={handleEliminarPdf}
                />
              )}
            </motion.div>
          ) : seccionActiva === 'directivo' && usuario.codigo_modular ? (
            <motion.div
              key="panel-directivo"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <PanelDirectivo
                codigoModular={usuario.codigo_modular}
                modalidad={modalidadUsuario}
                habilitarEscritura={MODALIDADES_CONFIG[modalidadUsuario].tieneEscritura}
                soloLectura={false}
                onAbrirFichaSoloLectura={(ev) => abrirFicha(ev, true)}
              />
            </motion.div>
          ) : seccionActiva === 'ugel' ? (
            <motion.div
              key="panel-ugel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <PanelUgel
                modalidad={modalidadVista}
                ugelAsignada={usuario.ugel_asignada}
                permitirCambiarModalidad={esAdmin}
                onCambiarModalidad={esAdmin ? setModalidadUgel : undefined}
                habilitarEscritura={MODALIDADES_CONFIG[modalidadVista].tieneEscritura}
                onAbrirFichaSoloLectura={(ev) => abrirFicha(ev, true)}
              />
            </motion.div>
          ) : seccionActiva === 'admin' ? (
            <motion.div
              key="panel-admin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <AdminPanel
                sistemaConfig={sistemaConfig}
                onSistemaConfigChange={setSistemaConfig}
                onAbrirConfigNiveles={() => setConfigNivelesOpen(true)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="panel-fichas"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200/80 bg-white p-6 shadow-xs">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    DRE Ica · Panel del Docente Aplicador · {MODALIDADES_CONFIG[modalidadUsuario].nombre}
                  </p>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Mis Fichas de Evaluación Diagnóstica
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    {MODALIDADES_CONFIG[modalidadUsuario].descripcion}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFichaEditar(null);
                    setWizardOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 whitespace-nowrap shadow-sm transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Nueva ficha de evaluación</span>
                </button>
              </div>

              {cargandoLista ? (
                <div className="rounded-xl border border-emerald-200/80 bg-white p-10 text-center text-sm text-slate-500">
                  Cargando sus fichas registradas...
                </div>
              ) : evaluaciones.length === 0 ? (
                <div className="rounded-xl border border-dashed border-emerald-300 bg-white p-12 text-center">
                  <h2 className="font-display text-base font-bold text-slate-800">
                    Aún no tiene fichas de evaluación registradas
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Complete el formulario de 5 pasos con el código modular de su
                    I.E. (o registre una I.E. nueva) para iniciar.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFichaEditar(null);
                      setWizardOpen(true);
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Crear primera ficha</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {evaluaciones.map((ev) => {
                    const estCount =
                      ev.total_estudiantes_registrados ??
                      ev.estudiantes?.length ??
                      0;
                    const modEv = ev.modalidad || modalidadUsuario;
                    return (
                      <motion.article
                        key={ev.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col justify-between rounded-xl border border-emerald-200/70 bg-white p-5 transition-colors hover:border-emerald-400 shadow-xs"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <div>
                              <span className="font-semibold text-emerald-700">
                                {etiquetaArea(ev.area, modEv)}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono">{ev.codigo_modular}</span>
                              <span aria-hidden="true"> · </span>
                              <span>
                                {ev.grado} {ev.seccion}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] font-bold uppercase ${
                                ev.estado === 'enviado'
                                  ? 'text-emerald-800'
                                  : 'text-amber-800'
                              }`}
                            >
                              {ev.estado}
                            </span>
                          </div>

                          <div>
                            <h2 className="font-display text-base font-bold text-slate-900 leading-snug">
                              {ev.institucion?.nombre || ev.codigo_modular}
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {ev.institucion?.distrito} · {ev.institucion?.ugel}
                            </p>
                          </div>

                          <div className="grid grid-cols-3 gap-2 border-y border-emerald-100 py-3 text-center">
                            <div>
                              <div className="text-[11px] text-slate-500">
                                Matriculados
                              </div>
                              <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                                {ev.matriculados}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] text-slate-500">
                                Evaluados
                              </div>
                              <div className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                                {estCount} / {ev.evaluados}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] text-slate-500">
                                Ítems
                              </div>
                              <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                                {ev.num_preguntas}
                              </div>
                            </div>
                          </div>

                          <div className="text-xs text-slate-600 space-y-1">
                            <p className="truncate">
                              <span className="text-slate-400">Aplicador:</span>{' '}
                              {ev.docente_aplicador}
                            </p>
                            <p className="truncate">
                              <span className="text-slate-400">Modelo PDF:</span>{' '}
                              {ev.pdf_nombre ? (
                                <span className="font-medium text-emerald-800">
                                  {ev.pdf_nombre}
                                </span>
                              ) : (
                                <span className="text-slate-400">
                                  Sin adjuntar
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => abrirFicha(ev, false)}
                            className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                          >
                            Abrir matriz y gráficos
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFichaEditar(ev);
                              setWizardOpen(true);
                            }}
                            title="Editar datos de la ficha"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setFichaEliminar(ev)}
                            title="Eliminar ficha"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-emerald-200/80 bg-white py-4 px-6 text-center text-xs text-slate-500">
        DRE Ica · ECRE Diagnóstica 2026 · {modConfig.nombre} · Registro, Consolidado y Resultados
      </footer>

      <FichaWizardModal
        open={wizardOpen}
        modalidad={modalidadUsuario}
        areaUsuario={usuario.area}
        codigoModularUsuario={usuario.codigo_modular}
        nombreUsuario={usuario.nombre}
        fichaEditar={fichaEditar}
        onGuardar={handleGuardarFichaWizard}
        onClose={() => {
          setWizardOpen(false);
          setFichaEditar(null);
        }}
      />

      <ConfigNivelesModal
        open={configNivelesOpen}
        modalidad={fichaActiva?.modalidad || modalidadVista}
        areaInicial={
          fichaActiva?.area ||
          (usuario.area === 'comunicacion' ? 'lectura' : usuario.area) ||
          'matematica'
        }
        niveles={configNiveles}
        habilitarEscritura={modConfig.tieneEscritura}
        soloLectura={modoSoloLectura || usuario.rol === 'ugel'}
        onGuardar={handleGuardarNiveles}
        onClose={() => setConfigNivelesOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(fichaEliminar)}
        titulo="Eliminar ficha de evaluación"
        mensaje={`¿Confirma eliminar la ficha de ${
          fichaEliminar?.institucion?.nombre || fichaEliminar?.codigo_modular
        } (${fichaEliminar?.grado} ${
          fichaEliminar?.seccion
        }) y todos sus estudiantes registrados?`}
        cargando={eliminandoFicha}
        onConfirm={confirmarEliminarFicha}
        onCancel={() => setFichaEliminar(null)}
      />

      <VoiceTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
