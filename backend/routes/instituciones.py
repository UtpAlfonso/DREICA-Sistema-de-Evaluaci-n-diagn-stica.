from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required
from extensions import db
from models import Institucion
from utils_resumen import MODALIDADES_LISTA, buscar_institucion_oficial, cache_get

inst_bp = Blueprint('instituciones', __name__)


@inst_bp.get('')
@jwt_required()
def listar_instituciones():
    claims = get_jwt()
    rol = claims.get('rol')

    if rol == 'directivo':
        lista = Institucion.query.filter_by(
            codigo_modular=claims.get('codigo_modular')
        ).all()
        return jsonify([i.to_dict() for i in lista]), 200

    if rol == 'ugel':
        mod = claims.get('modalidad')
        ugel_asig = (claims.get('ugel_asignada') or 'TODAS').strip().upper()
        if mod:
            lista = cache_get(
                f'instituciones:{mod}',
                lambda: [
                    i.to_dict()
                    for i in Institucion.query.filter_by(modalidad=mod)
                    .order_by(Institucion.nombre.asc())
                    .all()
                ],
            )
        else:
            lista = cache_get(
                'instituciones:ALL',
                lambda: [
                    i.to_dict()
                    for i in Institucion.query.order_by(Institucion.nombre.asc()).all()
                ],
            )
        if ugel_asig and ugel_asig != 'TODAS':
            lista = [i for i in lista if (i.get('ugel') or '').strip().upper() == ugel_asig]
        return jsonify(lista), 200

    mod_param = (request.args.get('modalidad') or '').strip()
    if mod_param in MODALIDADES_LISTA:
        lista = cache_get(
            f'instituciones:{mod_param}',
            lambda: [
                i.to_dict()
                for i in Institucion.query.filter_by(modalidad=mod_param)
                .order_by(Institucion.nombre.asc())
                .all()
            ],
        )
        return jsonify(lista), 200

    lista = cache_get(
        'instituciones:ALL',
        lambda: [
            i.to_dict()
            for i in Institucion.query.order_by(Institucion.nombre.asc()).all()
        ],
    )
    return jsonify(lista), 200


@inst_bp.get('/<string:codigo>')
def obtener_institucion(codigo):
    limpio = codigo.strip()
    if len(limpio) != 7 or not limpio.isdigit():
        return jsonify({'error': 'El código modular debe tener 7 dígitos.'}), 400

    oficial = buscar_institucion_oficial(limpio)
    inst = db.session.get(Institucion, limpio)
    if inst:
        data = inst.to_dict()
        if oficial:
            data['estado'] = oficial.get('estado') or 'Activo'
            data['forma_atencion'] = oficial.get('forma_atencion') or ''
            if oficial.get('nivel_modalidad'):
                data['nivel_modalidad'] = oficial['nivel_modalidad']
        return jsonify(data), 200

    if oficial:
        return jsonify(oficial), 200

    return jsonify({'error': 'Código no encontrado, contacte a la UGEL'}), 404
