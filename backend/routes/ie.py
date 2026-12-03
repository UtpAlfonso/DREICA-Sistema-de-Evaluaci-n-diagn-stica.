from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from extensions import db
from models import Evaluacion, FichaIE, Institucion
from utils_resumen import (
    areas_por_modalidad,
    consolidar_bloques,
    grados_por_modalidad,
    obtener_competencias_cacheadas,
    obtener_config_niveles_cacheados,
    obtener_o_calcular_resumen,
    parse_modalidad,
)

ie_bp = Blueprint('ie', __name__)


def _validar_acceso_ie(codigo, solo_lectura=False):
    claims = get_jwt()
    rol = claims.get('rol')
    if rol == 'docente':
        return False, (jsonify({'error': 'Acceso restringido a Directivo, UGEL o Admin.'}), 403)
    if rol == 'directivo' and claims.get('codigo_modular') != codigo:
        return False, (jsonify({'error': 'Solo puede acceder a los datos de su propia I.E.'}), 403)
    if not solo_lectura and rol == 'ugel':
        return False, (jsonify({'error': 'El perfil UGEL es de solo lectura.'}), 403)
    if rol == 'ugel':
        inst = db.session.get(Institucion, codigo)
        if inst:
            if claims.get('modalidad') and (inst.modalidad or 'EBA') != claims.get('modalidad'):
                return False, (jsonify({'error': 'Esta institución pertenece a otra modalidad.'}), 403)
            ugel_asig = (claims.get('ugel_asignada') or 'TODAS').strip().upper()
            if ugel_asig and ugel_asig != 'TODAS' and (inst.ugel or '').strip().upper() != ugel_asig:
                return False, (jsonify({'error': f'Esta institución pertenece a otra jurisdicción ({inst.ugel}).'}), 403)
    return True, None


def _resolver_modalidad_ie(inst):
    claims = get_jwt()
    rol = claims.get('rol')
    if rol in ('ugel', 'directivo') and claims.get('modalidad'):
        return parse_modalidad(claims.get('modalidad'))
    return parse_modalidad(
        request.args.get('modalidad') or (inst.modalidad if inst else None) or claims.get('modalidad'),
        'EBA',
    )


@ie_bp.get('/<string:codigo>/ficha')
@jwt_required()
def obtener_ficha_ie(codigo):
    ok, err = _validar_acceso_ie(codigo, solo_lectura=True)
    if not ok:
        return err

    inst = db.session.get(Institucion, codigo)
    if not inst:
        return jsonify({'error': 'Institución no encontrada.'}), 404

    filas = FichaIE.query.filter_by(codigo_modular=codigo).all()
    return jsonify({
        'institucion': inst.to_dict(),
        'fichas_grado': [f.to_dict() for f in filas],
    }), 200


@ie_bp.put('/<string:codigo>/ficha')
@jwt_required()
def guardar_ficha_ie(codigo):
    ok, err = _validar_acceso_ie(codigo, solo_lectura=False)
    if not ok:
        return err

    inst = db.session.get(Institucion, codigo)
    if not inst:
        return jsonify({'error': 'Institución no encontrada.'}), 404

    modalidad = _resolver_modalidad_ie(inst)
    grados_validos = grados_por_modalidad(modalidad)
    data = request.get_json(silent=True) or {}
    filas = data.get('fichas_grado') or []
    director_nombre = (data.get('director_nombre') or '').strip()
    observacion = (data.get('observacion') or '').strip()
    user_id = int(get_jwt_identity())

    FichaIE.query.filter_by(codigo_modular=codigo, modalidad=modalidad).delete()
    for f in filas:
        grado = str(f.get('grado', '')).upper()
        if grado not in grados_validos:
            continue
        db.session.add(
            FichaIE(
                modalidad=modalidad,
                codigo_modular=codigo,
                usuario_id=user_id,
                grado=grado,
                secciones=max(0, int(f.get('secciones') or 0)),
                matriculados=max(0, int(f.get('matriculados') or 0)),
                evaluados=max(0, int(f.get('evaluados') or 0)),
                director_nombre=director_nombre or str(f.get('director_nombre') or ''),
                observacion=observacion or str(f.get('observacion') or ''),
                estado='enviado' if f.get('estado') == 'enviado' else 'borrador',
            )
        )

    db.session.commit()
    nuevas = FichaIE.query.filter_by(codigo_modular=codigo, modalidad=modalidad).all()
    return jsonify({'ok': True, 'fichas_grado': [f.to_dict() for f in nuevas]}), 200


def _build_consolidado_ie(codigo):
    inst = db.session.get(Institucion, codigo)
    modalidad = _resolver_modalidad_ie(inst)
    areas_permitidas = areas_por_modalidad(modalidad)

    evals = (
        Evaluacion.query.filter_by(codigo_modular=codigo, modalidad=modalidad)
        .filter(Evaluacion.area.in_(areas_permitidas))
        .order_by(Evaluacion.grado.asc(), Evaluacion.area.asc())
        .all()
    )

    config_niveles = obtener_config_niveles_cacheados()
    competencias = obtener_competencias_cacheadas()

    items = []
    hubo_cambios = False
    for ev in evals:
        resumen, modificado = obtener_o_calcular_resumen(
            ev, config_niveles, competencias
        )
        if modificado:
            hubo_cambios = True
        items.append({
            'evaluacion': ev.to_dict(include_estudiantes=False),
            'institucion': inst.to_dict() if inst else None,
            'resumen': resumen,
        })

    if hubo_cambios:
        db.session.commit()

    bloques = consolidar_bloques(items, competencias, modalidad)
    fichas_ie = [
        f.to_dict()
        for f in FichaIE.query.filter_by(codigo_modular=codigo, modalidad=modalidad).all()
    ]
    return inst, modalidad, items, bloques, fichas_ie


@ie_bp.get('/<string:codigo>/consolidado')
@jwt_required()
def obtener_consolidado_ie(codigo):
    ok, err = _validar_acceso_ie(codigo, solo_lectura=True)
    if not ok:
        return err

    inst, modalidad, items, bloques, fichas_ie = _build_consolidado_ie(codigo)
    if not inst:
        return jsonify({'error': 'Institución no encontrada.'}), 404

    return jsonify({
        'institucion': inst.to_dict(),
        'modalidad': modalidad,
        'items': items,
        'bloques': bloques,
        'fichas_ie': fichas_ie,
    }), 200


@ie_bp.get('/<string:codigo>/graficos')
@jwt_required()
def obtener_graficos_ie(codigo):
    ok, err = _validar_acceso_ie(codigo, solo_lectura=True)
    if not ok:
        return err

    inst, modalidad, items, bloques, _ = _build_consolidado_ie(codigo)
    if not inst:
        return jsonify({'error': 'Institución no encontrada.'}), 404

    return jsonify({
        'modalidad': modalidad,
        'bloques': bloques,
        'total_fichas': len(items),
    }), 200


@ie_bp.post('/<string:codigo>/enviar')
@jwt_required()
def enviar_consolidado_ie(codigo):
    ok, err = _validar_acceso_ie(codigo, solo_lectura=False)
    if not ok:
        return err

    inst = db.session.get(Institucion, codigo)
    modalidad = _resolver_modalidad_ie(inst)

    Evaluacion.query.filter_by(codigo_modular=codigo, modalidad=modalidad).update(
        {'estado': 'enviado'}
    )
    FichaIE.query.filter_by(codigo_modular=codigo, modalidad=modalidad).update(
        {'estado': 'enviado'}
    )
    db.session.commit()
    return jsonify({'ok': True, 'estado': 'enviado'}), 200
