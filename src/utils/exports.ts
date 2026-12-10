import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AreaEvaluacion,
  AreaUsuario,
  Competencia,
  ConsolidadoItem,
  Estudiante,
  Evaluacion,
  FichaIEGrado,
  GRADOS_POR_MODALIDAD,
  GradoEscolar,
  Institucion,
  MODALIDADES_CONFIG,
  ModalidadEducativa,
  PlantillaPregunta,
  ResumenEvaluacion,
  SIMBOLO_RESPUESTA,
  etiquetaNivelLogro,
} from '../types/ecre';
import {
  AgregadoGradoArea,
  generarDefinicionPreguntas,
  permiteOmitidaArea,
} from './calculations';

export function etiquetaArea(
  area: AreaUsuario,
  modalidad?: ModalidadEducativa | null
): string {
  if (area === 'comunicacion') return 'Comunicación';
  if (area === 'matematica') return 'Matemática';
  if (area === 'escritura') {
    return modalidad === 'EBR_SECUNDARIA'
      ? 'Comunicación – Escritura'
      : 'Escritura';
  }
  if (modalidad === 'EBA') return 'Comunicación';
  return modalidad === 'EBR_SECUNDARIA'
    ? 'Comunicación – Lectura'
    : 'Comprensión lectora';
}

export function etiquetaAreaMayus(
  area: AreaUsuario,
  modalidad?: ModalidadEducativa | null
): string {
  return etiquetaArea(area, modalidad).toUpperCase();
}

/**
 * Exporta la matriz de respuestas y resultados por pregunta a un libro Excel (.xlsx)
 */
export function exportarMatrizExcel(
  evaluacion: Evaluacion,
  estudiantes: Estudiante[],
  resumen: ResumenEvaluacion,
  competencias: Competencia[] = [],
  plantilla: PlantillaPregunta[] = []
) {
  const wb = XLSX.utils.book_new();
  const modalidad: ModalidadEducativa = evaluacion.modalidad || 'EBA';
  const preguntas = generarDefinicionPreguntas(evaluacion, competencias, plantilla);
  const ieNombre = evaluacion.institucion?.nombre || evaluacion.codigo_modular;
  const areaTexto = etiquetaAreaMayus(evaluacion.area, modalidad);
  const modTexto = MODALIDADES_CONFIG[modalidad].nombreCorto.toUpperCase();
  const conOmitida = permiteOmitidaArea(evaluacion);
  const tieneComp =
    modalidad === 'EBR_SECUNDARIA' ||
    modalidad === 'EBR_PRIMARIA' ||
    modalidad === 'EBA';
  const defaultVal = 'O';

  const cabeceraInstitucional = [
    [`ECRE DIAGNÓSTICA 2026 – ${modTexto} · MATRIZ DE REGISTRO DE RESPUESTAS`],
    ['I.E.:', ieNombre, 'Código Modular:', evaluacion.codigo_modular],
    ['Grado:', evaluacion.grado, 'Sección:', evaluacion.seccion, 'Área:', areaTexto],
    [
      'Docente aplicador:',
      evaluacion.docente_aplicador,
      'Matriculados:',
      evaluacion.matriculados,
      'Evaluados:',
      evaluacion.evaluados,
    ],
    ['Nota: En columnas resumen y estadísticas, Parcial (·) se computa dentro de Inadecuadas (X).'],
  ];

  const headersMatriz = [
    'N°',
    'APELLIDOS Y NOMBRES / CÓDIGO',
    ...preguntas.map((p) => p.codigo),
    'ADECUADAS',
    'INADECUADAS',
    ...(conOmitida ? ['OMITIDAS'] : []),
    '% ADECUADAS',
    'NIVEL DE LOGRO',
  ];

  const filasEstudiantes = estudiantes.map((est, idx) => {
    const resEst = resumen.por_estudiante[idx];
    return [
      est.orden || idx + 1,
      est.apellidos_nombres,
      ...preguntas.map(
        (p) => SIMBOLO_RESPUESTA[est.respuestas[p.codigo] || defaultVal].simbolo
      ),
      resEst?.adecuadas ?? 0,
      resEst?.inadecuadas ?? 0,
      ...(conOmitida ? [resEst?.omitidas ?? 0] : []),
      `${resEst?.porcentaje_adecuadas ?? 0}%`,
      etiquetaNivelLogro(resEst?.nivel_logro ?? 'PREVIO AL INICIO', modalidad),
    ];
  });

  const filaTotales = [
    '',
    'TOTAL ADECUADAS POR ÍTEM',
    ...resumen.por_pregunta.map((p) => p.adecuadas),
    resumen.totales_globales.adecuadas,
    resumen.totales_globales.inadecuadas,
    ...(conOmitida ? [resumen.totales_globales.omitidas] : []),
    `${resumen.promedio_adecuadas_pct}%`,
    '',
  ];

  const filaPct = [
    '',
    '% LOGRO POR ÍTEM',
    ...resumen.por_pregunta.map((p) => `${p.porcentaje_logro}%`),
  ];

  const wsMatriz = XLSX.utils.aoa_to_sheet([
    ...cabeceraInstitucional,
    headersMatriz,
    ...filasEstudiantes,
    filaTotales,
    filaPct,
  ]);

  XLSX.utils.book_append_sheet(wb, wsMatriz, 'MATRIZ RESPUESTAS');

  const headersPreg = [
    'ÍTEM / PREGUNTA',
    ...(evaluacion.area === 'lectura' ? ['TEXTO'] : []),
    ...(tieneComp ? ['COMPETENCIA / CAPACIDAD'] : []),
    'ADECUADAS (✔)',
    'INADECUADAS (X)',
    ...(conOmitida ? ['OMITIDAS (-)'] : []),
    'TOTAL EVALUADOS',
    '% DE LOGRO',
  ];

  const filasPreg = resumen.por_pregunta.map((p) => [
    p.codigo,
    ...(evaluacion.area === 'lectura'
      ? [`TEXTO ${String(p.texto_num || 1).padStart(2, '0')}`]
      : []),
    ...(tieneComp ? [p.competencia_nombre || 'Sin asignar'] : []),
    p.adecuadas,
    p.inadecuadas,
    ...(conOmitida ? [p.omitidas] : []),
    p.total_respuestas,
    `${p.porcentaje_logro}%`,
  ]);

  const wsPreg = XLSX.utils.aoa_to_sheet([headersPreg, ...filasPreg]);
  XLSX.utils.book_append_sheet(wb, wsPreg, 'RESULTADOS POR PREGUNTA');

  if (tieneComp && resumen.por_competencia.length > 0) {
    const wsComp = XLSX.utils.aoa_to_sheet([
      ['ORDEN', 'COMPETENCIA / CAPACIDAD', 'ADECUADAS', '% ADEC.', 'INADECUADAS', '% INAD.', 'OMITIDAS', '% OMIT.'],
      ...resumen.por_competencia.map((c) => [
        c.orden,
        c.nombre,
        c.adecuadas,
        `${c.adecuadas_pct}%`,
        c.inadecuadas,
        `${c.inadecuadas_pct}%`,
        c.omitidas,
        `${c.omitidas_pct}%`,
      ]),
    ]);
    XLSX.utils.book_append_sheet(wb, wsComp, 'DATOS COMPETENCIAS');
  }

  const fileName = `ECRE_2026_${modalidad}_${evaluacion.codigo_modular}_${evaluacion.grado}_${evaluacion.area}_${evaluacion.seccion}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * Exporta la matriz de respuestas de una ficha a PDF institucional en formato horizontal.
 */
export function exportarMatrizPDF(
  evaluacion: Evaluacion,
  estudiantes: Estudiante[],
  resumen: ResumenEvaluacion,
  competencias: Competencia[] = [],
  plantilla: PlantillaPregunta[] = []
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const modalidad: ModalidadEducativa = evaluacion.modalidad || 'EBA';
  const preguntas = generarDefinicionPreguntas(evaluacion, competencias, plantilla);
  const ieNombre = evaluacion.institucion?.nombre || evaluacion.codigo_modular;
  const areaTexto = etiquetaArea(evaluacion.area, modalidad);
  const modTexto = MODALIDADES_CONFIG[modalidad].nombreCorto.toUpperCase();
  const conOmitida = permiteOmitidaArea(evaluacion);
  const defaultVal = 'O';

  doc.setFontSize(13);
  doc.setTextColor(30, 58, 138);
  doc.text(`ECRE DIAGNÓSTICA 2026 – ${modTexto} · REGISTRO DE RESPUESTAS`, 14, 14);

  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `I.E.: ${ieNombre} (${evaluacion.codigo_modular})  |  Grado: ${evaluacion.grado}  |  Sección: ${evaluacion.seccion}  |  Área: ${areaTexto}`,
    14,
    21
  );
  doc.text(
    `Docente: ${evaluacion.docente_aplicador}  |  Matriculados: ${evaluacion.matriculados}  |  Evaluados: ${evaluacion.evaluados} (${resumen.participacion_pct}%)  |  Promedio adecuadas: ${resumen.promedio_adecuadas_pct}%  |  Parcial (~) computa en INAD`,
    14,
    26
  );

  const mapPdfSimbolo = (val: string) => {
    if (val === 'A') return 'OK';
    if (val === 'P') return '~';
    if (val === 'I') return 'X';
    return '-';
  };

  const head = [
    [
      'N°',
      'ESTUDIANTE',
      ...preguntas.map((p) => p.etiqueta),
      'ADEC',
      'INAD',
      ...(conOmitida ? ['OMIT'] : []),
      'NIVEL DE LOGRO',
    ],
  ];

  const body = estudiantes.map((est, idx) => {
    const r = resumen.por_estudiante[idx];
    return [
      String(est.orden || idx + 1),
      est.apellidos_nombres,
      ...preguntas.map((p) =>
        mapPdfSimbolo(est.respuestas[p.codigo] || defaultVal)
      ),
      String(r?.adecuadas ?? 0),
      String(r?.inadecuadas ?? 0),
      ...(conOmitida ? [String(r?.omitidas ?? 0)] : []),
      etiquetaNivelLogro(r?.nivel_logro ?? 'PREVIO AL INICIO', modalidad),
    ];
  });

  autoTable(doc, {
    startY: 31,
    head,
    body,
    styles: {
      fontSize: preguntas.length > 22 ? 5.5 : 6.5,
      cellPadding: 1.1,
      halign: 'center',
      valign: 'middle',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 7 },
      1: { halign: 'left', cellWidth: 38 },
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  doc.save(
    `ECRE_2026_${evaluacion.codigo_modular}_${evaluacion.grado}_${evaluacion.area}_${evaluacion.seccion}.pdf`
  );
}

function construirHojaAreaConsolidado(
  subset: ConsolidadoItem[],
  modalidad: ModalidadEducativa = 'EBA'
) {
  const labelPrevio =
    modalidad === 'EBR_SECUNDARIA' ? 'Antes del proceso' : 'Previo al inicio';
  const headers = [
    'N°',
    'UGEL',
    'Provincia',
    'Distrito',
    'Código modular',
    'Nombre de I.E.',
    'Tipo I.E.',
    'Grado',
    'Sección',
    'Área',
    'Estado',
    'Matriculados',
    'Evaluados',
    'N.º ítems',
    'Adecuadas (n)',
    'Adecuadas (%)',
    'Inadecuadas (n)',
    'Inadecuadas (%)',
    'Omitidas (n)',
    'Omitidas (%)',
    labelPrevio,
    'Inicio',
    'Proceso',
    'Satisfactorio',
    'PDF adjunto',
  ];

  const rows = subset.map((item, idx) => {
    const { evaluacion, institucion, resumen } = item;
    const g = resumen.totales_globales;
    return [
      idx + 1,
      institucion.ugel,
      institucion.provincia,
      institucion.distrito,
      institucion.codigo_modular,
      institucion.nombre,
      institucion.tipo_ie,
      evaluacion.grado,
      evaluacion.seccion,
      etiquetaArea(evaluacion.area, evaluacion.modalidad),
      evaluacion.estado === 'enviado' ? 'Enviado' : 'Borrador',
      evaluacion.matriculados,
      evaluacion.evaluados,
      resumen.total_preguntas,
      g.adecuadas,
      `${g.adecuadas_pct}%`,
      g.inadecuadas,
      `${g.inadecuadas_pct}%`,
      g.omitidas,
      `${g.omitidas_pct}%`,
      resumen.niveles['PREVIO AL INICIO'],
      resumen.niveles.INICIO,
      resumen.niveles.PROCESO,
      resumen.niveles.SATISFACTORIO,
      evaluacion.pdf_nombre || 'Sin adjunto',
    ];
  });

  return [headers, ...rows];
}

function construirHojasBloques(
  wb: XLSX.WorkBook,
  bloques: Record<AreaEvaluacion, Record<GradoEscolar, AgregadoGradoArea>>,
  habilitarEscritura: boolean,
  nombreResumen: string,
  modalidad: ModalidadEducativa = 'EBA'
) {
  const grados = GRADOS_POR_MODALIDAD[modalidad];
  const tieneComp =
    modalidad === 'EBR_SECUNDARIA' ||
    modalidad === 'EBR_PRIMARIA' ||
    modalidad === 'EBA';
  const labelPrevioMayus =
    modalidad === 'EBR_SECUNDARIA' ? 'ANTES DEL PROCESO' : 'PREVIO AL INICIO';
  const areas: AreaEvaluacion[] =
    modalidad === 'EBR_SECUNDARIA' && habilitarEscritura
      ? ['escritura', 'lectura', 'matematica']
      : ['lectura', 'matematica'];

  // RESULTADOS POR PREGUNTA
  const rowsPreg: (string | number)[][] = [
    [
      'ÁREA',
      'GRADO',
      'PREGUNTA / CRITERIO',
      ...(tieneComp ? ['COMPETENCIA / CAPACIDAD'] : []),
      'ADECUADAS',
      'INADECUADAS',
      'OMITIDAS',
      'TOTAL',
      '% LOGRO',
    ],
  ];
  for (const area of areas) {
    for (const grado of grados) {
      const ag = bloques[area]?.[grado];
      if (!ag) continue;
      for (const p of ag.por_pregunta) {
        rowsPreg.push([
          etiquetaAreaMayus(area, modalidad),
          grado,
          p.codigo,
          ...(tieneComp ? [p.competencia_nombre || 'Sin asignar'] : []),
          p.adecuadas,
          p.inadecuadas,
          p.omitidas,
          p.total_respuestas,
          `${p.porcentaje_logro}%`,
        ]);
      }
    }
  }
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(rowsPreg),
    'RESULTADOS POR PREGUNTA'
  );

  // CONSOLIDADOS (Bloque B)
  const rowsCons: (string | number)[][] = [
    ['ÁREA', 'GRADO', 'FICHAS', 'MATRICULADOS', 'EVALUADOS', labelPrevioMayus, 'INICIO', 'PROCESO', 'SATISFACTORIO', '% ADECUADAS'],
  ];
  for (const area of areas) {
    for (const grado of grados) {
      const ag = bloques[area]?.[grado];
      if (!ag) continue;
      rowsCons.push([
        etiquetaAreaMayus(area, modalidad),
        grado,
        ag.fichas_count,
        ag.matriculados,
        ag.evaluados,
        ag.niveles['PREVIO AL INICIO'],
        ag.niveles.INICIO,
        ag.niveles.PROCESO,
        ag.niveles.SATISFACTORIO,
        `${ag.adecuadas_pct}%`,
      ]);
    }
  }
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(rowsCons),
    nombreResumen
  );

  // DATOS COMPETENCIAS (Bloque C - EBR Primaria oficial y EBR Secundaria manual)
  if (tieneComp) {
    const rowsComp: (string | number)[][] = [
      ['ÁREA', 'GRADO', 'COMPETENCIA / CAPACIDAD', 'ADECUADAS', '% ADEC.', 'INADECUADAS', '% INAD.', 'OMITIDAS', '% OMIT.'],
    ];
    for (const area of areas) {
      for (const grado of grados) {
        const ag = bloques[area]?.[grado];
        if (!ag) continue;
        for (const c of ag.por_competencia) {
          rowsComp.push([
            etiquetaAreaMayus(area, modalidad),
            grado,
            c.nombre,
            c.adecuadas,
            `${c.adecuadas_pct}%`,
            c.inadecuadas,
            `${c.inadecuadas_pct}%`,
            c.omitidas,
            `${c.omitidas_pct}%`,
          ]);
        }
      }
    }
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet(rowsComp),
      'DATOS COMPETENCIAS'
    );
  }
}

/**
 * Exporta el consolidado del Directivo (I.E.) a Excel (.xlsx)
 */
export function exportarDirectivoExcel(
  institucion: Institucion,
  items: ConsolidadoItem[],
  bloques: Record<AreaEvaluacion, Record<GradoEscolar, AgregadoGradoArea>>,
  fichasIe: FichaIEGrado[],
  habilitarEscritura: boolean,
  modalidad: ModalidadEducativa = 'EBA'
) {
  const wb = XLSX.utils.book_new();
  const grados = GRADOS_POR_MODALIDAD[modalidad];
  const modTexto = MODALIDADES_CONFIG[modalidad].nombreCorto.toUpperCase();
  const mostrarEscritura = modalidad === 'EBR_SECUNDARIA' && habilitarEscritura;

  const rowsFicha = [
    [`FICHA DE I.E. – ECRE DIAGNÓSTICA 2026 ${modTexto}`],
    ['I.E.:', institucion.nombre, 'Código Modular:', institucion.codigo_modular],
    ['UGEL:', institucion.ugel, 'Distrito:', institucion.distrito, 'Tipo IE:', institucion.tipo_ie],
    [],
    ['GRADO', 'SECCIONES', 'MATRICULADOS', 'EVALUADOS', 'DIRECTOR(A)', 'ESTADO', 'OBSERVACIÓN'],
    ...grados.map((g) => {
      const f = fichasIe.find((x) => x.grado === g);
      return [
        g,
        f?.secciones ?? 0,
        f?.matriculados ?? 0,
        f?.evaluados ?? 0,
        f?.director_nombre || '—',
        f?.estado || 'borrador',
        f?.observacion || '',
      ];
    }),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rowsFicha), 'FICHA IE');

  if (mostrarEscritura) {
    const esc = items.filter((i) => i.evaluacion.area === 'escritura');
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet(construirHojaAreaConsolidado(esc, modalidad)),
      'RESULTADOS ESCRITURA'
    );
  }
  const lec = items.filter((i) => i.evaluacion.area === 'lectura');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(construirHojaAreaConsolidado(lec, modalidad)),
    'RESULTADOS LECTURA'
  );
  const mat = items.filter((i) => i.evaluacion.area === 'matematica');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(construirHojaAreaConsolidado(mat, modalidad)),
    'RESULTADOS MATEMATICA'
  );

  construirHojasBloques(wb, bloques, mostrarEscritura, 'CONSOLIDADOS IE', modalidad);
  XLSX.writeFile(wb, `ECRE_2026_${modalidad}_IE_${institucion.codigo_modular}.xlsx`);
}

/**
 * Exporta el resumen del Directivo (I.E.) a PDF institucional.
 */
export function exportarDirectivoPDF(
  institucion: Institucion,
  bloques: Record<AreaEvaluacion, Record<GradoEscolar, AgregadoGradoArea>>,
  habilitarEscritura: boolean,
  modalidad: ModalidadEducativa = 'EBA'
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const grados = GRADOS_POR_MODALIDAD[modalidad];
  const modTexto = MODALIDADES_CONFIG[modalidad].nombreCorto.toUpperCase();
  const mostrarEscritura = modalidad === 'EBR_SECUNDARIA' && habilitarEscritura;

  doc.setFontSize(13);
  doc.setTextColor(30, 58, 138);
  doc.text(`ECRE DIAGNÓSTICA 2026 – ${modTexto} · CONSOLIDADO DE I.E.`, 14, 14);
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `I.E.: ${institucion.nombre} (${institucion.codigo_modular})  |  ${institucion.ugel}  |  ${institucion.distrito}  |  ${institucion.tipo_ie}`,
    14,
    21
  );

  const areas: AreaEvaluacion[] = mostrarEscritura
    ? ['escritura', 'lectura', 'matematica']
    : ['lectura', 'matematica'];

  const body: (string | number)[][] = [];
  for (const area of areas) {
    for (const grado of grados) {
      const ag = bloques[area]?.[grado];
      if (!ag) continue;
      body.push([
        etiquetaAreaMayus(area, modalidad),
        grado,
        ag.fichas_count,
        ag.matriculados,
        ag.evaluados,
        ag.niveles['PREVIO AL INICIO'],
        ag.niveles.INICIO,
        ag.niveles.PROCESO,
        ag.niveles.SATISFACTORIO,
        `${ag.adecuadas_pct}%`,
      ]);
    }
  }

  const labelPrevioHead =
    modalidad === 'EBR_SECUNDARIA' ? 'ANTES PROC.' : 'PREVIO';

  autoTable(doc, {
    startY: 27,
    head: [['ÁREA', 'GRADO', 'FICHAS', 'MATRIC.', 'EVAL.', labelPrevioHead, 'INICIO', 'PROCESO', 'SATISF.', '% ADEC.']],
    body,
    styles: { fontSize: 8, halign: 'center' },
    headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255] },
  });

  doc.save(`ECRE_2026_${modalidad}_IE_${institucion.codigo_modular}.pdf`);
}

/**
 * Exporta el consolidado UGEL completo a Excel (.xlsx) con las hojas oficiales.
 */
export function exportarConsolidadoUGELExcel(
  items: ConsolidadoItem[],
  bloques?: Record<AreaEvaluacion, Record<GradoEscolar, AgregadoGradoArea>>,
  habilitarEscritura = true,
  modalidad: ModalidadEducativa = 'EBA'
) {
  const wb = XLSX.utils.book_new();
  const mostrarEscritura = modalidad === 'EBR_SECUNDARIA' && habilitarEscritura;

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(construirHojaAreaConsolidado(items, modalidad)),
    'CONSOLIDADO GENERAL'
  );

  if (mostrarEscritura) {
    const esc = items.filter((i) => i.evaluacion.area === 'escritura');
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet(construirHojaAreaConsolidado(esc, modalidad)),
      'RESULTADOS ESCRITURA'
    );
  }

  const lec = items.filter((i) => i.evaluacion.area === 'lectura');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(construirHojaAreaConsolidado(lec, modalidad)),
    'RESULTADOS LECTURA'
  );

  const mat = items.filter((i) => i.evaluacion.area === 'matematica');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(construirHojaAreaConsolidado(mat, modalidad)),
    'RESULTADOS MATEMATICA'
  );

  if (bloques) {
    construirHojasBloques(wb, bloques, mostrarEscritura, 'CONSOLIDADOS UGEL', modalidad);
  }

  XLSX.writeFile(wb, `ECRE_2026_${modalidad}_Consolidado_UGEL.xlsx`);
}

/**
 * Exporta el consolidado UGEL filtrado a CSV UTF-8 con BOM para compatibilidad Excel.
 */
export function exportarConsolidadoUGELCSV(
  items: ConsolidadoItem[],
  modalidad: ModalidadEducativa = 'EBA'
) {
  const labelPrevio =
    modalidad === 'EBR_SECUNDARIA' ? 'Antes del proceso' : 'Previo al inicio';
  const headers = [
    'N°',
    'UGEL',
    'Provincia',
    'Distrito',
    'Código modular',
    'Nombre de I.E.',
    'Tipo I.E.',
    'Grado',
    'Sección',
    'Área',
    'Estado',
    'Matriculados',
    'Evaluados',
    'Preguntas',
    'Adecuadas',
    'Adecuadas %',
    'Inadecuadas',
    'Inadecuadas %',
    'Omitidas',
    'Omitidas %',
    labelPrevio,
    'Inicio',
    'Proceso',
    'Satisfactorio',
  ];

  const escapar = (val: unknown) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const lines = [
    headers.map(escapar).join(','),
    ...items.map((item, idx) => {
      const { evaluacion, institucion, resumen } = item;
      const g = resumen.totales_globales;
      return [
        idx + 1,
        institucion.ugel,
        institucion.provincia,
        institucion.distrito,
        institucion.codigo_modular,
        institucion.nombre,
        institucion.tipo_ie,
        evaluacion.grado,
        evaluacion.seccion,
        etiquetaArea(evaluacion.area, evaluacion.modalidad || modalidad),
        evaluacion.estado,
        evaluacion.matriculados,
        evaluacion.evaluados,
        resumen.total_preguntas,
        g.adecuadas,
        g.adecuadas_pct,
        g.inadecuadas,
        g.inadecuadas_pct,
        g.omitidas,
        g.omitidas_pct,
        resumen.niveles['PREVIO AL INICIO'],
        resumen.niveles.INICIO,
        resumen.niveles.PROCESO,
        resumen.niveles.SATISFACTORIO,
      ]
        .map(escapar)
        .join(',');
    }),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ECRE_2026_${modalidad}_Consolidado_UGEL.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Exporta todos los gráficos visibles en un contenedor (elementos <canvas> de Chart.js)
 * a un PDF institucional multipágina con títulos.
 */
export function exportarGraficosAPDF(
  tituloReporte: string,
  subtitulo: string,
  contenedor: HTMLElement | null,
  nombreArchivo = 'ECRE_2026_Graficos.pdf'
) {
  if (!contenedor) return;
  const canvases = Array.from(contenedor.querySelectorAll('canvas'));
  if (canvases.length === 0) return;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  canvases.forEach((canvas, idx) => {
    if (idx > 0) doc.addPage();

    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138);
    doc.text(tituloReporte, 14, 13);

    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(subtitulo, 14, 19);

    const card = canvas.closest('[data-chart-title]') as HTMLElement | null;
    const chartTitle = card?.dataset.chartTitle || `Gráfico ${idx + 1}`;
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(chartTitle, 14, 27);

    const imgData = canvas.toDataURL('image/png', 1.0);
    const maxW = pageW - 28;
    const maxH = pageH - 40;
    const ratio = canvas.width > 0 && canvas.height > 0 ? canvas.width / canvas.height : 1.8;

    let drawW = maxW;
    let drawH = drawW / ratio;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = drawH * ratio;
    }

    const x = 14 + (maxW - drawW) / 2;
    doc.addImage(imgData, 'PNG', x, 31, drawW, drawH);
  });

  doc.save(nombreArchivo);
}
