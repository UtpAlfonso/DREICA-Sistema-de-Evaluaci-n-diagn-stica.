import { Capacidad } from '../types/ecre';
import secundariaCurriculoData from './secundaria_curriculo.json';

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

export const COMPETENCIAS_COMUNICACION_EBA: CompetenciaCnebInfo[] = [
  {
    id: 11,
    area: 'lectura',
    orden: 1,
    nombre: 'Lee diversos tipos de textos escritos en su lengua materna',
    descripcion:
      'Evalúa la comprensión lectora de diversos tipos de textos (preguntas 1 a 9 en EBA Ciclo Avanzado).',
  },
  {
    id: 12,
    area: 'lectura',
    orden: 2,
    nombre: 'Escribe diversos tipos de textos en su lengua materna',
    descripcion:
      'Evalúa la producción escrita: carta formal (pregunta 10 en EBA Ciclo Avanzado). La competencia "Se comunica oralmente en su lengua materna" no se evalúa en este instrumento.',
  },
];

export interface ItemPrimariaOficial {
  nro: number; // 1..10
  competencia_id: number; // 7..10 (Matemática), 1..3 (Lectura EBR), 11..12 (Comunicación EBA)
  texto_num?: number;
  texto_titulo?: string;
  situacion_titulo?: string;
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

export type GradoEba = 'PRIMERO' | 'SEGUNDO' | 'TERCERO' | 'CUARTO';

export const EBA_TEXTOS_COMUNICACION: Record<GradoEba, TextoPrimariaOficial[]> = {
  PRIMERO: [
    { texto_num: 1, titulo: 'El esfuerzo que abre caminos', num_preguntas: 3 },
    { texto_num: 2, titulo: 'Las Líneas de Nasca, un legado en el desierto', num_preguntas: 2 },
    { texto_num: 3, titulo: 'Mi Perú', num_preguntas: 4 },
    { texto_num: 4, titulo: 'Producción escrita: carta formal al alcalde', num_preguntas: 1 },
  ],
  SEGUNDO: [
    { texto_num: 1, titulo: 'Inclusión financiera', num_preguntas: 4 },
    { texto_num: 2, titulo: 'Comprensión lectora (Ítems 5–9)', num_preguntas: 5 },
    { texto_num: 3, titulo: 'Producción escrita: carta formal', num_preguntas: 1 },
  ],
  TERCERO: [
    { texto_num: 1, titulo: 'Feria local e identidad', num_preguntas: 3 },
    { texto_num: 2, titulo: 'Cambio climático y agua en Ica', num_preguntas: 4 },
    { texto_num: 3, titulo: 'El Perú y su diversidad', num_preguntas: 2 },
    { texto_num: 4, titulo: 'Producción escrita: carta formal al alcalde', num_preguntas: 1 },
  ],
  CUARTO: [
    { texto_num: 1, titulo: 'Fenómeno El Niño y prevención', num_preguntas: 3 },
    { texto_num: 2, titulo: 'Comprensión lectora (Ítems 4–9)', num_preguntas: 6 },
    { texto_num: 3, titulo: 'Producción escrita: carta formal al alcalde', num_preguntas: 1 },
  ],
};

// IDs de competencias CNEB EBA Ciclo Avanzado (10 ítems fijos):
// Matemática: 7=Cantidad, 8=Regularidad/equivalencia/cambio, 9=Forma/movimiento/localización, 10=Gestión de datos/incertidumbre
// Comunicación (área 'lectura'): 11=Lee diversos tipos de textos escritos en su lengua materna (P1-P9),
//                                12=Escribe diversos tipos de textos en su lengua materna (P10)
export const EBA_ESPECIFICACIONES: Record<
  GradoEba,
  {
    matematica: ItemPrimariaOficial[];
    lectura: ItemPrimariaOficial[];
  }
> = {
  PRIMERO: {
    matematica: [
      { nro: 1, competencia_id: 7, situacion_titulo: 'Venta de arroz' },
      { nro: 2, competencia_id: 7, situacion_titulo: 'Compra con descuento' },
      { nro: 3, competencia_id: 7, situacion_titulo: 'Envasado de quinua' },
      { nro: 4, competencia_id: 8, situacion_titulo: 'Plan de ahorro' },
      { nro: 5, competencia_id: 8, situacion_titulo: 'Servicio técnico' },
      { nro: 6, competencia_id: 7, situacion_titulo: 'Compra de uvas' },
      { nro: 7, competencia_id: 9, situacion_titulo: 'Mejora del patio' },
      { nro: 8, competencia_id: 9, situacion_titulo: 'Diseñando letras' },
      { nro: 9, competencia_id: 10, situacion_titulo: 'Ventas de un comedor' },
      { nro: 10, competencia_id: 10, situacion_titulo: 'Sorteo en el CEBA' },
    ],
    lectura: [
      { nro: 1, competencia_id: 11, texto_num: 1, texto_titulo: 'El esfuerzo que abre caminos' },
      { nro: 2, competencia_id: 11, texto_num: 1, texto_titulo: 'El esfuerzo que abre caminos' },
      { nro: 3, competencia_id: 11, texto_num: 1, texto_titulo: 'El esfuerzo que abre caminos' },
      { nro: 4, competencia_id: 11, texto_num: 2, texto_titulo: 'Las Líneas de Nasca, un legado en el desierto' },
      { nro: 5, competencia_id: 11, texto_num: 2, texto_titulo: 'Las Líneas de Nasca, un legado en el desierto' },
      { nro: 6, competencia_id: 11, texto_num: 3, texto_titulo: 'Mi Perú' },
      { nro: 7, competencia_id: 11, texto_num: 3, texto_titulo: 'Mi Perú' },
      { nro: 8, competencia_id: 11, texto_num: 3, texto_titulo: 'Mi Perú' },
      { nro: 9, competencia_id: 11, texto_num: 3, texto_titulo: 'Mi Perú' },
      { nro: 10, competencia_id: 12, texto_num: 4, texto_titulo: 'Producción escrita: carta formal al alcalde' },
    ],
  },
  SEGUNDO: {
    matematica: [
      { nro: 1, competencia_id: 7, situacion_titulo: 'Venta de entradas' },
      { nro: 2, competencia_id: 7, situacion_titulo: 'Vamos de compras' },
      { nro: 3, competencia_id: 7, situacion_titulo: 'Ofertas por temporada' },
      { nro: 4, competencia_id: 7, situacion_titulo: 'Vaciamos el tanque' },
      { nro: 5, competencia_id: 8, situacion_titulo: 'Ahorro para una herramienta' },
      { nro: 6, competencia_id: 8, situacion_titulo: 'Servicio de transporte' },
      { nro: 7, competencia_id: 9, situacion_titulo: 'Calculando áreas' },
      { nro: 8, competencia_id: 9, situacion_titulo: 'Construyendo un emprendimiento' },
      { nro: 9, competencia_id: 10, situacion_titulo: 'Negocio familiar' },
      { nro: 10, competencia_id: 10, situacion_titulo: 'Encuesta deportiva' },
    ],
    lectura: [
      { nro: 1, competencia_id: 11, texto_num: 1, texto_titulo: 'Inclusión financiera', situacion_titulo: 'Inclusión financiera: propósito' },
      { nro: 2, competencia_id: 11, texto_num: 1, texto_titulo: 'Inclusión financiera', situacion_titulo: 'Oportunidades para emprendedores' },
      { nro: 3, competencia_id: 11, texto_num: 1, texto_titulo: 'Inclusión financiera', situacion_titulo: 'Uso financiero sin responsabilidad' },
      { nro: 4, competencia_id: 11, texto_num: 1, texto_titulo: 'Inclusión financiera', situacion_titulo: 'Valoración de la inclusión financiera' },
      { nro: 5, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 5–9)' },
      { nro: 6, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 5–9)' },
      { nro: 7, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 5–9)' },
      { nro: 8, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 5–9)' },
      { nro: 9, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 5–9)' },
      { nro: 10, competencia_id: 12, texto_num: 3, texto_titulo: 'Producción escrita: carta formal' },
    ],
  },
  TERCERO: {
    matematica: [
      { nro: 1, competencia_id: 7, situacion_titulo: 'Compra de una máquina de coser' },
      { nro: 2, competencia_id: 7, situacion_titulo: 'Uso responsable del agua' },
      { nro: 3, competencia_id: 7, situacion_titulo: 'Ahorro para un negocio' },
      { nro: 4, competencia_id: 8, situacion_titulo: 'Venta de entradas para una feria' },
      { nro: 5, competencia_id: 8, situacion_titulo: 'Hermosas joyas' },
      { nro: 6, competencia_id: 8, situacion_titulo: 'Alquiler de un puesto de venta' },
      { nro: 7, competencia_id: 9, situacion_titulo: 'Pintado del local comunal' },
      { nro: 8, competencia_id: 9, situacion_titulo: 'Almacenamiento de agua' },
      { nro: 9, competencia_id: 10, situacion_titulo: 'Análisis de las ventas' },
      { nro: 10, competencia_id: 10, situacion_titulo: 'Sorteo de materiales' },
    ],
    lectura: [
      { nro: 1, competencia_id: 11, texto_num: 1, texto_titulo: 'Feria local e identidad', situacion_titulo: 'Ubicación y fecha de la feria' },
      { nro: 2, competencia_id: 11, texto_num: 1, texto_titulo: 'Feria local e identidad', situacion_titulo: 'Participación familiar en la feria' },
      { nro: 3, competencia_id: 11, texto_num: 1, texto_titulo: 'Feria local e identidad', situacion_titulo: 'Talento local e identidad' },
      { nro: 4, competencia_id: 11, texto_num: 2, texto_titulo: 'Cambio climático y agua en Ica', situacion_titulo: 'Actividades que aceleran el calentamiento global' },
      { nro: 5, competencia_id: 11, texto_num: 2, texto_titulo: 'Cambio climático y agua en Ica', situacion_titulo: 'Gestión responsable del agua en Ica' },
      { nro: 6, competencia_id: 11, texto_num: 2, texto_titulo: 'Cambio climático y agua en Ica', situacion_titulo: 'Cambio climático como desafío económico, social y humano' },
      { nro: 7, competencia_id: 11, texto_num: 2, texto_titulo: 'Cambio climático y agua en Ica', situacion_titulo: 'Responsabilidad frente al cambio climático' },
      { nro: 8, competencia_id: 11, texto_num: 3, texto_titulo: 'El Perú y su diversidad', situacion_titulo: 'El Perú como un sueño por construir' },
      { nro: 9, competencia_id: 11, texto_num: 3, texto_titulo: 'El Perú y su diversidad', situacion_titulo: 'Diversidad geográfica y perseverancia' },
      { nro: 10, competencia_id: 12, texto_num: 4, texto_titulo: 'Producción escrita: carta formal al alcalde' },
    ],
  },
  CUARTO: {
    matematica: [
      { nro: 1, competencia_id: 7, situacion_titulo: 'Una compra para emprender' },
      { nro: 2, competencia_id: 7, situacion_titulo: 'Organización de pedidos' },
      { nro: 3, competencia_id: 7, situacion_titulo: 'Comparación de préstamos' },
      { nro: 4, competencia_id: 8, situacion_titulo: 'Compras en el mercado' },
      { nro: 5, competencia_id: 8, situacion_titulo: 'Alquiler del tractor' },
      { nro: 6, competencia_id: 9, situacion_titulo: 'Movimiento de la pelota' },
      { nro: 7, competencia_id: 9, situacion_titulo: 'Almacenamiento de agua' },
      { nro: 8, competencia_id: 9, situacion_titulo: 'Radios planetarios' },
      { nro: 9, competencia_id: 10, situacion_titulo: 'Ingresos de comerciantes' },
      { nro: 10, competencia_id: 10, situacion_titulo: 'Sorteo de premios' },
    ],
    lectura: [
      { nro: 1, competencia_id: 11, texto_num: 1, texto_titulo: 'Fenómeno El Niño y prevención', situacion_titulo: 'Definición del Fenómeno El Niño' },
      { nro: 2, competencia_id: 11, texto_num: 1, texto_titulo: 'Fenómeno El Niño y prevención', situacion_titulo: 'Riesgos para la salud' },
      { nro: 3, competencia_id: 11, texto_num: 1, texto_titulo: 'Fenómeno El Niño y prevención', situacion_titulo: 'Importancia de las fuentes oficiales' },
      { nro: 4, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 4–9)' },
      { nro: 5, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 4–9)' },
      { nro: 6, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 4–9)' },
      { nro: 7, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 4–9)' },
      { nro: 8, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 4–9)' },
      { nro: 9, competencia_id: 11, texto_num: 2, texto_titulo: 'Comprensión lectora (Ítems 4–9)' },
      { nro: 10, competencia_id: 12, texto_num: 3, texto_titulo: 'Producción escrita: carta formal al alcalde' },
    ],
  },
};

export function obtenerEspecificacionEba(
  grado: string,
  area: 'matematica' | 'lectura' | 'escritura'
): ItemPrimariaOficial[] {
  if (area !== 'matematica' && area !== 'lectura') return [];
  const g = (grado || '').toUpperCase();
  if (g === 'PRIMERO' || g === 'SEGUNDO' || g === 'TERCERO' || g === 'CUARTO') {
    return EBA_ESPECIFICACIONES[g][area];
  }
  return EBA_ESPECIFICACIONES.PRIMERO[area];
}

export function obtenerTextosEba(grado: string): TextoPrimariaOficial[] {
  const g = (grado || '').toUpperCase();
  if (g === 'PRIMERO' || g === 'SEGUNDO' || g === 'TERCERO' || g === 'CUARTO') {
    return EBA_TEXTOS_COMUNICACION[g].map((t) => ({ ...t }));
  }
  return EBA_TEXTOS_COMUNICACION.PRIMERO.map((t) => ({ ...t }));
}

export interface ItemSecundariaLecturaOficial {
  codigo: string;
  texto_num: number;
  pregunta_num: number;
  texto_titulo: string;
  competencia_id: number; // 1..3
  competencia_cneb: string;
  capacidad_nombre: string;
  enunciado: string;
}

export interface ItemSecundariaMatematicaOficial {
  codigo: string;
  nro: number;
  situacion_titulo: string;
  nocion_matematica: string;
  competencia_id: number; // 7..10
  competencia_nombre: string;
  capacidad_nombre: string;
  desempeno: string;
  clave: string;
}

type GradoSecundariaKey = 'PRIMERO' | 'SEGUNDO' | 'TERCERO' | 'CUARTO' | 'QUINTO';

function normalizarGradoSecundaria(grado: string): GradoSecundariaKey {
  const g = (grado || '').trim().toUpperCase();
  if (
    g === 'PRIMERO' ||
    g === 'SEGUNDO' ||
    g === 'TERCERO' ||
    g === 'CUARTO' ||
    g === 'QUINTO'
  ) {
    return g;
  }
  return 'PRIMERO';
}

export function obtenerTextosSecundaria(grado: string): TextoPrimariaOficial[] {
  const g = normalizarGradoSecundaria(grado);
  const lectura = (
    secundariaCurriculoData as {
      lectura: Record<GradoSecundariaKey, { textos: TextoPrimariaOficial[]; preguntas: ItemSecundariaLecturaOficial[] }>;
    }
  ).lectura;
  return (lectura[g]?.textos || lectura.PRIMERO.textos).map((t) => ({ ...t }));
}

export function obtenerEspecificacionSecundariaLectura(
  grado: string
): ItemSecundariaLecturaOficial[] {
  const g = normalizarGradoSecundaria(grado);
  const lectura = (
    secundariaCurriculoData as {
      lectura: Record<GradoSecundariaKey, { textos: TextoPrimariaOficial[]; preguntas: ItemSecundariaLecturaOficial[] }>;
    }
  ).lectura;
  return lectura[g]?.preguntas || lectura.PRIMERO.preguntas;
}

export function obtenerEspecificacionSecundariaMatematica(
  grado: string
): ItemSecundariaMatematicaOficial[] {
  const g = normalizarGradoSecundaria(grado);
  const matematica = (
    secundariaCurriculoData as {
      matematica: Record<GradoSecundariaKey, ItemSecundariaMatematicaOficial[]>;
    }
  ).matematica;
  return matematica[g] || matematica.PRIMERO;
}
