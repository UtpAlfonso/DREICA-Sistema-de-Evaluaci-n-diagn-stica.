import {
  CAPACIDADES_MATEMATICA_SECUNDARIA,
  COMPETENCIAS_COMUNICACION_EBA,
  COMPETENCIAS_MATEMATICA_SECUNDARIA,
  obtenerEspecificacionEba,
  obtenerEspecificacionPrimaria,
  obtenerEspecificacionSecundariaLectura,
  obtenerEspecificacionSecundariaMatematica,
  obtenerTextosEba,
  obtenerTextosPrimaria,
  obtenerTextosSecundaria,
} from '../data/cnebCurriculo';
import {
  AREAS_POR_MODALIDAD,
  AreaEvaluacion,
  Capacidad,
  Competencia,
  ConfigNivel,
  ConsolidadoItem,
  ConteoNiveles,
  EstructuraTexto,
  Estudiante,
  Evaluacion,
  GRADOS_POR_MODALIDAD,
  GradoEscolar,
  ModalidadEducativa,
  NivelLogroNombre,
  PlantillaPregunta,
  PreguntaDefinicion,
  ResumenCapacidad,
  ResumenCompetencia,
  ResumenEstudiante,
  ResumenEvaluacion,
  ResumenPregunta,
  ResumenTexto,
  ValorRespuesta,
} from '../types/ecre';

/**
 * Obtiene la cantidad de preguntas por defecto según modalidad, área y grado.
 */
export function preguntasPorDefecto(
  area: AreaEvaluacion,
  grado: GradoEscolar,
  modalidad: ModalidadEducativa = 'EBA'
): number {
  if (modalidad === 'EBA' && (area === 'matematica' || area === 'lectura')) {
    return 10;
  }
  if (modalidad === 'EBR_PRIMARIA') {
    if (area === 'matematica' || area === 'lectura') return 10;
  }
  if (area === 'escritura') return 6;
  if (modalidad === 'EBR_SECUNDARIA') {
    if (area === 'lectura') {
      return obtenerEspecificacionSecundariaLectura(grado).length || 18;
    }
    if (area === 'matematica') {
      return obtenerEspecificacionSecundariaMatematica(grado).length || (grado === 'TERCERO' ? 43 : 42);
    }
  }
  if (area === 'lectura') return 18;
  return 20;
}

export function filtrarCompetenciasPorModalidad(
  competencias: Competencia[],
  area: AreaEvaluacion,
  modalidad: ModalidadEducativa = 'EBA'
): Competencia[] {
  if (modalidad === 'EBA') {
    if (area === 'matematica') {
      const mat = competencias.filter(
        (c) => c.area === 'matematica' && c.id >= 7 && c.id <= 10
      );
      const fuente =
        mat.length > 0
          ? mat
          : COMPETENCIAS_MATEMATICA_SECUNDARIA.map((c) => ({
              id: c.id,
              area: c.area,
              orden: c.orden,
              nombre: c.nombre,
              descripcion: c.descripcion,
              modalidad: 'EBA' as const,
            }));
      return [...fuente].sort((a, b) => a.orden - b.orden);
    }
    if (area === 'lectura') {
      const com = competencias.filter((c) => c.id === 11 || c.id === 12);
      const fuente =
        com.length > 0
          ? com
          : COMPETENCIAS_COMUNICACION_EBA.map((c) => ({
              id: c.id,
              area: c.area,
              orden: c.orden,
              nombre: c.nombre,
              descripcion: c.descripcion,
              modalidad: 'EBA' as const,
            }));
      return [...fuente].sort((a, b) => a.orden - b.orden);
    }
    return [];
  }

  // Competencias/capacidades aplican para EBR Secundaria y EBR Primaria
  if (modalidad !== 'EBR_SECUNDARIA' && modalidad !== 'EBR_PRIMARIA') {
    return [];
  }
  if (modalidad === 'EBR_PRIMARIA' && area === 'escritura') {
    return [];
  }

  return competencias
    .filter((c) => c.area === area && c.id >= 1 && c.id <= 10)
    .sort((a, b) => a.orden - b.orden);
}

/**
 * Genera el listado ordenado de columnas de preguntas/criterios según modalidad, área y grado.
 * - En EBA y EBR Primaria: asigna automáticamente sobre 10 ítems fijos.
 * - En EBR Secundaria: Matemática (42/43 ítems) y Lectura (18 ítems en 3 textos) usan tabla oficial fija por grado;
 *   Escritura permite asignar manualmente las 3 capacidades por criterio.
 */
export function generarDefinicionPreguntas(
  evaluacion: Pick<
    Evaluacion,
    | 'modalidad'
    | 'area'
    | 'grado'
    | 'num_preguntas'
    | 'estructura_textos'
    | 'mapa_preguntas'
  >,
  competencias: Competencia[] = [],
  _plantilla: PlantillaPregunta[] = [],
  _capacidades: Capacidad[] = CAPACIDADES_MATEMATICA_SECUNDARIA
): PreguntaDefinicion[] {
  const modalidad: ModalidadEducativa = evaluacion.modalidad || 'EBA';
  const compArea = filtrarCompetenciasPorModalidad(
    competencias,
    evaluacion.area,
    modalidad
  );
  const specPrimaria =
    modalidad === 'EBR_PRIMARIA'
      ? obtenerEspecificacionPrimaria(evaluacion.grado, evaluacion.area)
      : [];
  const specEba =
    modalidad === 'EBA'
      ? obtenerEspecificacionEba(evaluacion.grado, evaluacion.area)
      : [];
  const specSecLectura =
    modalidad === 'EBR_SECUNDARIA' && evaluacion.area === 'lectura'
      ? obtenerEspecificacionSecundariaLectura(evaluacion.grado)
      : [];
  const specSecMat =
    modalidad === 'EBR_SECUNDARIA' && evaluacion.area === 'matematica'
      ? obtenerEspecificacionSecundariaMatematica(evaluacion.grado)
      : [];

  const resolverMeta = (
    codigo: string,
    indiceGlobal1Based: number
  ): {
    compId?: number;
    compNombre?: string;
    situacionTitulo?: string;
    nocionMatematica?: string;
    capacidadNombre?: string;
    desempenoTexto?: string;
    claveRespuesta?: string;
    enunciado?: string;
  } => {
    if (modalidad === 'EBA') {
      const itemOficial = specEba[indiceGlobal1Based - 1];
      if (!itemOficial) return {};
      const comp = compArea.find((c) => c.id === itemOficial.competencia_id);
      return {
        compId: comp?.id ?? itemOficial.competencia_id,
        compNombre: comp?.nombre,
        situacionTitulo: itemOficial.situacion_titulo,
      };
    }
    if (modalidad === 'EBR_PRIMARIA') {
      const itemOficial = specPrimaria[indiceGlobal1Based - 1];
      if (!itemOficial) return {};
      const comp = compArea.find((c) => c.id === itemOficial.competencia_id);
      return {
        compId: comp?.id ?? itemOficial.competencia_id,
        compNombre: comp?.nombre,
        situacionTitulo: itemOficial.situacion_titulo,
      };
    }
    if (modalidad !== 'EBR_SECUNDARIA') {
      return {};
    }
    if (evaluacion.area === 'lectura') {
      const itemSec = specSecLectura[indiceGlobal1Based - 1];
      if (!itemSec) return {};
      const comp = compArea.find((c) => c.id === itemSec.competencia_id);
      return {
        compId: comp?.id ?? itemSec.competencia_id,
        compNombre: comp?.nombre ?? itemSec.capacidad_nombre,
        capacidadNombre: itemSec.capacidad_nombre,
        enunciado: itemSec.enunciado,
      };
    }
    if (evaluacion.area === 'matematica') {
      const itemSec = specSecMat[indiceGlobal1Based - 1];
      if (!itemSec) return {};
      const comp = compArea.find((c) => c.id === itemSec.competencia_id);
      return {
        compId: comp?.id ?? itemSec.competencia_id,
        compNombre: comp?.nombre ?? itemSec.competencia_nombre,
        situacionTitulo: itemSec.situacion_titulo,
        nocionMatematica: itemSec.nocion_matematica,
        capacidadNombre: itemSec.capacidad_nombre,
        desempenoTexto: itemSec.desempeno,
        claveRespuesta: itemSec.clave,
      };
    }
    const asignada = evaluacion.mapa_preguntas?.[codigo];
    if (!asignada) {
      return {};
    }
    const comp = compArea.find((c) => c.id === asignada.competencia_id);
    return {
      compId: comp?.id,
      compNombre: comp?.nombre,
    };
  };

  if (evaluacion.area === 'escritura') {
    const total = Math.max(1, evaluacion.num_preguntas || 6);
    const lista: PreguntaDefinicion[] = [];
    for (let i = 1; i <= total; i += 1) {
      const codigo = `CRITERIO ${String(i).padStart(2, '0')}`;
      const meta = resolverMeta(codigo, i);
      lista.push({
        codigo,
        etiqueta: `C${String(i).padStart(2, '0')}`,
        competencia_id: meta.compId,
        competencia_nombre: meta.compNombre,
      });
    }
    return lista;
  }

  if (evaluacion.area === 'lectura') {
    const textos =
      modalidad === 'EBA'
        ? obtenerTextosEba(evaluacion.grado)
        : modalidad === 'EBR_SECUNDARIA'
        ? obtenerTextosSecundaria(evaluacion.grado)
        : evaluacion.estructura_textos && evaluacion.estructura_textos.length > 0
        ? evaluacion.estructura_textos
        : modalidad === 'EBR_PRIMARIA'
        ? obtenerTextosPrimaria(evaluacion.grado)
        : [];
    if (textos.length > 0) {
      const lista: PreguntaDefinicion[] = [];
      let globalIdx = 0;
      for (const texto of textos) {
        for (let p = 1; p <= texto.num_preguntas; p += 1) {
          globalIdx += 1;
          const codigo = `T${texto.texto_num}-P${p}`;
          const meta = resolverMeta(codigo, globalIdx);
          const tituloBase =
            texto.titulo || `TEXTO ${String(texto.texto_num).padStart(2, '0')}`;
          lista.push({
            codigo,
            etiqueta: codigo,
            texto_num: texto.texto_num,
            texto_titulo: meta.situacionTitulo
              ? `${tituloBase} — ${meta.situacionTitulo}`
              : tituloBase,
            competencia_id: meta.compId,
            competencia_nombre: meta.compNombre,
            capacidad_nombre: meta.capacidadNombre,
            enunciado: meta.enunciado,
          });
        }
      }
      return lista;
    }
  }

  const total =
    modalidad === 'EBA'
      ? 10
      : modalidad === 'EBR_SECUNDARIA' && evaluacion.area === 'matematica'
      ? preguntasPorDefecto('matematica', evaluacion.grado, 'EBR_SECUNDARIA')
      : Math.max(
          1,
          evaluacion.num_preguntas ||
            preguntasPorDefecto(evaluacion.area, evaluacion.grado, modalidad)
        );
  const lista: PreguntaDefinicion[] = [];
  for (let i = 1; i <= total; i += 1) {
    const codigo = `P${i}`;
    const meta = resolverMeta(codigo, i);
    lista.push({
      codigo,
      etiqueta: codigo,
      texto_titulo: meta.situacionTitulo,
      competencia_id: meta.compId,
      competencia_nombre: meta.compNombre,
      capacidad_nombre: meta.capacidadNombre,
      situacion_titulo: meta.situacionTitulo,
      nocion_matematica: meta.nocionMatematica,
      desempeno_texto: meta.desempenoTexto,
      clave_respuesta: meta.claveRespuesta,
    });
  }
  return lista;
}

/**
 * Conserva únicamente las asignaciones válidas ya guardadas manualmente por el docente en EBR Secundaria (Escritura).
 */
export function construirMapaPreguntasDefecto(
  evaluacion: Pick<
    Evaluacion,
    | 'modalidad'
    | 'area'
    | 'grado'
    | 'num_preguntas'
    | 'estructura_textos'
    | 'mapa_preguntas'
  >,
  competencias: Competencia[] = [],
  _capacidades: Capacidad[] = CAPACIDADES_MATEMATICA_SECUNDARIA
): Record<string, { competencia_id: number; capacidad_id: number | null }> {
  if ((evaluacion.modalidad || 'EBA') !== 'EBR_SECUNDARIA') {
    return {};
  }
  const defs = generarDefinicionPreguntas(evaluacion, competencias, []);
  const mapa: Record<string, { competencia_id: number; capacidad_id: number | null }> = {};
  for (const d of defs) {
    if (d.competencia_id) {
      mapa[d.codigo] = {
        competencia_id: d.competencia_id,
        capacidad_id: null,
      };
    }
  }
  return mapa;
}

export function generarEstructuraTextosDefault(
  numTextos: number,
  existentes?: EstructuraTexto[] | null,
  modalidad: ModalidadEducativa = 'EBA',
  grado: GradoEscolar = 'PRIMERO'
): EstructuraTexto[] {
  if (modalidad === 'EBA') {
    return obtenerTextosEba(grado);
  }
  if (modalidad === 'EBR_SECUNDARIA') {
    return obtenerTextosSecundaria(grado);
  }
  if (modalidad === 'EBR_PRIMARIA') {
    const oficiales = obtenerTextosPrimaria(grado);
    if (!existentes || existentes.length === 0) {
      return oficiales;
    }
    return oficiales.map((of) => {
      const prev = existentes.find((t) => t.texto_num === of.texto_num);
      return prev
        ? {
            texto_num: of.texto_num,
            titulo: prev.titulo || of.titulo,
            num_preguntas: prev.num_preguntas || of.num_preguntas,
          }
        : of;
    });
  }
  const resultado: EstructuraTexto[] = [];
  for (let i = 1; i <= numTextos; i += 1) {
    const prev = existentes?.find((t) => t.texto_num === i);
    resultado.push({
      texto_num: i,
      titulo: prev?.titulo || `TEXTO ${String(i).padStart(2, '0')}`,
      num_preguntas: prev?.num_preguntas || (i === 2 ? 6 : 5),
    });
  }
  return resultado;
}

const RANGOS_FIJOS_SECUNDARIA: Record<
  number,
  { prevMax: number; iniMin: number; procMin: number; satMin: number }
> = {
  18: { prevMax: 5, iniMin: 6, procMin: 11, satMin: 17 },
  42: { prevMax: 12, iniMin: 13, procMin: 26, satMin: 38 },
  43: { prevMax: 12, iniMin: 13, procMin: 26, satMin: 39 },
};

export function calcularNivelLogro(
  adecuadas: number,
  totalPreguntas: number,
  area: AreaEvaluacion,
  configNiveles: ConfigNivel[],
  modalidad?: ModalidadEducativa | null
): NivelLogroNombre {
  if (totalPreguntas <= 0) return 'PREVIO AL INICIO';

  if (modalidad === 'EBR_SECUNDARIA' && RANGOS_FIJOS_SECUNDARIA[totalPreguntas]) {
    const r = RANGOS_FIJOS_SECUNDARIA[totalPreguntas];
    if (adecuadas >= r.satMin) return 'SATISFACTORIO';
    if (adecuadas >= r.procMin) return 'PROCESO';
    if (adecuadas >= r.iniMin) return 'INICIO';
    return 'PREVIO AL INICIO';
  }

  // Escala oficial por cantidad de respuestas correctas (base 10 ítems):
  // 0-2 -> PREVIO AL INICIO (en Secundaria: Antes del proceso)
  // 3-5 -> INICIO
  // 6-8 -> PROCESO
  // 9-10 -> SATISFACTORIO
  const equiv10 =
    totalPreguntas === 10
      ? adecuadas
      : Math.floor((adecuadas * 10) / totalPreguntas);

  if (modalidad === 'EBA' || modalidad === 'EBR_SECUNDARIA') {
    if (equiv10 >= 9) return 'SATISFACTORIO';
    if (equiv10 >= 6) return 'PROCESO';
    if (equiv10 >= 3) return 'INICIO';
    return 'PREVIO AL INICIO';
  }

  const rangos = configNiveles
    .filter((c) => c.area === area)
    .sort((a, b) => a.porcentaje_min - b.porcentaje_min);

  const usaEscalaItems =
    rangos.length > 0 && rangos.every((r) => r.porcentaje_max <= 10);

  if (usaEscalaItems) {
    for (const r of rangos) {
      if (equiv10 >= r.porcentaje_min && equiv10 <= r.porcentaje_max) {
        return r.nivel;
      }
    }
  }

  if (equiv10 >= 9) return 'SATISFACTORIO';
  if (equiv10 >= 6) return 'PROCESO';
  if (equiv10 >= 3) return 'INICIO';
  return 'PREVIO AL INICIO';
}

export function rotarValorRespuesta(
  actual: ValorRespuesta | undefined,
  _area?: AreaEvaluacion,
  _usaParcial?: boolean
): ValorRespuesta {
  const secuencia: ValorRespuesta[] = ['A', 'I', 'O', 'P'];
  if (!actual) return secuencia[0];
  const idx = secuencia.indexOf(actual);
  if (idx === -1) return secuencia[0];
  return secuencia[(idx + 1) % secuencia.length];
}

export function permiteParcialArea(
  _evaluacion?: Pick<Evaluacion, 'area' | 'usa_parcial'>
): boolean {
  return true;
}

export function permiteOmitidaArea(
  _evaluacion?: Pick<Evaluacion, 'area'>
): boolean {
  return true;
}

export function calcularResumenEvaluacion(
  evaluacion: Evaluacion,
  estudiantes: Estudiante[],
  configNiveles: ConfigNivel[],
  competencias: Competencia[] = [],
  plantilla: PlantillaPregunta[] = [],
  capacidades: Capacidad[] = CAPACIDADES_MATEMATICA_SECUNDARIA
): ResumenEvaluacion {
  const modalidad: ModalidadEducativa = evaluacion.modalidad || 'EBA';
  const preguntas = generarDefinicionPreguntas(
    evaluacion,
    competencias,
    plantilla,
    capacidades
  );
  const totalPreguntas = preguntas.length;

  const niveles: ConteoNiveles = {
    'PREVIO AL INICIO': 0,
    INICIO: 0,
    PROCESO: 0,
    SATISFACTORIO: 0,
  };

  let sumaAdecuadas = 0;
  let globalA = 0;
  let globalP = 0;
  let globalI = 0;
  let globalO = 0;

  const porEstudiante: ResumenEstudiante[] = estudiantes.map((est, index) => {
    let adecuadas = 0;
    let parciales = 0;
    let inadecuadas = 0;
    let omitidas = 0;

    for (const preg of preguntas) {
      const val = est.respuestas[preg.codigo] || 'O';

      if (val === 'A') adecuadas += 1;
      // En estadísticas y reportes, Parcial ('P' / ·) se computa como Inadecuada ('I' / X)
      else if (val === 'I' || val === 'P') inadecuadas += 1;
      else omitidas += 1;
    }

    globalA += adecuadas;
    globalP += parciales;
    globalI += inadecuadas;
    globalO += omitidas;
    sumaAdecuadas += adecuadas;

    const pct = totalPreguntas > 0 ? (adecuadas / totalPreguntas) * 100 : 0;
    const nivel = calcularNivelLogro(
      adecuadas,
      totalPreguntas,
      evaluacion.area,
      configNiveles,
      modalidad
    );
    niveles[nivel] += 1;

    return {
      estudiante_id: est.id,
      orden: est.orden || index + 1,
      apellidos_nombres: est.apellidos_nombres,
      adecuadas,
      parciales,
      inadecuadas,
      omitidas,
      porcentaje_adecuadas: Number(pct.toFixed(1)),
      nivel_logro: nivel,
    };
  });

  const nEst = estudiantes.length;

  const porPregunta: ResumenPregunta[] = preguntas.map((preg) => {
    let adecuadas = 0;
    let parciales = 0;
    let inadecuadas = 0;
    let omitidas = 0;

    for (const est of estudiantes) {
      const val = est.respuestas[preg.codigo] || 'O';

      if (val === 'A') adecuadas += 1;
      // En estadísticas y reportes, Parcial ('P' / ·) se computa como Inadecuada ('I' / X)
      else if (val === 'I' || val === 'P') inadecuadas += 1;
      else omitidas += 1;
    }

    const pct = nEst > 0 ? (adecuadas / nEst) * 100 : 0;

    return {
      codigo: preg.codigo,
      etiqueta: preg.etiqueta,
      texto_num: preg.texto_num,
      competencia_id: preg.competencia_id,
      competencia_nombre: preg.competencia_nombre,
      capacidad_id: preg.capacidad_id,
      capacidad_nombre: preg.capacidad_nombre,
      adecuadas,
      parciales,
      inadecuadas,
      omitidas,
      total_respuestas: nEst,
      porcentaje_logro: Number(pct.toFixed(1)),
    };
  });

  const porTexto: ResumenTexto[] =
    evaluacion.area === 'lectura' && evaluacion.estructura_textos?.length
      ? evaluacion.estructura_textos.map((texto) => {
          const pregsTexto = porPregunta.filter(
            (p) => p.texto_num === texto.texto_num
          );
          const ad = pregsTexto.reduce((s, p) => s + p.adecuadas, 0);
          const pa = pregsTexto.reduce((s, p) => s + p.parciales, 0);
          const ina = pregsTexto.reduce((s, p) => s + p.inadecuadas, 0);
          const om = pregsTexto.reduce((s, p) => s + p.omitidas, 0);
          const denom = texto.num_preguntas * nEst;
          const pct = denom > 0 ? (ad / denom) * 100 : 0;
          return {
            texto_num: texto.texto_num,
            titulo:
              texto.titulo ||
              `TEXTO ${String(texto.texto_num).padStart(2, '0')}`,
            num_preguntas: texto.num_preguntas,
            adecuadas: ad,
            parciales: pa,
            inadecuadas: ina,
            omitidas: om,
            porcentaje_logro: Number(pct.toFixed(1)),
          };
        })
      : [];

  const compArea = filtrarCompetenciasPorModalidad(
    competencias,
    evaluacion.area,
    modalidad
  );

  const porCompetencia: ResumenCompetencia[] = compArea.map((comp) => {
    const items = porPregunta.filter((p) => p.competencia_id === comp.id);
    const ad = items.reduce((s, p) => s + p.adecuadas, 0);
    const pa = items.reduce((s, p) => s + p.parciales, 0);
    const ina = items.reduce((s, p) => s + p.inadecuadas, 0);
    const om = items.reduce((s, p) => s + p.omitidas, 0);
    const total = ad + pa + ina + om;
    return {
      competencia_id: comp.id,
      orden: comp.orden,
      nombre: comp.nombre,
      adecuadas: ad,
      parciales: pa,
      inadecuadas: ina,
      omitidas: om,
      total,
      adecuadas_pct: total > 0 ? Number(((ad / total) * 100).toFixed(1)) : 0,
      parciales_pct: total > 0 ? Number(((pa / total) * 100).toFixed(1)) : 0,
      inadecuadas_pct: total > 0 ? Number(((ina / total) * 100).toFixed(1)) : 0,
      omitidas_pct: total > 0 ? Number(((om / total) * 100).toFixed(1)) : 0,
    };
  });

  const porCapacidad: ResumenCapacidad[] = [];

  const totalCeldas = nEst * totalPreguntas;
  const promedioAdecuadas = nEst > 0 ? sumaAdecuadas / nEst : 0;
  const promedioAdecuadasPct =
    totalPreguntas > 0 ? (promedioAdecuadas / totalPreguntas) * 100 : 0;
  const participacionPct =
    evaluacion.matriculados > 0
      ? Math.min(100, (evaluacion.evaluados / evaluacion.matriculados) * 100)
      : 0;

  const ordenadasAsc = [...porPregunta].sort(
    (a, b) => a.porcentaje_logro - b.porcentaje_logro
  );
  const preguntasMasDificiles = ordenadasAsc.slice(0, 3);
  const preguntasMasFaciles = [...ordenadasAsc].reverse().slice(0, 3);

  return {
    evaluacion_id: evaluacion.id,
    total_estudiantes_registrados: nEst,
    total_preguntas: totalPreguntas,
    participacion_pct: Number(participacionPct.toFixed(1)),
    promedio_adecuadas: Number(promedioAdecuadas.toFixed(1)),
    promedio_adecuadas_pct: Number(promedioAdecuadasPct.toFixed(1)),
    totales_globales: {
      adecuadas: globalA,
      parciales: globalP,
      inadecuadas: globalI,
      omitidas: globalO,
      total_celdas: totalCeldas,
      adecuadas_pct:
        totalCeldas > 0 ? Number(((globalA / totalCeldas) * 100).toFixed(1)) : 0,
      parciales_pct:
        totalCeldas > 0 ? Number(((globalP / totalCeldas) * 100).toFixed(1)) : 0,
      inadecuadas_pct:
        totalCeldas > 0 ? Number(((globalI / totalCeldas) * 100).toFixed(1)) : 0,
      omitidas_pct:
        totalCeldas > 0 ? Number(((globalO / totalCeldas) * 100).toFixed(1)) : 0,
    },
    niveles,
    por_estudiante: porEstudiante,
    por_pregunta: porPregunta,
    por_texto: porTexto,
    por_competencia: porCompetencia,
    por_capacidad: porCapacidad,
    preguntas_mas_dificiles: preguntasMasDificiles,
    preguntas_mas_faciles: preguntasMasFaciles,
  };
}

export interface AgregadoGradoArea {
  area: AreaEvaluacion;
  grado: GradoEscolar;
  fichas_count: number;
  matriculados: number;
  evaluados: number;
  preguntas_max: number;
  adecuadas: number;
  parciales: number;
  inadecuadas: number;
  omitidas: number;
  total_celdas: number;
  adecuadas_pct: number;
  parciales_pct: number;
  inadecuadas_pct: number;
  omitidas_pct: number;
  niveles: ConteoNiveles;
  niveles_pct: ConteoNiveles;
  por_pregunta: ResumenPregunta[];
  por_competencia: ResumenCompetencia[];
  por_capacidad: ResumenCapacidad[];
}

export function consolidarBloques(
  items: ConsolidadoItem[],
  competencias: Competencia[],
  modalidad: ModalidadEducativa = 'EBA',
  capacidades: Capacidad[] = CAPACIDADES_MATEMATICA_SECUNDARIA
): Record<AreaEvaluacion, Record<GradoEscolar, AgregadoGradoArea>> {
  const resultado = {} as Record<
    AreaEvaluacion,
    Record<GradoEscolar, AgregadoGradoArea>
  >;

  const areas = AREAS_POR_MODALIDAD[modalidad];
  const grados = GRADOS_POR_MODALIDAD[modalidad];

  for (const area of areas) {
    resultado[area] = {} as Record<GradoEscolar, AgregadoGradoArea>;
    const compArea = filtrarCompetenciasPorModalidad(
      competencias,
      area,
      modalidad
    );

    for (const grado of grados) {
      const subset = items.filter(
        (i) =>
          (i.evaluacion.modalidad || 'EBA') === modalidad &&
          i.evaluacion.area === area &&
          i.evaluacion.grado === grado
      );

      let matriculados = 0;
      let evaluados = 0;
      let adecuadas = 0;
      let parciales = 0;
      let inadecuadas = 0;
      let omitidas = 0;
      let totalCeldas = 0;
      let preguntasMax = 0;

      const niveles: ConteoNiveles = {
        'PREVIO AL INICIO': 0,
        INICIO: 0,
        PROCESO: 0,
        SATISFACTORIO: 0,
      };

      const pregMap = new Map<string, ResumenPregunta>();
      const compMap = new Map<number, ResumenCompetencia>();

      for (const comp of compArea) {
        compMap.set(comp.id, {
          competencia_id: comp.id,
          orden: comp.orden,
          nombre: comp.nombre,
          adecuadas: 0,
          parciales: 0,
          inadecuadas: 0,
          omitidas: 0,
          total: 0,
          adecuadas_pct: 0,
          parciales_pct: 0,
          inadecuadas_pct: 0,
          omitidas_pct: 0,
        });
      }

      for (const item of subset) {
        const { evaluacion, resumen } = item;
        matriculados += evaluacion.matriculados;
        evaluados += resumen.total_estudiantes_registrados;
        preguntasMax = Math.max(preguntasMax, resumen.total_preguntas);

        adecuadas += resumen.totales_globales.adecuadas;
        parciales += resumen.totales_globales.parciales;
        inadecuadas += resumen.totales_globales.inadecuadas;
        omitidas += resumen.totales_globales.omitidas;
        totalCeldas += resumen.totales_globales.total_celdas;

        niveles['PREVIO AL INICIO'] += resumen.niveles['PREVIO AL INICIO'];
        niveles.INICIO += resumen.niveles.INICIO;
        niveles.PROCESO += resumen.niveles.PROCESO;
        niveles.SATISFACTORIO += resumen.niveles.SATISFACTORIO;

        for (const pq of resumen.por_pregunta) {
          const prev = pregMap.get(pq.codigo);
          if (!prev) {
            pregMap.set(pq.codigo, { ...pq });
          } else {
            prev.adecuadas += pq.adecuadas;
            prev.parciales += pq.parciales;
            prev.inadecuadas += pq.inadecuadas;
            prev.omitidas += pq.omitidas;
            prev.total_respuestas += pq.total_respuestas;
            prev.porcentaje_logro =
              prev.total_respuestas > 0
                ? Number(
                    ((prev.adecuadas / prev.total_respuestas) * 100).toFixed(1)
                  )
                : 0;
          }
        }

        for (const rc of resumen.por_competencia) {
          const prevC = compMap.get(rc.competencia_id);
          if (prevC) {
            prevC.adecuadas += rc.adecuadas;
            prevC.parciales += rc.parciales;
            prevC.inadecuadas += rc.inadecuadas;
            prevC.omitidas += rc.omitidas;
            prevC.total += rc.total;
          }
        }
      }

      const porCompetencia = Array.from(compMap.values()).map((c) => ({
        ...c,
        adecuadas_pct:
          c.total > 0 ? Number(((c.adecuadas / c.total) * 100).toFixed(1)) : 0,
        parciales_pct:
          c.total > 0 ? Number(((c.parciales / c.total) * 100).toFixed(1)) : 0,
        inadecuadas_pct:
          c.total > 0
            ? Number(((c.inadecuadas / c.total) * 100).toFixed(1))
            : 0,
        omitidas_pct:
          c.total > 0 ? Number(((c.omitidas / c.total) * 100).toFixed(1)) : 0,
      }));

      const porCapacidad: ResumenCapacidad[] = [];

      const totNiv =
        niveles['PREVIO AL INICIO'] +
        niveles.INICIO +
        niveles.PROCESO +
        niveles.SATISFACTORIO;

      const nivelesPct: ConteoNiveles = {
        'PREVIO AL INICIO': totNiv
          ? Number(((niveles['PREVIO AL INICIO'] / totNiv) * 100).toFixed(1))
          : 0,
        INICIO: totNiv ? Number(((niveles.INICIO / totNiv) * 100).toFixed(1)) : 0,
        PROCESO: totNiv
          ? Number(((niveles.PROCESO / totNiv) * 100).toFixed(1))
          : 0,
        SATISFACTORIO: totNiv
          ? Number(((niveles.SATISFACTORIO / totNiv) * 100).toFixed(1))
          : 0,
      };

      resultado[area][grado] = {
        area,
        grado,
        fichas_count: subset.length,
        matriculados,
        evaluados,
        preguntas_max: preguntasMax || preguntasPorDefecto(area, grado, modalidad),
        adecuadas,
        parciales,
        inadecuadas,
        omitidas,
        total_celdas: totalCeldas,
        adecuadas_pct:
          totalCeldas > 0
            ? Number(((adecuadas / totalCeldas) * 100).toFixed(1))
            : 0,
        parciales_pct:
          totalCeldas > 0
            ? Number(((parciales / totalCeldas) * 100).toFixed(1))
            : 0,
        inadecuadas_pct:
          totalCeldas > 0
            ? Number(((inadecuadas / totalCeldas) * 100).toFixed(1))
            : 0,
        omitidas_pct:
          totalCeldas > 0
            ? Number(((omitidas / totalCeldas) * 100).toFixed(1))
            : 0,
        niveles,
        niveles_pct: nivelesPct,
        por_pregunta: Array.from(pregMap.values()),
        por_competencia: porCompetencia,
        por_capacidad: porCapacidad,
      };
    }
  }

  return resultado;
}

export function formatearTamanoBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
