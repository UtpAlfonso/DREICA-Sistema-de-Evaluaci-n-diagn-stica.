import hashlib
import os
import re
import time
import uuid
from datetime import datetime, timezone
from urllib.parse import unquote
import requests
from flask import Blueprint, current_app, jsonify, request, send_file
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from sqlalchemy import func
from sqlalchemy.orm import selectinload
from extensions import db
from models import Estudiante, Evaluacion, Institucion
from utils_resumen import (
    MODALIDADES_LISTA,
    MODALIDAD_CONFIG,
    areas_por_modalidad,
    buscar_institucion_oficial,
    cache_invalidate,
    calcular_resumen_evaluacion,
    grados_por_modalidad,
    nivel_institucion_por_modalidad,
    obtener_estructura_textos_defecto,
    obtener_o_calcular_resumen,
    parse_modalidad,
    preguntas_por_defecto,
    recalcular_y_guardar_resumen,
    sanitizar_mapa_preguntas,
)

eval_bp = Blueprint('evaluaciones', __name__)


def _verificar_acceso_evaluacion(evaluacion, solo_lectura=False):
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    rol = claims.get('rol')
    mod_ev = evaluacion.modalidad or 'EBA'

    if rol == 'admin':
        return True, None

    if rol == 'ugel':
        if not solo_lectura:
            return False, (jsonify({'error': 'El perfil UGEL es de solo lectura.'}), 403)
        if claims.get('modalidad') and mod_ev != claims.get('modalidad'):
            return False, (jsonify({'error': 'Esta ficha pertenece a otra modalidad educativa.'}), 403)
        ugel_asig = (claims.get('ugel_asignada') or 'TODAS').strip().upper()
        if ugel_asig and ugel_asig != 'TODAS':
            inst = evaluacion.institucion or db.session.get(Institucion, evaluacion.codigo_modular)
            if inst and (inst.ugel or '').strip().upper() != ugel_asig:
                return False, (jsonify({'error': f'Esta ficha pertenece a otra jurisdicción ({inst.ugel}).'}), 403)
        return True, None

    if rol == 'directivo':
        if evaluacion.codigo_modular != claims.get('codigo_modular'):
            return False, (jsonify({'error': 'Solo puede acceder a fichas de su propia I.E.'}), 403)
        if claims.get('modalidad') and mod_ev != claims.get('modalidad'):
            return False, (jsonify({'error': 'Esta ficha pertenece a otra modalidad educativa.'}), 403)
        return True, None

    if evaluacion.usuario_id != user_id:
        return False, (jsonify({'error': 'No tiene permisos sobre esta ficha.'}), 403)
    return True, None


@eval_bp.get('')
@jwt_required()
def listar_evaluaciones():
    user_id = int(get_jwt_identity())
    claims = get_jwt()
    rol = claims.get('rol')
    mod_param = (request.args.get('modalidad') or '').strip()

    query = Evaluacion.query
    if rol == 'docente':
        query = query.filter_by(usuario_id=user_id)
    elif rol == 'directivo':
        query = query.filter_by(codigo_modular=claims.get('codigo_modular'))
        if claims.get('modalidad'):
            query = query.filter_by(modalidad=claims.get('modalidad'))
    elif rol == 'ugel':
        if claims.get('modalidad'):
            query = query.filter_by(modalidad=claims.get('modalidad'))
        ugel_asig = (claims.get('ugel_asignada') or 'TODAS').strip().upper()
        if ugel_asig and ugel_asig != 'TODAS':
            query = query.join(Institucion).filter(Institucion.ugel == ugel_asig)

    if rol not in ('ugel', 'directivo') and mod_param in MODALIDADES_LISTA:
        query = query.filter_by(modalidad=mod_param)

    lista = query.order_by(Evaluacion.actualizado_en.desc()).all()
    filtradas = [
        e for e in lista if e.area in areas_por_modalidad(e.modalidad or 'EBA')
    ]
    ids = [e.id for e in filtradas]
    counts_map = {}
    if ids:
        rows = (
            db.session.query(Estudiante.evaluacion_id, func.count(Estudiante.id))
            .filter(Estudiante.evaluacion_id.in_(ids))
            .group_by(Estudiante.evaluacion_id)
            .all()
        )
        counts_map = {eid: int(cnt) for eid, cnt in rows}

    return jsonify([
        e.to_dict(include_estudiantes=False, estudiantes_count=counts_map.get(e.id, 0))
        for e in filtradas
    ]), 200


@eval_bp.get('/<int:eval_id>')
@jwt_required()
def obtener_evaluacion(eval_id):
    ev = (
        Evaluacion.query.options(
            selectinload(Evaluacion.estudiantes).selectinload(Estudiante.respuestas)
        )
        .filter_by(id=eval_id)
        .first()
    )
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _verificar_acceso_evaluacion(ev, solo_lectura=True)
    if not ok:
        return err

    return jsonify(ev.to_dict(include_estudiantes=True)), 200


@eval_bp.post('')
@jwt_required()
def crear_evaluacion():
    claims = get_jwt()
    rol = claims.get('rol')
    if rol == 'ugel':
        return jsonify({'error': 'El perfil UGEL es de solo lectura.'}), 403

    data = request.get_json(silent=True) or {}
    codigo_modular = (data.get('codigo_modular') or '').strip()
    if len(codigo_modular) != 7 or not codigo_modular.isdigit():
        return jsonify({'error': 'Código modular inválido (7 dígitos).'}), 400

    inst = db.session.get(Institucion, codigo_modular)
    modalidad = parse_modalidad(
        data.get('modalidad') or (inst.modalidad if inst else None) or claims.get('modalidad'),
        'EBA',
    )

    if rol == 'docente' and claims.get('modalidad') and modalidad != claims.get('modalidad'):
        return jsonify({'error': 'No puede crear fichas para otra modalidad educativa.'}), 403
    if rol == 'directivo' and codigo_modular != claims.get('codigo_modular'):
        return jsonify({'error': 'El directivo solo puede gestionar fichas de su I.E.'}), 403

    grados_permitidos = grados_por_modalidad(modalidad)
    areas_permitidas = areas_por_modalidad(modalidad)

    grado = str(
        data.get('grado') or MODALIDAD_CONFIG[modalidad]['grado_defecto']
    ).strip().upper()
    if grado not in grados_permitidos:
        return jsonify({
            'error': (
                f"El grado {grado} no corresponde a {MODALIDAD_CONFIG[modalidad]['nombre']}. "
                f"Grados válidos: {', '.join(grados_permitidos)}."
            )
        }), 400

    seccion = (data.get('seccion') or '').strip().upper()
    if not seccion:
        return jsonify({'error': 'Seleccione la sección.'}), 400

    area = str(data.get('area') or '').strip()
    if not area:
        return jsonify({'error': 'Seleccione el área de evaluación para esta ficha.'}), 400
    if area not in areas_permitidas:
        return jsonify({
            'error': f"El área {area} no está habilitada para {MODALIDAD_CONFIG[modalidad]['nombre']}."
        }), 400

    if rol == 'docente' and claims.get('area'):
        area_usr = claims.get('area')
        if area_usr == 'comunicacion':
            if area not in ('lectura', 'escritura'):
                return jsonify({
                    'error': 'Un docente de Comunicación solo puede crear fichas de Lectura o Escritura.'
                }), 403
        elif area_usr != area:
            return jsonify({
                'error': 'No puede crear fichas de un área curricular distinta a su especialidad.'
            }), 403

    if not inst:
        oficial = buscar_institucion_oficial(codigo_modular)
        if oficial:
            mod_ie = parse_modalidad(oficial.get('modalidad'), modalidad)
            inst = Institucion(
                codigo_modular=codigo_modular,
                nombre=oficial['nombre'],
                modalidad=mod_ie,
                nivel_modalidad=oficial.get('nivel_modalidad')
                or nivel_institucion_por_modalidad(mod_ie),
                gestion=oficial.get('gestion') or 'Pública - Sector Educación',
                tipo_ie=oficial.get('tipo_ie') or 'PÚBLICA',
                direccion=oficial.get('direccion') or '',
                departamento=oficial.get('departamento') or 'ICA',
                provincia=oficial.get('provincia') or 'ICA',
                distrito=oficial.get('distrito') or 'ICA',
                ugel=oficial.get('ugel') or 'UGEL ICA',
                centro_poblado=oficial.get('centro_poblado') or oficial.get('distrito') or 'ICA',
                codigo_local=oficial.get('codigo_local') or '',
            )
            db.session.add(inst)
            db.session.flush()
            cache_invalidate('instituciones*')
        else:
            nueva_ie = data.get('institucion_nueva') or {}
            nombre_ie = (nueva_ie.get('nombre') or '').strip().upper()
            dep_ie = (nueva_ie.get('departamento') or '').strip().upper()
            prov_ie = (nueva_ie.get('provincia') or '').strip().upper()
            dist_ie = (nueva_ie.get('distrito') or '').strip().upper()
            if len(nombre_ie) < 3 or not dep_ie or not prov_ie or not dist_ie:
                return jsonify({
                    'error': 'I.E. nueva: complete Nombre de I.E., Departamento, Provincia y Distrito.'
                }), 400
            gestion_ie = (nueva_ie.get('gestion') or 'Pública - Sector Educación').strip()
            tipo_ie = 'PRIVADA' if 'PRIVAD' in gestion_ie.upper() else 'PÚBLICA'
            inst = Institucion(
                codigo_modular=codigo_modular,
                nombre=nombre_ie,
                modalidad=modalidad,
                nivel_modalidad=nivel_institucion_por_modalidad(modalidad),
                gestion=gestion_ie,
                tipo_ie=tipo_ie,
                direccion=(nueva_ie.get('direccion') or '').strip(),
                departamento=dep_ie,
                provincia=prov_ie,
                distrito=dist_ie,
                ugel=(nueva_ie.get('ugel') or f'UGEL {prov_ie}').strip().upper(),
                centro_poblado=dist_ie,
                codigo_local='',
            )
            db.session.add(inst)
            db.session.flush()
            cache_invalidate('instituciones*')

    docente = (data.get('docente_aplicador') or '').strip()
    observacion = (data.get('observacion') or '').strip()
    if len(docente) < 3:
        return jsonify({'error': 'Ingrese el nombre del docente aplicador.'}), 400

    try:
        matriculados = int(data.get('matriculados'))
        evaluados = int(data.get('evaluados'))
    except (TypeError, ValueError):
        return jsonify({'error': 'Cantidades de estudiantes inválidas.'}), 400

    if evaluados <= 0 or matriculados <= 0 or evaluados > matriculados:
        return jsonify({'error': 'Evaluados debe ser mayor a 0 y menor o igual a matriculados.'}), 400

    if modalidad == 'EBA':
        estructura_textos = (
            obtener_estructura_textos_defecto('lectura', grado, 'EBA')
            if area == 'lectura'
            else None
        )
        num_preguntas = 10
    elif modalidad == 'EBR_SECUNDARIA' and area in ('lectura', 'matematica'):
        estructura_textos = (
            obtener_estructura_textos_defecto('lectura', grado, 'EBR_SECUNDARIA')
            if area == 'lectura'
            else None
        )
        num_preguntas = preguntas_por_defecto(area, grado, 'EBR_SECUNDARIA')
    else:
        estructura_textos = data.get('estructura_textos')
        if area == 'lectura':
            if not estructura_textos:
                estructura_textos = obtener_estructura_textos_defecto('lectura', grado, modalidad)
            num_preguntas = sum(int(t.get('num_preguntas', 5)) for t in estructura_textos)
        elif area == 'escritura':
            estructura_textos = None
            num_preguntas = max(1, min(30, int(data.get('num_preguntas') or 6)))
        else:
            estructura_textos = None
            num_preguntas = max(
                1,
                min(60, int(data.get('num_preguntas') or preguntas_por_defecto('matematica', grado, modalidad))),
            )

    mapa_final = (
        sanitizar_mapa_preguntas(data.get('mapa_preguntas'), modalidad, area)
        if modalidad == 'EBR_SECUNDARIA' and area == 'escritura'
        else None
    )

    nueva = Evaluacion(
        usuario_id=int(get_jwt_identity()),
        modalidad=modalidad,
        codigo_modular=codigo_modular,
        grado=grado,
        seccion=seccion,
        area=area,
        usa_parcial=True,
        matriculados=matriculados,
        evaluados=evaluados,
        docente_aplicador=docente,
        observacion=observacion,
        num_preguntas=num_preguntas,
        estructura_textos=estructura_textos,
        mapa_preguntas=mapa_final,
        estado='borrador',
    )
    db.session.add(nueva)
    db.session.flush()
    nueva.resumen_cache = calcular_resumen_evaluacion(nueva, estudiantes_override=[])
    db.session.commit()
    return jsonify(nueva.to_dict(include_estudiantes=True)), 201


@eval_bp.put('/<int:eval_id>')
@jwt_required()
def actualizar_evaluacion(eval_id):
    ev = (
        Evaluacion.query.options(
            selectinload(Evaluacion.estudiantes).selectinload(Estudiante.respuestas)
        )
        .filter_by(id=eval_id)
        .first()
    )
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _verificar_acceso_evaluacion(ev, solo_lectura=False)
    if not ok:
        return err

    claims = get_jwt()
    mod_ev = ev.modalidad or 'EBA'
    data = request.get_json(silent=True) or {}

    if data.get('area') and data['area'] != ev.area:
        if len(ev.estudiantes) > 0:
            return jsonify({
                'error': f'No puede cambiar el área cuando ya existen {len(ev.estudiantes)} estudiantes registrados.'
            }), 400
        nueva_area = str(data['area']).strip()
        if nueva_area not in areas_por_modalidad(mod_ev):
            return jsonify({
                'error': f"Área no válida para {MODALIDAD_CONFIG[mod_ev]['nombre']}."
            }), 400
        if claims.get('rol') == 'docente' and claims.get('area'):
            area_usr = claims.get('area')
            area_ok = (
                nueva_area in ('lectura', 'escritura')
                if area_usr == 'comunicacion'
                else nueva_area == area_usr
            )
            if not area_ok:
                return jsonify({'error': 'El área no corresponde a su especialidad docente.'}), 403
        ev.area = nueva_area
        ev.estructura_textos = obtener_estructura_textos_defecto(ev.area, ev.grado, mod_ev)
        if ev.area == 'lectura' and ev.estructura_textos:
            ev.num_preguntas = sum(int(t.get('num_preguntas', 5)) for t in ev.estructura_textos)
        else:
            ev.num_preguntas = preguntas_por_defecto(ev.area, ev.grado, mod_ev)
        ev.mapa_preguntas = None

    if 'grado' in data and data['grado']:
        grado_nuevo = str(data['grado']).strip().upper()
        if grado_nuevo not in grados_por_modalidad(mod_ev):
            return jsonify({
                'error': f"Grado no válido para {MODALIDAD_CONFIG[mod_ev]['nombre']}."
            }), 400
        grado_cambio = grado_nuevo != ev.grado
        ev.grado = grado_nuevo
        if grado_cambio and ev.area == 'lectura' and (
            mod_ev == 'EBA'
            or (len(ev.estudiantes) == 0 and mod_ev == 'EBR_PRIMARIA' and 'estructura_textos' not in data)
        ):
            ev.estructura_textos = obtener_estructura_textos_defecto('lectura', ev.grado, mod_ev)
            ev.num_preguntas = (
                10
                if mod_ev == 'EBA'
                else sum(int(t.get('num_preguntas', 1)) for t in ev.estructura_textos)
            )

    if 'seccion' in data and data['seccion']:
        ev.seccion = str(data['seccion']).strip().upper()
    if 'docente_aplicador' in data and str(data['docente_aplicador']).strip():
        ev.docente_aplicador = str(data['docente_aplicador']).strip()
    if 'observacion' in data:
        ev.observacion = str(data['observacion'] or '').strip()
    ev.usa_parcial = True

    if 'matriculados' in data or 'evaluados' in data:
        mat = int(data.get('matriculados', ev.matriculados))
        eva = int(data.get('evaluados', ev.evaluados))
        if eva <= 0 or mat <= 0 or eva > mat:
            return jsonify({'error': 'Evaluados no puede exceder a matriculados.'}), 400
        if eva < len(ev.estudiantes):
            return jsonify({'error': f'Ya existen {len(ev.estudiantes)} estudiantes registrados.'}), 400
        ev.matriculados = mat
        ev.evaluados = eva

    if mod_ev == 'EBA':
        ev.estructura_textos = (
            obtener_estructura_textos_defecto('lectura', ev.grado, 'EBA')
            if ev.area == 'lectura'
            else None
        )
        ev.num_preguntas = 10
    elif mod_ev == 'EBR_SECUNDARIA' and ev.area in ('lectura', 'matematica'):
        ev.estructura_textos = (
            obtener_estructura_textos_defecto('lectura', ev.grado, 'EBR_SECUNDARIA')
            if ev.area == 'lectura'
            else None
        )
        ev.num_preguntas = preguntas_por_defecto(ev.area, ev.grado, 'EBR_SECUNDARIA')
    elif 'estructura_textos' in data and ev.area == 'lectura':
        ev.estructura_textos = data['estructura_textos']
        ev.num_preguntas = sum(int(t.get('num_preguntas', 5)) for t in ev.estructura_textos)
    elif 'num_preguntas' in data and ev.area != 'lectura':
        ev.num_preguntas = max(1, min(60, int(data['num_preguntas'])))

    if mod_ev != 'EBR_SECUNDARIA' or ev.area in ('lectura', 'matematica'):
        ev.mapa_preguntas = None
    elif 'mapa_preguntas' in data:
        ev.mapa_preguntas = sanitizar_mapa_preguntas(
            data['mapa_preguntas'], mod_ev, ev.area
        )

    recalcular_y_guardar_resumen(ev, estudiantes_override=ev.estudiantes)
    db.session.commit()
    return jsonify(ev.to_dict(include_estudiantes=True)), 200


@eval_bp.delete('/<int:eval_id>')
@jwt_required()
def eliminar_evaluacion(eval_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _verificar_acceso_evaluacion(ev, solo_lectura=False)
    if not ok:
        return err

    _borrar_pdf_anterior(ev)
    db.session.delete(ev)
    db.session.commit()
    return jsonify({'ok': True}), 200


@eval_bp.get('/<int:eval_id>/resumen')
@jwt_required()
def resumen_evaluacion(eval_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _verificar_acceso_evaluacion(ev, solo_lectura=True)
    if not ok:
        return err

    resumen, modificado = obtener_o_calcular_resumen(ev)
    if modificado:
        db.session.commit()
    return jsonify(resumen), 200


def _ruta_segura_pdf(nombre_interno):
    base_dir = os.path.realpath(current_app.config['UPLOAD_FOLDER'])
    destino = os.path.realpath(os.path.join(base_dir, nombre_interno))
    if not destino.startswith(base_dir + os.sep):
        raise ValueError('Ruta de archivo inválida.')
    return destino


def _borrar_pdf_local(ev):
    if ev.pdf_url and ev.pdf_url.startswith('local://'):
        nombre_interno = ev.pdf_url.replace('local://', '', 1)
        try:
            ruta = _ruta_segura_pdf(nombre_interno)
            if os.path.exists(ruta):
                os.remove(ruta)
        except ValueError:
            pass


def _firmar_cloudinary(params: dict, api_secret: str) -> str:
    pares = '&'.join(f"{k}={params[k]}" for k in sorted(params.keys()))
    return hashlib.sha1(f"{pares}{api_secret}".encode('utf-8')).hexdigest()


def _borrar_pdf_cloudinary(ev):
    if not ev.pdf_url or 'res.cloudinary.com' not in ev.pdf_url:
        return
    cloud_name = current_app.config.get('CLOUDINARY_CLOUD_NAME', '')
    api_key = current_app.config.get('CLOUDINARY_API_KEY', '')
    api_secret = current_app.config.get('CLOUDINARY_API_SECRET', '')
    if not (cloud_name and api_key and api_secret):
        return

    m = re.search(r'/raw/upload/(?:v\d+/)?(.+?)(?:\?.*)?$', ev.pdf_url)
    if not m:
        return
    public_id = unquote(m.group(1))
    timestamp = int(time.time())
    signature = _firmar_cloudinary(
        {'public_id': public_id, 'timestamp': timestamp},
        api_secret,
    )
    try:
        requests.post(
            f"https://api.cloudinary.com/v1_1/{cloud_name}/raw/destroy",
            data={
                'public_id': public_id,
                'timestamp': timestamp,
                'api_key': api_key,
                'signature': signature,
            },
            timeout=10,
        )
    except requests.RequestException:
        pass


def _borrar_pdf_anterior(ev):
    _borrar_pdf_local(ev)
    _borrar_pdf_cloudinary(ev)


@eval_bp.post('/<int:eval_id>/pdf')
@jwt_required()
def subir_pdf(eval_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _verificar_acceso_evaluacion(ev, solo_lectura=False)
    if not ok:
        return err

    archivo = request.files.get('archivo')
    if not archivo or not archivo.filename:
        return jsonify({'error': 'Seleccione un archivo PDF.'}), 400

    if not archivo.filename.lower().endswith('.pdf'):
        return jsonify({'error': 'Solo se permiten archivos con extensión .pdf.'}), 400

    contenido = archivo.read()
    max_bytes = current_app.config['MAX_PDF_MB'] * 1024 * 1024
    if len(contenido) > max_bytes:
        return jsonify({'error': 'El archivo supera el tamaño máximo de 10 MB.'}), 400
    if not contenido.startswith(b'%PDF-'):
        return jsonify({'error': 'El archivo no tiene una cabecera PDF válida.'}), 400

    storage_mode = current_app.config['PDF_STORAGE_MODE']
    nombre_seguro = f"{uuid.uuid4().hex}.pdf"

    if storage_mode == 'cloudinary':
        cloud_name = current_app.config['CLOUDINARY_CLOUD_NAME']
        api_key = current_app.config['CLOUDINARY_API_KEY']
        api_secret = current_app.config['CLOUDINARY_API_SECRET']
        folder = current_app.config['CLOUDINARY_FOLDER']
        if not (cloud_name and api_key and api_secret):
            return jsonify({
                'error': 'Faltan variables de Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).'
            }), 500

        timestamp = int(time.time())
        params_firma = {
            'folder': folder,
            'public_id': nombre_seguro,
            'timestamp': timestamp,
        }
        signature = _firmar_cloudinary(params_firma, api_secret)

        try:
            resp = requests.post(
                f"https://api.cloudinary.com/v1_1/{cloud_name}/raw/upload",
                data={
                    'api_key': api_key,
                    'timestamp': timestamp,
                    'folder': folder,
                    'public_id': nombre_seguro,
                    'signature': signature,
                },
                files={'file': (nombre_seguro, contenido, 'application/pdf')},
                timeout=30,
            )
        except requests.RequestException:
            return jsonify({'error': 'No se pudo conectar con Cloudinary para subir el PDF.'}), 502

        if resp.status_code not in (200, 201):
            return jsonify({'error': 'Error al subir PDF a Cloudinary. Verifique sus credenciales y permita entrega de PDF en Security.'}), 502

        data_cloud = resp.json()
        secure_url = data_cloud.get('secure_url') or data_cloud.get('url')
        if not secure_url:
            return jsonify({'error': 'Cloudinary no devolvió una URL válida.'}), 502

        _borrar_pdf_anterior(ev)
        ev.pdf_url = secure_url
    elif storage_mode == 'supabase':
        if not (current_app.config['SUPABASE_URL'] and current_app.config['SUPABASE_SERVICE_KEY']):
            return jsonify({'error': 'Faltan variables de Supabase Storage.'}), 500
        bucket = current_app.config['SUPABASE_BUCKET']
        url_upload = f"{current_app.config['SUPABASE_URL'].rstrip('/')}/storage/v1/object/{bucket}/{nombre_seguro}"
        resp = requests.post(
            url_upload,
            headers={
                'Authorization': f"Bearer {current_app.config['SUPABASE_SERVICE_KEY']}",
                'Content-Type': 'application/pdf',
            },
            data=contenido,
            timeout=20,
        )
        if resp.status_code not in (200, 201):
            return jsonify({'error': 'Error al subir PDF a Supabase Storage.'}), 502
        _borrar_pdf_anterior(ev)
        ev.pdf_url = f"{current_app.config['SUPABASE_URL'].rstrip('/')}/storage/v1/object/public/{bucket}/{nombre_seguro}"
    else:
        _borrar_pdf_anterior(ev)
        ruta_destino = _ruta_segura_pdf(nombre_seguro)
        with open(ruta_destino, 'wb') as f:
            f.write(contenido)
        ev.pdf_url = f"local://{nombre_seguro}"

    ev.pdf_nombre = os.path.basename(archivo.filename)[:255]
    ev.pdf_tamano = len(contenido)
    ev.pdf_actualizado_en = datetime.now(timezone.utc).replace(tzinfo=None)
    db.session.commit()

    return jsonify(ev.to_dict(include_estudiantes=True)), 200


@eval_bp.get('/<int:eval_id>/pdf')
@jwt_required()
def descargar_pdf(eval_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev or not ev.pdf_url:
        return jsonify({'error': 'No hay archivo PDF adjunto.'}), 404

    ok, err = _verificar_acceso_evaluacion(ev, solo_lectura=True)
    if not ok:
        return err

    if ev.pdf_url.startswith('local://'):
        nombre_interno = ev.pdf_url.replace('local://', '', 1)
        ruta = _ruta_segura_pdf(nombre_interno)
        if not os.path.exists(ruta):
            return jsonify({'error': 'Archivo PDF no encontrado en almacenamiento.'}), 404
        return send_file(
            ruta,
            mimetype='application/pdf',
            as_attachment=False,
            download_name=ev.pdf_nombre or 'modelo_evaluacion.pdf',
        )

    return jsonify({'pdf_url': ev.pdf_url, 'pdf_nombre': ev.pdf_nombre}), 200


@eval_bp.delete('/<int:eval_id>/pdf')
@jwt_required()
def eliminar_pdf(eval_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _verificar_acceso_evaluacion(ev, solo_lectura=False)
    if not ok:
        return err

    _borrar_pdf_anterior(ev)
    ev.pdf_url = None
    ev.pdf_nombre = None
    ev.pdf_tamano = None
    ev.pdf_actualizado_en = None
    db.session.commit()
    return jsonify(ev.to_dict(include_estudiantes=True)), 200
