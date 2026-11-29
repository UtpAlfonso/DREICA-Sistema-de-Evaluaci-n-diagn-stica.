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
