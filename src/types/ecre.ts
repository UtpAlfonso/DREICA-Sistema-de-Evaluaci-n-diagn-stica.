export type ModalidadEducativa = 'EBA' | 'EBR_PRIMARIA' | 'EBR_SECUNDARIA';
export type RolUsuario = 'docente' | 'directivo' | 'ugel' | 'admin';
export type AreaEvaluacion = 'matematica' | 'lectura' | 'escritura';
export type AreaUsuario = AreaEvaluacion | 'comunicacion';
export type GradoEscolar =
  | 'PRIMERO'
  | 'SEGUNDO'
  | 'TERCERO'
  | 'CUARTO'
  | 'QUINTO'
  | 'SEXTO';
export type EstadoFicha = 'borrador' | 'enviado';

// A = ✔ (Adecuada), P = · (Parcial), I = X (Inadecuada), O = - (Omitida)
export type ValorRespuesta = 'A' | 'P' | 'I' | 'O';

export type NivelLogroNombre =
  | 'PREVIO AL INICIO'
  | 'INICIO'
  | 'PROCESO'
  | 'SATISFACTORIO';

export const MODALIDADES_LISTA: ModalidadEducativa[] = [
  'EBA',
  'EBR_PRIMARIA',
  'EBR_SECUNDARIA',
];

export interface ModalidadConfig {
  id: ModalidadEducativa;
  nombre: string;
  nombreCorto: string;
  subtitulo: string;
  descripcion: string;
  grados: GradoEscolar[];
  gradoDefecto: GradoEscolar;
  areas: AreaEvaluacion[];
  tieneEscritura: boolean;
  usaCapacidadesMatematica: boolean;
  etiquetaComunicacion: boolean;
  nivelInstitucionLabel: string;
}

export const MODALIDADES_CONFIG: Record<ModalidadEducativa, ModalidadConfig> = {
  EBA: {
    id: 'EBA',
    nombre: 'EBA Avanzado (1.º a 4.º Grado)',
    nombreCorto: 'EBA Avanzado',
    subtitulo: 'Educación Básica Alternativa',
    descripcion:
      'Ciclo Avanzado (1.º a 4.º grado): instrumento oficial de 10 ítems fijos en Comunicación (Lectura y Escritura) y Matemática con competencias CNEB preestablecidas.',
    grados: ['PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO'],
    gradoDefecto: 'PRIMERO',
    areas: ['lectura', 'matematica'],
    tieneEscritura: false,
    usaCapacidadesMatematica: false,
    etiquetaComunicacion: true,
    nivelInstitucionLabel: 'Básica Alternativa - Avanzado',
  },
  EBR_PRIMARIA: {
    id: 'EBR_PRIMARIA',
    nombre: 'EBR Primaria (2.º, 4.º y 6.º Grado)',
    nombreCorto: 'EBR Primaria',
    subtitulo: 'Educación Básica Regular · Nivel Primaria',
    descripcion:
      'Evaluación diagnóstica de 10 ítems en 2.º, 4.º y 6.º grado con competencias (Matemática) y capacidades (Lectura) oficiales preestablecidas.',
    grados: ['SEGUNDO', 'CUARTO', 'SEXTO'],
    gradoDefecto: 'CUARTO',
    areas: ['matematica', 'lectura'],
    tieneEscritura: false,
    usaCapacidadesMatematica: false,
    etiquetaComunicacion: false,
    nivelInstitucionLabel: 'Básica Regular - Primaria',
  },
  EBR_SECUNDARIA: {
    id: 'EBR_SECUNDARIA',
    nombre: 'EBR Secundaria (1.º a 5.º Grado)',
    nombreCorto: 'EBR Secundaria',
    subtitulo: 'Educación Básica Regular · Nivel Secundaria',
    descripcion:
      'Grados 1.º a 5.º: Matemática (42/43 ítems fijos) y Comunicación Lectura (18 ítems en 3 textos) con competencias/capacidades oficiales fijas y niveles de logro preestablecidos; Escritura con criterios adaptables.',
    grados: ['PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO', 'QUINTO'],
    gradoDefecto: 'PRIMERO',
    areas: ['matematica', 'lectura', 'escritura'],
    tieneEscritura: true,
    usaCapacidadesMatematica: false,
    etiquetaComunicacion: true,
    nivelInstitucionLabel: 'Básica Regular - Secundaria',
  },
};

export const GRADOS_POR_MODALIDAD: Record<ModalidadEducativa, GradoEscolar[]> = {
  EBA: MODALIDADES_CONFIG.EBA.grados,
  EBR_PRIMARIA: MODALIDADES_CONFIG.EBR_PRIMARIA.grados,
  EBR_SECUNDARIA: MODALIDADES_CONFIG.EBR_SECUNDARIA.grados,
};

export const AREAS_POR_MODALIDAD: Record<ModalidadEducativa, AreaEvaluacion[]> = {
  EBA: MODALIDADES_CONFIG.EBA.areas,
  EBR_PRIMARIA: MODALIDADES_CONFIG.EBR_PRIMARIA.areas,
  EBR_SECUNDARIA: MODALIDADES_CONFIG.EBR_SECUNDARIA.areas,
};

export const GRADOS_EBA: GradoEscolar[] = ['PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO'];

export const TODOS_LOS_GRADOS: GradoEscolar[] = [
  'PRIMERO',
  'SEGUNDO',
  'TERCERO',
  'CUARTO',
  'QUINTO',
  'SEXTO',
];

export const SECCIONES_DISPONIBLES = [
  'ÚNICA',
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'Q',
  'R',
  'S',
  'T',
  'U',
] as const;

export const UGELES_REGION_ICA = [
  'UGEL ICA',
  'UGEL CHINCHA',
  'UGEL PISCO',
  'UGEL NASCA',
  'UGEL PALPA',
] as const;

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: RolUsuario;
  modalidad?: ModalidadEducativa | null;
  codigo_modular: string | null;
  area: AreaUsuario | null;
  ugel_asignada: string | null;
  creado_en: string;
}

export interface Institucion {
  codigo_modular: string;
  nombre: string;
  modalidad?: ModalidadEducativa | null;
  nivel_modalidad: string;
  gestion: string;
  tipo_ie: 'PÚBLICA' | 'PRIVADA';
  direccion: string;
  departamento: string;
  provincia: string;
  distrito: string;
  ugel: string;
  centro_poblado: string;
  codigo_local: string;
  estado?: string;
  forma_atencion?: string;
}

export interface Competencia {
  id: number;
  area: AreaEvaluacion;
  orden: number;
  nombre: string;
  modalidad?: ModalidadEducativa | 'TODAS';
  descripcion?: string;
}

export interface Capacidad {
  id: number;
  competencia_id: number;
  orden: number;
  nombre: string;
  descripcion: string;
}

export interface PlantillaPregunta {
  id: number;
  modalidad?: ModalidadEducativa;
  area: AreaEvaluacion;
  grado: GradoEscolar;
  codigo_pregunta: string;
  texto_nro: number | null;
  competencia_id: number;
  capacidad_id?: number | null;
}

export interface EstructuraTexto {
  texto_num: number;
  titulo: string;
  num_preguntas: number; // 1 a 6 según modalidad y tabla oficial
}

export interface ConfigNivel {
  id: number;
  area: AreaEvaluacion;
  nivel: NivelLogroNombre;
  porcentaje_min: number;
  porcentaje_max: number;
}

export interface SistemaConfig {
  habilitar_escritura: boolean;
}

export interface Estudiante {
  id: number;
  evaluacion_id: number;
  orden: number;
  apellidos_nombres: string;
  respuestas: Record<string, ValorRespuesta>;
}

export interface AsignacionPreguntaDocente {
  competencia_id: number;
  capacidad_id?: number | null;
}

export interface Evaluacion {
  id: number;
  usuario_id: number;
  modalidad?: ModalidadEducativa;
  codigo_modular: string;
  institucion?: Institucion;
  grado: GradoEscolar;
  seccion: string;
  area: AreaEvaluacion;
  usa_parcial: boolean;
  matriculados: number;
  evaluados: number;
  docente_aplicador: string;
  observacion: string;
  num_preguntas: number;
  estructura_textos: EstructuraTexto[] | null;
  mapa_preguntas?: Record<string, AsignacionPreguntaDocente> | null;
  estado: EstadoFicha;
  pdf_url: string | null;
  pdf_nombre: string | null;
  pdf_tamano: number | null;
  pdf_actualizado_en?: string | null;
  creado_en: string;
  actualizado_en: string;
  total_estudiantes_registrados?: number;
  estudiantes?: Estudiante[];
}

export interface FichaIEGrado {
  id?: number;
  modalidad?: ModalidadEducativa;
  codigo_modular: string;
  usuario_id?: number;
  grado: GradoEscolar;
  secciones: number;
  matriculados: number;
  evaluados: number;
  director_nombre: string;
  observacion: string;
  estado: EstadoFicha;
}

export interface PreguntaDefinicion {
  codigo: string;
  etiqueta: string;
  texto_num?: number;
  texto_titulo?: string;
  competencia_id?: number;
  competencia_nombre?: string;
  capacidad_id?: number;
  capacidad_nombre?: string;
  situacion_titulo?: string;
  nocion_matematica?: string;
  desempeno_texto?: string;
  clave_respuesta?: string;
  enunciado?: string;
}

export interface ResumenEstudiante {
  estudiante_id: number;
  orden: number;
  apellidos_nombres: string;
  adecuadas: number;
  parciales: number;
  inadecuadas: number;
  omitidas: number;
  porcentaje_adecuadas: number;
  nivel_logro: NivelLogroNombre;
}

export interface ResumenPregunta {
  codigo: string;
  etiqueta: string;
  texto_num?: number;
  competencia_id?: number;
  competencia_nombre?: string;
  capacidad_id?: number;
  capacidad_nombre?: string;
  adecuadas: number;
  parciales: number;
  inadecuadas: number;
  omitidas: number;
  total_respuestas: number;
  porcentaje_logro: number;
}

export interface ResumenTexto {
  texto_num: number;
  titulo: string;
  num_preguntas: number;
  adecuadas: number;
  parciales: number;
  inadecuadas: number;
  omitidas: number;
  porcentaje_logro: number;
}

export interface ResumenCompetencia {
  competencia_id: number;
  orden: number;
  nombre: string;
  adecuadas: number;
  parciales: number;
  inadecuadas: number;
  omitidas: number;
  total: number;
  adecuadas_pct: number;
  parciales_pct: number;
  inadecuadas_pct: number;
  omitidas_pct: number;
}

export interface ResumenCapacidad {
  capacidad_id: number;
  competencia_id: number;
  competencia_nombre: string;
  orden: number;
  nombre: string;
  adecuadas: number;
  parciales: number;
  inadecuadas: number;
  omitidas: number;
  total: number;
  adecuadas_pct: number;
  parciales_pct: number;
  inadecuadas_pct: number;
  omitidas_pct: number;
}

export interface ConteoNiveles {
  'PREVIO AL INICIO': number;
  INICIO: number;
  PROCESO: number;
  SATISFACTORIO: number;
}

export interface ResumenEvaluacion {
  evaluacion_id: number;
  total_estudiantes_registrados: number;
  total_preguntas: number;
  participacion_pct: number;
  promedio_adecuadas: number;
  promedio_adecuadas_pct: number;
  totales_globales: {
    adecuadas: number;
    parciales: number;
    inadecuadas: number;
    omitidas: number;
    total_celdas: number;
    adecuadas_pct: number;
    parciales_pct: number;
    inadecuadas_pct: number;
    omitidas_pct: number;
  };
  niveles: ConteoNiveles;
  por_estudiante: ResumenEstudiante[];
  por_pregunta: ResumenPregunta[];
  por_texto: ResumenTexto[];
  por_competencia: ResumenCompetencia[];
  por_capacidad: ResumenCapacidad[];
  preguntas_mas_dificiles: ResumenPregunta[];
  preguntas_mas_faciles: ResumenPregunta[];
}

export interface ConsolidadoItem {
  evaluacion: Evaluacion;
  institucion: Institucion;
  resumen: ResumenEvaluacion;
}

export const SIMBOLO_RESPUESTA: Record<
  ValorRespuesta,
  {
    simbolo: string;
    nombre: string;
    atajo: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
  }
> = {
  A: {
    simbolo: '✔',
    nombre: 'Adecuada',
    atajo: '1',
    bgClass: 'bg-emerald-50 hover:bg-emerald-100',
    textClass: 'text-emerald-800 font-semibold',
    borderClass: 'border-emerald-300',
  },
  I: {
    simbolo: 'X',
    nombre: 'Inadecuada',
    atajo: '2',
    bgClass: 'bg-red-50 hover:bg-red-100',
    textClass: 'text-red-800 font-semibold',
    borderClass: 'border-red-300',
  },
  O: {
    simbolo: '-',
    nombre: 'Omitida',
    atajo: '3',
    bgClass: 'bg-slate-100 hover:bg-slate-200',
    textClass: 'text-slate-700 font-semibold',
    borderClass: 'border-slate-300',
  },
  P: {
    simbolo: '·',
    nombre: 'Parcial',
    atajo: '4',
    bgClass: 'bg-amber-50 hover:bg-amber-100',
    textClass: 'text-amber-800 font-bold',
    borderClass: 'border-amber-300',
  },
};

// Paleta fija oficial para todos los gráficos
export const PALETA_RESPUESTAS = {
  adecuadas: '#16A34A', // Verde
  parciales: '#EAB308', // Amarillo
  inadecuadas: '#DC2626', // Rojo
  omitidas: '#94A3B8', // Gris
};

export const PALETA_NIVELES: Record<NivelLogroNombre, string> = {
  'PREVIO AL INICIO': '#DC2626', // Rojo
  INICIO: '#EA580C', // Naranja
  PROCESO: '#EAB308', // Amarillo
  SATISFACTORIO: '#16A34A', // Verde
};

export const COLORES_NIVEL: Record<
  NivelLogroNombre,
  { bg: string; text: string; hex: string }
> = {
  'PREVIO AL INICIO': {
    bg: 'bg-red-50',
    text: 'text-red-800',
    hex: '#DC2626',
  },
  INICIO: {
    bg: 'bg-orange-50',
    text: 'text-orange-800',
    hex: '#EA580C',
  },
  PROCESO: {
    bg: 'bg-yellow-50',
    text: 'text-yellow-800',
    hex: '#EAB308',
  },
  SATISFACTORIO: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    hex: '#16A34A',
  },
};

export interface ParametroNivelSecundaria {
  nivel: NivelLogroNombre;
  etiqueta: string;
  itemsEtiqueta: string;
  respuestas_min: number;
  respuestas_max: number;
}

export const PARAMETROS_NIVEL_SECUNDARIA: ParametroNivelSecundaria[] = [
  {
    nivel: 'PREVIO AL INICIO',
    etiqueta: 'Antes del proceso (Previo al inicio)',
    itemsEtiqueta: '0 – 2 respuestas correctas (escala 10 ítems)',
    respuestas_min: 0,
    respuestas_max: 2,
  },
  {
    nivel: 'INICIO',
    etiqueta: 'Inicio',
    itemsEtiqueta: '3 – 5 respuestas correctas (escala 10 ítems)',
    respuestas_min: 3,
    respuestas_max: 5,
  },
  {
    nivel: 'PROCESO',
    etiqueta: 'Proceso',
    itemsEtiqueta: '6 – 8 respuestas correctas (escala 10 ítems)',
    respuestas_min: 6,
    respuestas_max: 8,
  },
  {
    nivel: 'SATISFACTORIO',
    etiqueta: 'Satisfactorio',
    itemsEtiqueta: '9 – 10 respuestas correctas (escala 10 ítems)',
    respuestas_min: 9,
    respuestas_max: 10,
  },
];

export interface TablaNivelSecundariaPrueba {
  id: 'lectura_18' | 'matematica_42' | 'matematica_43';
  titulo: string;
  totalPreguntas: number;
  rangos: ParametroNivelSecundaria[];
}

export const PARAMETROS_NIVEL_SECUNDARIA_POR_PRUEBA: TablaNivelSecundariaPrueba[] = [
  {
    id: 'lectura_18',
    titulo: 'Comunicación – Lectura (1.º a 5.º Grado · 18 preguntas fijas)',
    totalPreguntas: 18,
    rangos: [
      {
        nivel: 'PREVIO AL INICIO',
        etiqueta: 'Antes del proceso (Previo al inicio)',
        itemsEtiqueta: '0 – 5 respuestas correctas',
        respuestas_min: 0,
        respuestas_max: 5,
      },
      {
        nivel: 'INICIO',
        etiqueta: 'Inicio',
        itemsEtiqueta: '6 – 10 respuestas correctas',
        respuestas_min: 6,
        respuestas_max: 10,
      },
      {
        nivel: 'PROCESO',
        etiqueta: 'Proceso',
        itemsEtiqueta: '11 – 16 respuestas correctas',
        respuestas_min: 11,
        respuestas_max: 16,
      },
      {
        nivel: 'SATISFACTORIO',
        etiqueta: 'Satisfactorio',
        itemsEtiqueta: '17 – 18 respuestas correctas',
        respuestas_min: 17,
        respuestas_max: 18,
      },
    ],
  },
  {
    id: 'matematica_42',
    titulo: 'Matemática (1.º, 2.º, 4.º y 5.º Grado · 42 preguntas fijas)',
    totalPreguntas: 42,
    rangos: [
      {
        nivel: 'PREVIO AL INICIO',
        etiqueta: 'Antes del proceso (Previo al inicio)',
        itemsEtiqueta: '0 – 12 respuestas correctas',
        respuestas_min: 0,
        respuestas_max: 12,
      },
      {
        nivel: 'INICIO',
        etiqueta: 'Inicio',
        itemsEtiqueta: '13 – 25 respuestas correctas',
        respuestas_min: 13,
        respuestas_max: 25,
      },
      {
        nivel: 'PROCESO',
        etiqueta: 'Proceso',
        itemsEtiqueta: '26 – 37 respuestas correctas',
        respuestas_min: 26,
        respuestas_max: 37,
      },
      {
        nivel: 'SATISFACTORIO',
        etiqueta: 'Satisfactorio',
        itemsEtiqueta: '38 – 42 respuestas correctas',
        respuestas_min: 38,
        respuestas_max: 42,
      },
    ],
  },
  {
    id: 'matematica_43',
    titulo: 'Matemática (3.º Grado · 43 preguntas fijas)',
    totalPreguntas: 43,
    rangos: [
      {
        nivel: 'PREVIO AL INICIO',
        etiqueta: 'Antes del proceso (Previo al inicio)',
        itemsEtiqueta: '0 – 12 respuestas correctas',
        respuestas_min: 0,
        respuestas_max: 12,
      },
      {
        nivel: 'INICIO',
        etiqueta: 'Inicio',
        itemsEtiqueta: '13 – 25 respuestas correctas',
        respuestas_min: 13,
        respuestas_max: 25,
      },
      {
        nivel: 'PROCESO',
        etiqueta: 'Proceso',
        itemsEtiqueta: '26 – 38 respuestas correctas',
        respuestas_min: 26,
        respuestas_max: 38,
      },
      {
        nivel: 'SATISFACTORIO',
        etiqueta: 'Satisfactorio',
        itemsEtiqueta: '39 – 43 respuestas correctas',
        respuestas_min: 39,
        respuestas_max: 43,
      },
    ],
  },
];

export const PARAMETROS_NIVEL_EBA: ParametroNivelSecundaria[] = [
  {
    nivel: 'PREVIO AL INICIO',
    etiqueta: 'Previo al inicio',
    itemsEtiqueta: '0 – 2 respuestas correctas (1 – 2)',
    respuestas_min: 0,
    respuestas_max: 2,
  },
  {
    nivel: 'INICIO',
    etiqueta: 'En inicio (Inicio)',
    itemsEtiqueta: '3 – 5 respuestas correctas',
    respuestas_min: 3,
    respuestas_max: 5,
  },
  {
    nivel: 'PROCESO',
    etiqueta: 'En proceso (Proceso)',
    itemsEtiqueta: '6 – 8 respuestas correctas',
    respuestas_min: 6,
    respuestas_max: 8,
  },
  {
    nivel: 'SATISFACTORIO',
    etiqueta: 'Satisfactorio',
    itemsEtiqueta: '9 – 10 respuestas correctas',
    respuestas_min: 9,
    respuestas_max: 10,
  },
];

export function etiquetaNivelLogro(
  nivel: NivelLogroNombre,
  modalidad?: ModalidadEducativa | null
): string {
  if (modalidad === 'EBR_SECUNDARIA' && nivel === 'PREVIO AL INICIO') {
    return 'ANTES DEL PROCESO';
  }
  return nivel;
}
