import csv
import io
from flask import Blueprint, jsonify, request, send_file
from flask_jwt_extended import get_jwt, jwt_required
from openpyxl import Workbook
from extensions import db
from models import Evaluacion, Institucion
from utils_resumen import (
    areas_por_modalidad,
    cache_get,
    consolidar_bloques,
    obtener_competencias_cacheadas,
    obtener_config_niveles_cacheados,
    obtener_o_calcular_resumen,
    parse_modalidad,
)

ugel_bp = Blueprint('ugel', __name__)
TODOS_GRADOS = ('PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO', 'QUINTO', 'SEXTO')


def _verificar_ugel_o_admin():
    rol = get_jwt().get('rol')
    if rol not in ('ugel', 'admin'):
        return jsonify({'error': 'Acceso restringido a representantes UGEL o Admin.'}), 403
    return None


def _resolver_modalidad_ugel():
    claims = get_jwt()
    if claims.get('rol') == 'ugel':
        return parse_modalidad(claims.get('modalidad'), 'EBA')
    return parse_modalidad(request.args.get('modalidad'), 'EBA')


def _ugel_fija_usuario():
    claims = get_jwt()
    if claims.get('rol') == 'ugel':
        u = (claims.get('ugel_asignada') or 'TODAS').strip().upper()
        if u and u != 'TODAS':
            return u
    return None


def _filtrar_evaluaciones(modalidad):
    area = request.args.get('area', '').strip()
    grado = request.args.get('grado', '').strip().upper()
    distrito = request.args.get('distrito', '').strip().upper()
    provincia = request.args.get('provincia', '').strip().upper()
    tipo = request.args.get('tipo', '').strip().upper()
    estado = request.args.get('estado', '').strip().lower()
    ugel_fija = _ugel_fija_usuario()
    ugel = ugel_fija or request.args.get('ugel', '').strip().upper()
    q = request.args.get('q', '').strip().lower()

    areas_permitidas = areas_por_modalidad(modalidad)
    query = (
        Evaluacion.query.join(Institucion)
        .filter(Evaluacion.modalidad == modalidad)
        .filter(Evaluacion.area.in_(areas_permitidas))
    )

    if area in areas_permitidas:
        query = query.filter(Evaluacion.area == area)
    if grado in TODOS_GRADOS:
        query = query.filter(Evaluacion.grado == grado)
    if estado in ('borrador', 'enviado'):
        query = query.filter(Evaluacion.estado == estado)
    if distrito:
        query = query.filter(Institucion.distrito == distrito)
    if provincia:
        query = query.filter(Institucion.provincia == provincia)
    if tipo in ('PÚBLICA', 'PRIVADA'):
        query = query.filter(Institucion.tipo_ie == tipo)
    if ugel and ugel != 'TODAS':
        query = query.filter(Institucion.ugel == ugel)

    evaluaciones = query.order_by(Evaluacion.actualizado_en.desc()).all()
    if q:
        evaluaciones = [
            e
            for e in evaluaciones
            if q in e.codigo_modular.lower()
            or (e.institucion and q in e.institucion.nombre.lower())
            or q in e.docente_aplicador.lower()
        ]
    return evaluaciones


def _construir_items(evaluaciones, modalidad):
    config_niveles = obtener_config_niveles_cacheados()
    competencias = obtener_competencias_cacheadas()

    items = []
    hubo_cambios = False
    for ev in evaluaciones:
        resumen, modificado = obtener_o_calcular_resumen(
            ev, config_niveles, competencias
        )
        if modificado:
            hubo_cambios = True
        items.append({
            'evaluacion': ev.to_dict(include_estudiantes=False),
            'institucion': ev.institucion.to_dict() if ev.institucion else None,
            'resumen': resumen,
        })

    if hubo_cambios:
        db.session.commit()

    bloques = consolidar_bloques(items, competencias, modalidad)
    return items, bloques


@ugel_bp.get('/consolidado')
@jwt_required()
def consolidado():
    err = _verificar_ugel_o_admin()
    if err:
        return err

    modalidad = _resolver_modalidad_ugel()
    ugel_fija = _ugel_fija_usuario()
    evaluaciones = _filtrar_evaluaciones(modalidad)
    items, bloques = _construir_items(evaluaciones, modalidad)

    catalogo_modalidad = cache_get(
        f'instituciones:{modalidad}',
        lambda: [
            i.to_dict()
            for i in Institucion.query.filter_by(modalidad=modalidad)
            .order_by(Institucion.nombre.asc())
            .all()
        ],
    )
    if ugel_fija:
        catalogo_modalidad = [
            i for i in catalogo_modalidad if (i.get('ugel') or '').strip().upper() == ugel_fija
        ]

    reg_query = (
        db.session.query(Evaluacion.codigo_modular)
        .join(Institucion, Evaluacion.codigo_modular == Institucion.codigo_modular)
        .filter(Evaluacion.modalidad == modalidad)
    )
    if ugel_fija:
        reg_query = reg_query.filter(Institucion.ugel == ugel_fija)

    codigos_registrados = {row[0] for row in reg_query.distinct().all()}
    ie_pendientes = [
        i
        for i in catalogo_modalidad
        if i['codigo_modular'] not in codigos_registrados
    ]

    return jsonify({
        'modalidad': modalidad,
        'ugel_asignada': ugel_fija or 'TODAS',
        'items': items,
        'bloques': bloques,
        'catalogo_total': len(catalogo_modalidad),
        'ie_registradas': len(codigos_registrados),
        'ie_pendientes': ie_pendientes,
    }), 200


@ugel_bp.get('/graficos')
@jwt_required()
def graficos():
    err = _verificar_ugel_o_admin()
    if err:
        return err

    modalidad = _resolver_modalidad_ugel()
    evaluaciones = _filtrar_evaluaciones(modalidad)
    items, bloques = _construir_items(evaluaciones, modalidad)
    return jsonify({
        'modalidad': modalidad,
        'bloques': bloques,
        'total_fichas': len(items),
    }), 200


@ugel_bp.get('/exportar')
@jwt_required()
def exportar_consolidado():
    err = _verificar_ugel_o_admin()
    if err:
        return err

    modalidad = _resolver_modalidad_ugel()
    formato = request.args.get('formato', 'xlsx').lower()
    evaluaciones = _filtrar_evaluaciones(modalidad)
    items, bloques = _construir_items(evaluaciones, modalidad)

    headers = [
        'N°', 'Modalidad', 'Distrito', 'Código modular', 'Nombre de I.E.', 'Tipo I.E.',
        'Grado', 'Sección', 'Área', 'UGEL', 'Estado', 'Matriculados', 'Evaluados',
        'N° Preguntas', 'Adecuadas (n)', 'Adecuadas (%)', 'Inadecuadas (n)',
        'Inadecuadas (%)', 'Omitidas (n)', 'Omitidas (%)',
        'Antes del proceso' if modalidad == 'EBR_SECUNDARIA' else 'Previo al inicio',
        'Inicio', 'Proceso', 'Satisfactorio',
        'PDF',
    ]

    def area_label(a):
        if a == 'matematica':
            return 'Matemática'
        if a == 'escritura':
            return 'Escritura'
        if modalidad == 'EBA':
            return 'Comunicación'
        return 'Lectura'

    def armar_filas(subset):
        rows = []
        for idx, it in enumerate(subset, start=1):
            ev = it['evaluacion']
            res = it['resumen']
            g = res['totales_globales']
            inst = it['institucion'] or {}
            rows.append([
                idx,
                ev.get('modalidad') or modalidad,
                inst.get('distrito', ''),
                ev['codigo_modular'],
                inst.get('nombre', ''),
                inst.get('tipo_ie', ''),
                ev['grado'],
                ev['seccion'],
                area_label(ev['area']),
                inst.get('ugel', ''),
                ev['estado'].upper(),
                ev['matriculados'],
                ev['evaluados'],
                res['total_preguntas'],
                g['adecuadas'],
                f"{g['adecuadas_pct']}%",
                g['inadecuadas'],
                f"{g['inadecuadas_pct']}%",
                g['omitidas'],
                f"{g['omitidas_pct']}%",
                res['niveles']['PREVIO AL INICIO'],
                res['niveles']['INICIO'],
                res['niveles']['PROCESO'],
                res['niveles']['SATISFACTORIO'],
                ev.get('pdf_nombre') or 'Sin adjunto',
            ])
        return rows

    filas_general = armar_filas(items)

    if formato == 'csv':
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(headers)
        writer.writerows(filas_general)
        mem = io.BytesIO(('\ufeff' + buf.getvalue()).encode('utf-8'))
        return send_file(
            mem,
            mimetype='text/csv',
            as_attachment=True,
            download_name=f'ECRE_2026_{modalidad}_Consolidado_UGEL.csv',
        )

    wb = Workbook()
    ws = wb.active
    ws.title = 'CONSOLIDADO GENERAL'
    ws.append(headers)
    for fila in filas_general:
        ws.append(fila)

    for area_cod in areas_por_modalidad(modalidad):
        sheet_name = f"RESULTADOS {area_label(area_cod).upper()}"[:31]
        ws_a = wb.create_sheet(sheet_name)
        ws_a.append(headers)
        for fila in armar_filas([it for it in items if it['evaluacion']['area'] == area_cod]):
            ws_a.append(fila)

    tiene_competencias = modalidad in ('EBR_SECUNDARIA', 'EBR_PRIMARIA', 'EBA')

    ws_preg = wb.create_sheet('RESULTADOS POR PREGUNTA')
    preg_headers = [
        'Código Modular', 'I.E.', 'Área', 'Grado', 'Sección', 'Ítem',
    ]
    if tiene_competencias:
        preg_headers.append('Competencia / Capacidad')
    preg_headers.extend(['Adecuadas', 'Inadecuadas', 'Omitidas', '% Logro'])
    ws_preg.append(preg_headers)

    for it in items:
        ev = it['evaluacion']
        inst = it['institucion'] or {}
        for pq in it['resumen']['por_pregunta']:
            row = [
                ev['codigo_modular'],
                inst.get('nombre', ''),
                area_label(ev['area']),
                ev['grado'],
                ev['seccion'],
                pq['codigo'],
            ]
            if tiene_competencias:
                row.append(pq.get('competencia_nombre') or 'Sin asignar')
            row.extend([
                pq['adecuadas'],
                pq['inadecuadas'],
                pq['omitidas'],
                f"{pq['porcentaje_logro']}%",
            ])
            ws_preg.append(row)

    if tiene_competencias:
        ws_comp = wb.create_sheet('DATOS COMPETENCIAS')
        ws_comp.append([
            'Área', 'Grado', 'Competencia / Capacidad', 'Adecuadas (n)', 'Adecuadas (%)',
            'Inadecuadas (n)', 'Inadecuadas (%)', 'Omitidas (n)', 'Omitidas (%)',
        ])
        for area_cod, grados_dict in bloques.items():
            for grado_cod, b in grados_dict.items():
                for c in b['por_competencia']:
                    ws_comp.append([
                        area_label(area_cod),
                        grado_cod,
                        c['nombre'],
                        c['adecuadas'],
                        f"{c['adecuadas_pct']}%",
                        c['inadecuadas'],
                        f"{c['inadecuadas_pct']}%",
                        c['omitidas'],
                        f"{c['omitidas_pct']}%",
                    ])

    out = io.BytesIO()
    wb.save(out)
    out.seek(0)
    return send_file(
        out,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name=f'ECRE_2026_{modalidad}_Consolidado_UGEL.xlsx',
    )
