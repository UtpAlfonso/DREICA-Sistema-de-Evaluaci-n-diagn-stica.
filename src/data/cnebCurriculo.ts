import { Capacidad } from '../types/ecre';

export interface CompetenciaCnebInfo {
  id: number;
  area: 'matematica' | 'lectura' | 'escritura';
  orden: number;
  nombre: string;
  descripcion: string;
  aspectosReferenciales?: string[];
}

export const COMPETENCIAS_MATEMATICA_SECUNDARIA: CompetenciaCnebInfo[] = [
  {
    id: 7,
    area: 'matematica',
    orden: 1,
    nombre: 'Resuelve problemas de cantidad',
    descripcion:
      'Evalúa la comprensión del número, las operaciones aritméticas y las relaciones entre cantidades (naturales, enteros, fracciones, decimales y porcentajes según el grado).',
  },
  {
    id: 8,
    area: 'matematica',
    orden: 2,
    nombre: 'Resuelve problemas de regularidad, equivalencia y cambio',
    descripcion:
      'Evalúa la capacidad de identificar patrones, establecer equivalencias (ecuaciones e inecuaciones) y analizar relaciones de cambio o proporcionalidad.',
  },
  {
    id: 9,
    area: 'matematica',
    orden: 3,
    nombre: 'Resuelve problemas de forma, movimiento y localización',
    descripcion:
      'Evalúa la comprensión de figuras geométricas, medidas espaciales (perímetro, área, volumen), ubicaciones y transformaciones en el plano o espacio.',
  },
  {
    id: 10,
    area: 'matematica',
    orden: 4,
    nombre: 'Resuelve problemas de gestión de datos e incertidumbre',
    descripcion:
      'Evalúa la capacidad de recoger, organizar, interpretar datos estadísticos y analizar situaciones aleatorias o de probabilidad.',
  },
];

export const CAPACIDADES_LECTURA_SECUNDARIA: CompetenciaCnebInfo[] = [
  {
    id: 1,
    area: 'lectura',
    orden: 1,
    nombre: 'Obtiene información del texto escrito',
    descripcion:
      'Localiza datos explícitos relevantes en distintas partes del texto.',
  },
  {
    id: 2,
    area: 'lectura',
    orden: 2,
    nombre: 'Infiere e interpreta información del texto',
    descripcion:
      'Deduce ideas implícitas, relaciones causa-efecto, propósito del autor, significado de expresiones y tema central.',
  },
  {
    id: 3,
    area: 'lectura',
    orden: 3,
    nombre: 'Reflexiona y evalúa la forma, el contenido y contexto del texto',
    descripcion:
      'Opina sobre las ideas, estructura, recursos textuales e intención comunicativa en relación con su contexto.',
  },
];

export const CAPACIDADES_ESCRITURA_SECUNDARIA: CompetenciaCnebInfo[] = [
  {
    id: 4,
    area: 'escritura',
    orden: 1,
    nombre: 'Adecúa el texto a la situación comunicativa',
    descripcion:
      'Ajusta el registro, destinatario, propósito y formato textual al reto planteado.',
  },
  {
    id: 5,
    area: 'escritura',
    orden: 2,
    nombre: 'Organiza y desarrolla las ideas de forma coherente y cohesionada',
    descripcion:
      'Estructura el texto en párrafos o secciones con secuencia lógica, conectores y referentes sin contradicciones ni vacíos de información.',
  },
  {
    id: 6,
    area: 'escritura',
    orden: 3,
    nombre: 'Utiliza convenciones del lenguaje escrito de forma pertinente',
    descripcion:
      'Aplica adecuadamente la ortografía, puntuación, tildación, mayúsculas y gramática.',
  },
];

export const CAPACIDADES_MATEMATICA_SECUNDARIA: Capacidad[] = [];

export const COMPETENCIAS_COMUNICACION_SECUNDARIA: CompetenciaCnebInfo[] = [
  ...CAPACIDADES_LECTURA_SECUNDARIA,
  ...CAPACIDADES_ESCRITURA_SECUNDARIA,
];

export interface ItemPrimariaOficial {
  nro: number; // 1..10
  competencia_id: number; // 7..10 (Matemática) o 1..3 (Lectura)
  texto_num?: number;
  texto_titulo?: string;
}

export interface TextoPrimariaOficial {
  texto_num: number;
  titulo: string;
  num_preguntas: number;
}

export const EBR_PRIMARIA_TEXTOS_LECTURA: Record<
  'SEGUNDO' | 'CUARTO' | 'SEXTO',
  TextoPrimariaOficial[]
> = {
  SEGUNDO: [
    { texto_num: 1, titulo: 'Manzana', num_preguntas: 1 },
    { texto_num: 2, titulo: 'María y Teo se lavan las manos', num_preguntas: 1 },
    { texto_num: 3, titulo: 'Sisi felicita a Omar', num_preguntas: 1 },
    { texto_num: 4, titulo: 'Carta a Laura', num_preguntas: 2 },
    { texto_num: 5, titulo: 'Una sorpresa en el recreo', num_preguntas: 2 },
    { texto_num: 6, titulo: 'Fenómeno El Niño', num_preguntas: 3 },
  ],
  CUARTO: [
    { texto_num: 1, titulo: 'La liebre y la tortuga', num_preguntas: 4 },
    { texto_num: 2, titulo: '¿Libro o celular?', num_preguntas: 2 },
    { texto_num: 3, titulo: 'Rojo caliente azul frío', num_preguntas: 2 },
    { texto_num: 4, titulo: 'Aprendamos a montar bicicleta', num_preguntas: 2 },
  ],
  SEXTO: [
    { texto_num: 1, titulo: 'Torta de chocolate clásico', num_preguntas: 2 },
    { texto_num: 2, titulo: 'Sin criaderos no hay dengue', num_preguntas: 3 },
    {
      texto_num: 3,
      titulo: '¿Por qué las aves migratorias vuelan tan lejos?',
      num_preguntas: 3,
    },
    { texto_num: 4, titulo: 'El Papa LEON XIV se despide del Perú.', num_preguntas: 2 },
  ],
};

// IDs de competencias/capacidades CNEB:
// Matemática: 7=Cantidad, 8=Regularidad/equivalencia/cambio, 9=Forma/movimiento/localización, 10=Gestión de datos/incertidumbre
// Lectura: 1=Obtiene información, 2=Infiere e interpreta, 3=Reflexiona y evalúa
export const EBR_PRIMARIA_ESPECIFICACIONES: Record<
  'SEGUNDO' | 'CUARTO' | 'SEXTO',
  {
    matematica: ItemPrimariaOficial[];
    lectura: ItemPrimariaOficial[];
  }
> = {
  SEGUNDO: {
    matematica: [
      { nro: 1, competencia_id: 7 },
      { nro: 2, competencia_id: 7 },
      { nro: 3, competencia_id: 7 },
      { nro: 4, competencia_id: 7 },
      { nro: 5, competencia_id: 8 },
      { nro: 6, competencia_id: 8 },
      { nro: 7, competencia_id: 9 },
      { nro: 8, competencia_id: 9 },
      { nro: 9, competencia_id: 10 },
      { nro: 10, competencia_id: 10 },
    ],
    lectura: [
      { nro: 1, competencia_id: 1, texto_num: 1, texto_titulo: 'Manzana' },
      {
        nro: 2,
        competencia_id: 1,
        texto_num: 2,
        texto_titulo: 'María y Teo se lavan las manos',
      },
      {
        nro: 3,
        competencia_id: 1,
        texto_num: 3,
        texto_titulo: 'Sisi felicita a Omar',
      },
      { nro: 4, competencia_id: 1, texto_num: 4, texto_titulo: 'Carta a Laura' },
      { nro: 5, competencia_id: 2, texto_num: 4, texto_titulo: 'Carta a Laura' },
      {
        nro: 6,
        competencia_id: 1,
        texto_num: 5,
        texto_titulo: 'Una sorpresa en el recreo',
      },
      {
        nro: 7,
        competencia_id: 2,
        texto_num: 5,
        texto_titulo: 'Una sorpresa en el recreo',
      },
      {
        nro: 8,
        competencia_id: 2,
        texto_num: 6,
        texto_titulo: 'Fenómeno El Niño',
      },
      {
        nro: 9,
        competencia_id: 2,
        texto_num: 6,
        texto_titulo: 'Fenómeno El Niño',
      },
      {
        nro: 10,
        competencia_id: 2,
        texto_num: 6,
        texto_titulo: 'Fenómeno El Niño',
      },
    ],
  },
  CUARTO: {
    matematica: [
      { nro: 1, competencia_id: 7 },
      { nro: 2, competencia_id: 7 },
      { nro: 3, competencia_id: 7 },
      { nro: 4, competencia_id: 8 },
      { nro: 5, competencia_id: 8 },
      { nro: 6, competencia_id: 8 },
      { nro: 7, competencia_id: 9 },
      { nro: 8, competencia_id: 9 },
      { nro: 9, competencia_id: 10 },
      { nro: 10, competencia_id: 10 },
    ],
    lectura: [
      {
        nro: 1,
        competencia_id: 2,
        texto_num: 1,
        texto_titulo: 'La liebre y la tortuga',
      },
      {
        nro: 2,
        competencia_id: 1,
        texto_num: 1,
        texto_titulo: 'La liebre y la tortuga',
      },
      {
        nro: 3,
        competencia_id: 2,
        texto_num: 1,
        texto_titulo: 'La liebre y la tortuga',
      },
      {
        nro: 4,
        competencia_id: 1,
        texto_num: 1,
        texto_titulo: 'La liebre y la tortuga',
      },
      {
        nro: 5,
        competencia_id: 2,
        texto_num: 2,
        texto_titulo: '¿Libro o celular?',
      },
      {
        nro: 6,
        competencia_id: 2,
        texto_num: 2,
        texto_titulo: '¿Libro o celular?',
      },
      {
        nro: 7,
        competencia_id: 1,
        texto_num: 3,
        texto_titulo: 'Rojo caliente azul frío',
      },
      {
        nro: 8,
        competencia_id: 2,
        texto_num: 3,
        texto_titulo: 'Rojo caliente azul frío',
      },
      {
        nro: 9,
        competencia_id: 2,
        texto_num: 4,
        texto_titulo: 'Aprendamos a montar bicicleta',
      },
      {
        nro: 10,
        competencia_id: 3,
        texto_num: 4,
        texto_titulo: 'Aprendamos a montar bicicleta',
      },
    ],
  },
  SEXTO: {
    matematica: [
      { nro: 1, competencia_id: 7 },
      { nro: 2, competencia_id: 7 },
      { nro: 3, competencia_id: 7 },
      { nro: 4, competencia_id: 8 },
      { nro: 5, competencia_id: 8 },
      { nro: 6, competencia_id: 8 },
      { nro: 7, competencia_id: 9 },
      { nro: 8, competencia_id: 9 },
      { nro: 9, competencia_id: 10 },
      { nro: 10, competencia_id: 10 },
    ],
    lectura: [
      {
        nro: 1,
        competencia_id: 2,
        texto_num: 1,
        texto_titulo: 'Torta de chocolate clásico',
      },
      {
        nro: 2,
        competencia_id: 1,
        texto_num: 1,
        texto_titulo: 'Torta de chocolate clásico',
      },
      {
        nro: 3,
        competencia_id: 1,
        texto_num: 2,
        texto_titulo: 'Sin criaderos no hay dengue',
      },
      {
        nro: 4,
        competencia_id: 2,
        texto_num: 2,
        texto_titulo: 'Sin criaderos no hay dengue',
      },
      {
        nro: 5,
        competencia_id: 1,
        texto_num: 2,
        texto_titulo: 'Sin criaderos no hay dengue',
      },
      {
        nro: 6,
        competencia_id: 1,
        texto_num: 3,
        texto_titulo: '¿Por qué las aves migratorias vuelan tan lejos?',
      },
      {
        nro: 7,
        competencia_id: 1,
        texto_num: 3,
        texto_titulo: '¿Por qué las aves migratorias vuelan tan lejos?',
      },
      {
        nro: 8,
        competencia_id: 2,
        texto_num: 3,
        texto_titulo: '¿Por qué las aves migratorias vuelan tan lejos?',
      },
      {
        nro: 9,
        competencia_id: 2,
        texto_num: 4,
        texto_titulo: 'El Papa LEON XIV se despide del Perú.',
      },
      {
        nro: 10,
        competencia_id: 2,
        texto_num: 4,
        texto_titulo: 'El Papa LEON XIV se despide del Perú.',
      },
    ],
  },
};

export function obtenerEspecificacionPrimaria(
  grado: string,
  area: 'matematica' | 'lectura' | 'escritura'
): ItemPrimariaOficial[] {
  if (area !== 'matematica' && area !== 'lectura') return [];
  const g = (grado || '').toUpperCase();
  if (g === 'SEGUNDO' || g === 'CUARTO' || g === 'SEXTO') {
    return EBR_PRIMARIA_ESPECIFICACIONES[g][area];
  }
  return [];
}

export function obtenerTextosPrimaria(grado: string): TextoPrimariaOficial[] {
  const g = (grado || '').toUpperCase();
  if (g === 'SEGUNDO' || g === 'CUARTO' || g === 'SEXTO') {
    return EBR_PRIMARIA_TEXTOS_LECTURA[g].map((t) => ({ ...t }));
  }
  return EBR_PRIMARIA_TEXTOS_LECTURA.CUARTO.map((t) => ({ ...t }));
}

