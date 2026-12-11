import os
import bcrypt
from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token
from extensions import db
from models import Institucion, Usuario
from utils_resumen import (
    MODALIDAD_CONFIG,
    areas_registro_por_modalidad,
    buscar_institucion_oficial,
    cache_invalidate,
    nivel_institucion_por_modalidad,
    normalizar_ugel,
    parse_modalidad,
)

auth_bp = Blueprint('auth', __name__)


def _emitir_token(usuario: Usuario) -> str:
    return create_access_token(
        identity=str(usuario.id),
        additional_claims={
            'rol': usuario.rol,
            'modalidad': usuario.modalidad,
            'codigo_modular': usuario.codigo_modular,
            'area': usuario.area,
            'ugel_asignada': usuario.ugel_asignada,
        },
    )


@auth_bp.post('/registro')
def registro():
    data = request.get_json(silent=True) or {}
    nombre = (data.get('nombre') or '').strip()
    correo = (data.get('correo') or '').strip().lower()
    password = data.get('password') or ''
    rol_raw = (data.get('rol') or 'docente').strip().lower()
    rol = rol_raw if rol_raw in ('docente', 'directivo', 'ugel') else 'docente'
    modalidad = parse_modalidad(data.get('modalidad'), 'EBA')
    areas_permitidas = areas_registro_por_modalidad(modalidad)
    codigo_modular = (data.get('codigo_modular') or '').strip() if rol != 'ugel' else None
    area = (data.get('area') or areas_permitidas[0]) if rol == 'docente' else None
    ugel_asignada = (
        normalizar_ugel(data.get('ugel_asignada'), permitir_todas=False)
        if rol == 'ugel'
        else None
    )

    if len(nombre) < 3:
        return jsonify({'error': 'Ingrese sus apellidos y nombres completos.'}), 400
    if '@' not in correo or '.' not in correo:
        return jsonify({'error': 'Ingrese un correo electrónico válido.'}), 400
    if len(password) < 6:
        return jsonify({'error': 'La contraseña debe tener al menos 6 caracteres.'}), 400

    if rol != 'ugel':
        if not codigo_modular or len(codigo_modular) != 7 or not codigo_modular.isdigit():
            return jsonify({'error': 'Ingrese un código modular válido de 7 dígitos.'}), 400

        if not db.session.get(Institucion, codigo_modular):
            oficial = buscar_institucion_oficial(codigo_modular)
            if oficial:
                mod_ie = parse_modalidad(oficial.get('modalidad'), modalidad)
                db.session.add(
                    Institucion(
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
                )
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
                        'error': 'Código modular nuevo: complete Nombre de I.E., Departamento, Provincia y Distrito.'
                    }), 400
                gestion_ie = (nueva_ie.get('gestion') or 'Pública - Sector Educación').strip()
                tipo_ie = 'PRIVADA' if 'PRIVAD' in gestion_ie.upper() else 'PÚBLICA'
                db.session.add(
                    Institucion(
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
                )
                db.session.flush()
                cache_invalidate('instituciones*')

    if rol == 'docente' and area not in areas_permitidas:
        return jsonify({
            'error': f"Área no permitida para la modalidad {MODALIDAD_CONFIG[modalidad]['nombre']}."
        }), 400
    if Usuario.query.filter_by(correo=correo).first():
        return jsonify({'error': 'Ya existe una cuenta registrada con este correo.'}), 409

    pw_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    nuevo = Usuario(
        nombre=nombre,
        correo=correo,
        password_hash=pw_hash,
        rol=rol,
        modalidad=modalidad,
        codigo_modular=codigo_modular,
        area=area,
        ugel_asignada=ugel_asignada,
    )
    db.session.add(nuevo)
    db.session.commit()

    return jsonify({'access_token': _emitir_token(nuevo), 'usuario': nuevo.to_dict()}), 201


@auth_bp.post('/login')
def login():
    data = request.get_json(silent=True) or {}
    correo = (data.get('correo') or '').strip().lower()
    password = data.get('password') or ''
    modalidad_solicitada = (
        parse_modalidad(data.get('modalidad'), 'EBA') if data.get('modalidad') else None
    )

    if not correo or not password:
        return jsonify({'error': 'Complete correo y contraseña.'}), 400

    usuario = Usuario.query.filter_by(correo=correo).first()
    if not usuario or not bcrypt.checkpw(
        password.encode('utf-8'), usuario.password_hash.encode('utf-8')
    ):
        return jsonify({'error': 'Correo o contraseña incorrectos.'}), 401

    if (
        usuario.rol != 'admin'
        and modalidad_solicitada
        and usuario.modalidad
        and usuario.modalidad != modalidad_solicitada
    ):
        return jsonify({
            'error': (
                f"Esta cuenta ({usuario.rol.upper()}) pertenece exclusivamente a "
                f"{MODALIDAD_CONFIG[usuario.modalidad]['nombre']}. "
                "Regrese al selector inicial y elija esa modalidad."
            )
        }), 403

    return jsonify({'access_token': _emitir_token(usuario), 'usuario': usuario.to_dict()}), 200


@auth_bp.post('/demo')
def demo_login():
    if os.environ.get('ALLOW_DEMO_AUTH', 'false').lower() != 'true':
        return jsonify({'error': 'Acceso rápido deshabilitado en producción.'}), 403
    data = request.get_json(silent=True) or {}
    usuario_id = data.get('usuario_id')
    usuario = db.session.get(Usuario, usuario_id)
    if not usuario:
        return jsonify({'error': 'Usuario de demostración no encontrado.'}), 404
    return jsonify({'access_token': _emitir_token(usuario), 'usuario': usuario.to_dict()}), 200
