import bcrypt
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required
from extensions import db
from models import (
    Competencia,
    ConfigNivel,
    Evaluacion,
    Institucion,
    PlantillaPregunta,
    SistemaConfig,
    Usuario,
)
from utils_resumen import (
    cache_get,
    cache_invalidate,
    nivel_institucion_por_modalidad,
    normalizar_config_niveles_items,
    normalizar_ugel,
    parse_modalidad,
)

admin_bp = Blueprint('admin', __name__)


def _solo_admin():
    if get_jwt().get('rol') != 'admin':
        return jsonify({'error': 'Acceso exclusivo para administrador.'}), 403
    return None


@admin_bp.get('/sistema/config')
@jwt_required()
def obtener_sistema_config():
    habilitar = cache_get(
        'sistema_config:habilitar_escritura',
        lambda: (
            (cfg.valor.lower() == 'true')
            if (cfg := db.session.get(SistemaConfig, 'habilitar_escritura'))
            else True
        ),
    )
    return jsonify({'habilitar_escritura': habilitar}), 200


@admin_bp.put('/admin/sistema-config')
@jwt_required()
def actualizar_sistema_config():
    err = _solo_admin()
    if err:
        return err

    data = request.get_json(silent=True) or {}
    if 'habilitar_escritura' in data:
        val = 'true' if bool(data['habilitar_escritura']) else 'false'
        cfg = db.session.get(SistemaConfig, 'habilitar_escritura')
        if not cfg:
            cfg = SistemaConfig(clave='habilitar_escritura', valor=val)
            db.session.add(cfg)
        else:
            cfg.valor = val
        db.session.commit()
        cache_invalidate('sistema_config:habilitar_escritura')

    cfg = db.session.get(SistemaConfig, 'habilitar_escritura')
    return jsonify({
        'habilitar_escritura': (cfg.valor.lower() == 'true') if cfg else True,
    }), 200


@admin_bp.get('/competencias')
@jwt_required()
def listar_competencias():
    from utils_resumen import obtener_competencias_cacheadas

    lista = [
        {
            'id': c.id,
            'modalidad': c.modalidad,
            'area': c.area,
            'orden': c.orden,
            'nombre': c.nombre,
            'descripcion': c.descripcion or '',
        }
        for c in obtener_competencias_cacheadas()
    ]
    return jsonify(lista), 200


@admin_bp.get('/capacidades')
@jwt_required()
def listar_capacidades():
    return jsonify([]), 200


@admin_bp.get('/plantilla-preguntas')
@jwt_required()
def listar_plantilla_preguntas():
    lista = PlantillaPregunta.query.order_by(PlantillaPregunta.id.asc()).all()
    return jsonify([p.to_dict() for p in lista]), 200


@admin_bp.put('/admin/plantilla-preguntas')
@jwt_required()
def actualizar_plantilla_preguntas():
    err = _solo_admin()
    if err:
        return err

    data = request.get_json(silent=True) or {}
    lista = data.get('plantilla')
    if not isinstance(lista, list):
        return jsonify({'error': 'Plantilla inválida.'}), 400

    for item in lista:
        if item.get('modalidad') == 'EBR_SECUNDARIA':
            return jsonify({
                'error': (
                    'En EBR Secundaria, Lectura y Matemática usan matriz oficial fija por grado, '
                    'y Escritura se asigna por criterios en la matriz del docente.'
                )
            }), 400
        reg = db.session.get(PlantillaPregunta, item.get('id'))
        if reg and (reg.modalidad or 'EBA') != 'EBR_SECUNDARIA' and item.get('competencia_id'):
            comp = db.session.get(Competencia, int(item['competencia_id']))
            if comp and comp.area == reg.area:
                reg.competencia_id = comp.id

    db.session.commit()
    return jsonify([
        p.to_dict() for p in PlantillaPregunta.query.order_by(PlantillaPregunta.id.asc()).all()
    ]), 200


@admin_bp.get('/config-niveles')
@jwt_required()
def obtener_config_niveles():
    niveles = cache_get(
        'config_niveles:dict',
        lambda: [
            {
                'id': n.id,
                'area': n.area,
                'nivel': n.nivel,
                'porcentaje_min': n.porcentaje_min,
                'porcentaje_max': n.porcentaje_max,
            }
            for n in normalizar_config_niveles_items(
                ConfigNivel.query.order_by(ConfigNivel.id.asc()).all()
            )
        ],
    )
    return jsonify(niveles), 200


@admin_bp.put('/admin/config-niveles')
@jwt_required()
def actualizar_config_niveles():
    if get_jwt().get('rol') == 'ugel':
        return jsonify({'error': 'El perfil UGEL es de solo lectura.'}), 403

    data = request.get_json(silent=True) or {}
    lista = data.get('niveles') or []
    for item in lista:
        reg = db.session.get(ConfigNivel, item.get('id'))
        if reg:
            pmin = int(item.get('porcentaje_min', reg.porcentaje_min))
            pmax = int(item.get('porcentaje_max', reg.porcentaje_max))
            if pmin > pmax or pmin < 0 or pmax > 10:
                return jsonify({'error': 'Rango de respuestas inválido (0-10).'}), 400
            reg.porcentaje_min = pmin
            reg.porcentaje_max = pmax

    Evaluacion.query.update({Evaluacion.resumen_cache: None})
    db.session.commit()
    cache_invalidate('config_niveles', 'config_niveles:dict')
    return jsonify([
        n.to_dict() for n in ConfigNivel.query.order_by(ConfigNivel.id.asc()).all()
    ]), 200


@admin_bp.post('/admin/instituciones')
@jwt_required()
def crear_institucion():
    err = _solo_admin()
    if err:
        return err

    data = request.get_json(silent=True) or {}
    codigo = (data.get('codigo_modular') or '').strip()
    if len(codigo) != 7 or not codigo.isdigit():
        return jsonify({'error': 'Código modular debe tener 7 dígitos.'}), 400
    if db.session.get(Institucion, codigo):
        return jsonify({'error': 'El código modular ya existe.'}), 409

    modalidad = parse_modalidad(data.get('modalidad'), 'EBA')
    gestion = (data.get('gestion') or 'Pública - Sector Educación').strip()
    tipo_ie = 'PRIVADA' if 'PRIVAD' in gestion.upper() else 'PÚBLICA'

    nueva = Institucion(
        codigo_modular=codigo,
        nombre=(data.get('nombre') or '').strip().upper(),
        modalidad=modalidad,
        nivel_modalidad=nivel_institucion_por_modalidad(modalidad),
        gestion=gestion,
        tipo_ie=tipo_ie,
        direccion=(data.get('direccion') or '').strip(),
        departamento=(data.get('departamento') or 'ICA').strip().upper(),
        provincia=(data.get('provincia') or 'ICA').strip().upper(),
        distrito=(data.get('distrito') or 'ICA').strip().upper(),
        ugel=(data.get('ugel') or 'UGEL ICA').strip().upper(),
        centro_poblado=(data.get('centro_poblado') or '').strip().upper(),
        codigo_local=(data.get('codigo_local') or '').strip(),
    )
    db.session.add(nueva)
    db.session.commit()
    cache_invalidate('instituciones*')
    return jsonify(nueva.to_dict()), 201


@admin_bp.get('/admin/usuarios')
@jwt_required()
def listar_usuarios():
    err = _solo_admin()
    if err:
        return err
    usuarios = Usuario.query.order_by(Usuario.id.asc()).all()
    return jsonify([u.to_dict() for u in usuarios]), 200


@admin_bp.post('/admin/usuarios')
@jwt_required()
def crear_usuario_ugel():
    err = _solo_admin()
    if err:
        return err

    data = request.get_json(silent=True) or {}
    nombre = (data.get('nombre') or '').strip()
    correo = (data.get('correo') or '').strip().lower()
    password = data.get('password') or ''
    rol = data.get('rol') or 'ugel'
    modalidad_usr = parse_modalidad(data.get('modalidad'), 'EBA')
    ugel_asignada = normalizar_ugel(data.get('ugel_asignada') or 'TODAS', permitir_todas=True)

    if rol not in ('ugel', 'admin', 'docente', 'directivo'):
        return jsonify({'error': 'Rol inválido.'}), 400
    if len(nombre) < 3 or '@' not in correo or len(password) < 6:
        return jsonify({'error': 'Datos de usuario inválidos.'}), 400
    if Usuario.query.filter_by(correo=correo).first():
        return jsonify({'error': 'Correo ya registrado.'}), 409

    pw_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    nuevo = Usuario(
        nombre=nombre,
        correo=correo,
        password_hash=pw_hash,
        rol=rol,
        modalidad=None if rol == 'admin' else modalidad_usr,
        codigo_modular=data.get('codigo_modular') if rol in ('docente', 'directivo') else None,
        area=data.get('area') if rol == 'docente' else None,
        ugel_asignada=ugel_asignada if rol == 'ugel' else None,
    )
    db.session.add(nuevo)
    db.session.commit()
    return jsonify(nuevo.to_dict()), 201
