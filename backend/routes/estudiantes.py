from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from sqlalchemy import func
from sqlalchemy.orm import selectinload
from extensions import db
from models import Estudiante, Evaluacion, Respuesta
from utils_resumen import normalizar_valor_area, recalcular_y_guardar_resumen

est_bp = Blueprint('estudiantes', __name__)

VALORES_VALIDOS = {'A', 'P', 'I', 'O'}


def _validar_dueno(ev):
    claims = get_jwt()
    rol = claims.get('rol')
    if rol == 'ugel':
        return False, (jsonify({'error': 'El perfil UGEL es de solo lectura.'}), 403)
    if rol == 'directivo':
        if ev.codigo_modular != claims.get('codigo_modular'):
            return False, (jsonify({'error': 'Solo puede editar fichas de su propia I.E.'}), 403)
        if claims.get('modalidad') and (ev.modalidad or 'EBA') != claims.get('modalidad'):
            return False, (jsonify({'error': 'Esta ficha pertenece a otra modalidad.'}), 403)
    if rol == 'docente' and ev.usuario_id != int(get_jwt_identity()):
        return False, (jsonify({'error': 'Sin permisos sobre esta ficha.'}), 403)
    return True, None


@est_bp.post('/<int:eval_id>/estudiantes')
@jwt_required()
def crear_estudiante(eval_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _validar_dueno(ev)
    if not ok:
        return err

    total_actual = (
        db.session.query(func.count(Estudiante.id))
        .filter(Estudiante.evaluacion_id == ev.id)
        .scalar()
        or 0
    )
    if total_actual >= ev.evaluados:
        return jsonify({
            'error': f'No puede superar la cantidad de evaluados declarada ({ev.evaluados}).'
        }), 400

    data = request.get_json(silent=True) or {}
    nombre = (data.get('apellidos_nombres') or '').strip().upper()
    if len(nombre) < 2:
        return jsonify({'error': 'Ingrese nombre, código o iniciales del estudiante.'}), 400

    est = Estudiante(
        evaluacion_id=ev.id,
        orden=total_actual + 1,
        apellidos_nombres=nombre,
    )
    db.session.add(est)
    db.session.flush()

    respuestas = data.get('respuestas') or {}
    nuevas_resp = [
        {
            'estudiante_id': est.id,
            'pregunta_codigo': str(preg_cod)[:30],
            'valor': normalizar_valor_area(ev.area, val),
        }
        for preg_cod, val in respuestas.items()
        if val in VALORES_VALIDOS
    ]
    if nuevas_resp:
        db.session.bulk_insert_mappings(Respuesta, nuevas_resp)
        db.session.flush()

    db.session.expire(est, ['respuestas'])
    db.session.expire(ev, ['estudiantes'])
    recalcular_y_guardar_resumen(ev)
    db.session.commit()
    return jsonify(est.to_dict()), 201


@est_bp.put('/<int:eval_id>/estudiantes/<int:est_id>')
@jwt_required()
def actualizar_estudiante(eval_id, est_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _validar_dueno(ev)
    if not ok:
        return err

    est = db.session.get(Estudiante, est_id)
    if not est or est.evaluacion_id != ev.id:
        return jsonify({'error': 'Estudiante no encontrado.'}), 404

    data = request.get_json(silent=True) or {}
    if 'apellidos_nombres' in data:
        nombre = (data.get('apellidos_nombres') or '').strip().upper()
        if len(nombre) < 2:
            return jsonify({'error': 'Nombre inválido.'}), 400
        est.apellidos_nombres = nombre

    if 'respuestas' in data and isinstance(data['respuestas'], dict):
        Respuesta.query.filter_by(estudiante_id=est.id).delete(synchronize_session=False)
        nuevas_resp = [
            {
                'estudiante_id': est.id,
                'pregunta_codigo': str(preg_cod)[:30],
                'valor': normalizar_valor_area(ev.area, val),
            }
            for preg_cod, val in data['respuestas'].items()
            if val in VALORES_VALIDOS
        ]
        if nuevas_resp:
            db.session.bulk_insert_mappings(Respuesta, nuevas_resp)
        db.session.flush()
        db.session.expire(est, ['respuestas'])

    db.session.expire(ev, ['estudiantes'])
    recalcular_y_guardar_resumen(ev)
    db.session.commit()
    return jsonify(est.to_dict()), 200


@est_bp.put('/<int:eval_id>/estudiantes/lote')
@jwt_required()
def actualizar_lote(eval_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _validar_dueno(ev)
    if not ok:
        return err

    data = request.get_json(silent=True) or {}
    lista = data.get('estudiantes') or []
    if len(lista) > ev.evaluados:
        return jsonify({
            'error': f'Cantidad supera evaluados declarados ({ev.evaluados}).'
        }), 400

    existentes = {
        e.id: e
        for e in Estudiante.query.filter_by(evaluacion_id=ev.id).all()
    }
    ids_con_respuestas = []
    nuevas_respuestas = []

    for item in lista:
        est = existentes.get(item.get('id'))
        if not est:
            continue
        if 'apellidos_nombres' in item and item['apellidos_nombres']:
            est.apellidos_nombres = str(item['apellidos_nombres']).strip().upper()
        if isinstance(item.get('respuestas'), dict):
            ids_con_respuestas.append(est.id)
            for preg_cod, val in item['respuestas'].items():
                if val in VALORES_VALIDOS:
                    nuevas_respuestas.append({
                        'estudiante_id': est.id,
                        'pregunta_codigo': str(preg_cod)[:30],
                        'valor': normalizar_valor_area(ev.area, val),
                    })

    if ids_con_respuestas:
        Respuesta.query.filter(
            Respuesta.estudiante_id.in_(ids_con_respuestas)
        ).delete(synchronize_session=False)
    if nuevas_respuestas:
        db.session.bulk_insert_mappings(Respuesta, nuevas_respuestas)

    db.session.flush()
    for est in existentes.values():
        db.session.expire(est, ['respuestas'])
    db.session.expire(ev, ['estudiantes'])

    estudiantes_frescos = (
        Estudiante.query.options(selectinload(Estudiante.respuestas))
        .filter_by(evaluacion_id=ev.id)
        .order_by(Estudiante.orden.asc())
        .all()
    )
    recalcular_y_guardar_resumen(ev, estudiantes_override=estudiantes_frescos)
    db.session.commit()
    return jsonify([e.to_dict() for e in estudiantes_frescos]), 200


@est_bp.delete('/<int:eval_id>/estudiantes/<int:est_id>')
@jwt_required()
def eliminar_estudiante(eval_id, est_id):
    ev = db.session.get(Evaluacion, eval_id)
    if not ev:
        return jsonify({'error': 'Evaluación no encontrada.'}), 404

    ok, err = _validar_dueno(ev)
    if not ok:
        return err

    est = db.session.get(Estudiante, est_id)
    if not est or est.evaluacion_id != ev.id:
        return jsonify({'error': 'Estudiante no encontrado.'}), 404

    db.session.delete(est)
    db.session.flush()

    restantes = (
        Estudiante.query.options(selectinload(Estudiante.respuestas))
        .filter_by(evaluacion_id=ev.id)
        .order_by(Estudiante.orden.asc())
        .all()
    )
    for idx, s in enumerate(restantes, start=1):
        s.orden = idx

    db.session.expire(ev, ['estudiantes'])
    recalcular_y_guardar_resumen(ev, estudiantes_override=restantes)
    db.session.commit()
    return jsonify({'ok': True}), 200
