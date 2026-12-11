import json
import os
import threading
import time
from types import SimpleNamespace
from sqlalchemy.orm import selectinload
from models import Competencia, ConfigNivel, Estudiante

_DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')

with open(os.path.join(_DATA_DIR, 'secundaria_curriculo.json'), 'r', encoding='utf-8') as _f:
    _SECUNDARIA_CURRICULO = json.load(_f)

with open(os.path.join(_DATA_DIR, 'codigos_modulares_oficiales.json'), 'r', encoding='utf-8') as _f:
    _CODIGOS_OFICIALES_LIST = json.load(_f)

_CODIGOS_OFICIALES_MAP = {
    item['codigo_modular']: item for item in _CODIGOS_OFICIALES_LIST
}


def buscar_institucion_oficial(codigo):
    limpio = str(codigo or '').strip()
    item = _CODIGOS_OFICIALES_MAP.get(limpio)
    return dict(item) if item else None


_CACHE_LOCK = threading.RLock()
_CACHE_STORE = {}
_CACHE_DEFAULT_TTL = 120


def cache_get(key, loader, ttl=_CACHE_DEFAULT_TTL):
    now = time.monotonic()
    with _CACHE_LOCK:
        entry = _CACHE_STORE.get(key)
        if entry is not None:
            expires_at, value = entry
            if now < expires_at:
                return value

    value = loader()
    with _CACHE_LOCK:
        _CACHE_STORE[key] = (now + ttl, value)
    return value


def cache_invalidate(*keys):
    with _CACHE_LOCK:
        if not keys:
            _CACHE_STORE.clear()
            return
        for key in keys:
            if key.endswith('*'):
                prefix = key[:-1]
                for existing in list(_CACHE_STORE.keys()):
                    if existing.startswith(prefix):
                        _CACHE_STORE.pop(existing, None)
            else:
                _CACHE_STORE.pop(key, None)

MODALIDADES_LISTA = ('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA')

MODALIDAD_CONFIG = {
    'EBA': {
        'nombre': 'EBA Avanzado (1.º a 4.º Grado)',
        'nombre_corto': 'EBA · 1.º–4.º',
        'grados': ('PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO'),
        'grado_defecto': 'PRIMERO',
        'areas': ('lectura', 'matematica'),
        'nivel_institucion_label': 'Básica Alternativa - Avanzado',
    },
    'EBR_PRIMARIA': {
        'nombre': 'EBR Primaria (2.º, 4.º y 6.º Grado)',
        'nombre_corto': 'EBR Primaria',
        'grados': ('SEGUNDO', 'CUARTO', 'SEXTO'),
        'grado_defecto': 'CUARTO',
        'areas': ('matematica', 'lectura'),
        'nivel_institucion_label': 'Básica Regular - Primaria',
    },
    'EBR_SECUNDARIA': {
        'nombre': 'EBR Secundaria (1.º a 5.º Grado)',
        'nombre_corto': 'EBR Secundaria',
        'grados': ('PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO', 'QUINTO'),
        'grado_defecto': 'PRIMERO',
        'areas': ('matematica', 'lectura', 'escritura'),
        'nivel_institucion_label': 'Básica Regular - Secundaria',
    },
}


def parse_modalidad(valor, fallback='EBA'):
    s = str(valor or '').strip()
    return s if s in MODALIDADES_LISTA else fallback


def grados_por_modalidad(modalidad):
    return MODALIDAD_CONFIG[parse_modalidad(modalidad)]['grados']


def areas_por_modalidad(modalidad):
    return MODALIDAD_CONFIG[parse_modalidad(modalidad)]['areas']


def areas_registro_por_modalidad(modalidad):
    mod = parse_modalidad(modalidad)
    if mod == 'EBR_SECUNDARIA':
        return ('matematica', 'comunicacion')
    return MODALIDAD_CONFIG[mod]['areas']


def nivel_institucion_por_modalidad(modalidad):
    return MODALIDAD_CONFIG[parse_modalidad(modalidad)]['nivel_institucion_label']


UGELES_ICA = (
    'UGEL ICA',
    'UGEL CHINCHA',
    'UGEL PISCO',
    'UGEL NASCA',
    'UGEL PALPA',
)


def normalizar_ugel(valor, permitir_todas=False):
    s = str(valor or '').strip().upper()
    if permitir_todas and s == 'TODAS':
        return 'TODAS'
    if s in UGELES_ICA:
        return s
    for u in UGELES_ICA:
        if u.replace('UGEL ', '') in s:
            return u
    return 'TODAS' if permitir_todas else 'UGEL ICA'


EBR_PRIMARIA_TEXTOS_LECTURA = {
    'SEGUNDO': [
        {'texto_num': 1, 'titulo': 'Manzana', 'num_preguntas': 1},
        {'texto_num': 2, 'titulo': 'María y Teo se lavan las manos', 'num_preguntas': 1},
        {'texto_num': 3, 'titulo': 'Sisi felicita a Omar', 'num_preguntas': 1},
        {'texto_num': 4, 'titulo': 'Carta a Laura', 'num_preguntas': 2},
        {'texto_num': 5, 'titulo': 'Una sorpresa en el recreo', 'num_preguntas': 2},
        {'texto_num': 6, 'titulo': 'Fenómeno El Niño', 'num_preguntas': 3},
    ],
    'CUARTO': [
        {'texto_num': 1, 'titulo': 'La liebre y la tortuga', 'num_preguntas': 4},
        {'texto_num': 2, 'titulo': '¿Libro o celular?', 'num_preguntas': 2},
        {'texto_num': 3, 'titulo': 'Rojo caliente azul frío', 'num_preguntas': 2},
        {'texto_num': 4, 'titulo': 'Aprendamos a montar bicicleta', 'num_preguntas': 2},
    ],
    'SEXTO': [
        {'texto_num': 1, 'titulo': 'Torta de chocolate clásico', 'num_preguntas': 2},
        {'texto_num': 2, 'titulo': 'Sin criaderos no hay dengue', 'num_preguntas': 3},
        {'texto_num': 3, 'titulo': '¿Por qué las aves migratorias vuelan tan lejos?', 'num_preguntas': 3},
        {'texto_num': 4, 'titulo': 'El Papa LEON XIV se despide del Perú.', 'num_preguntas': 2},
    ],
}

EBR_PRIMARIA_COMPETENCIAS_MAP = {
    'SEGUNDO': {
        'matematica': [7, 7, 7, 7, 8, 8, 9, 9, 10, 10],
        'lectura': [1, 1, 1, 1, 2, 1, 2, 2, 2, 2],
    },
    'CUARTO': {
        'matematica': [7, 7, 7, 8, 8, 8, 9, 9, 10, 10],
        'lectura': [2, 1, 2, 1, 2, 2, 1, 2, 2, 3],
    },
    'SEXTO': {
        'matematica': [7, 7, 7, 8, 8, 8, 9, 9, 10, 10],
        'lectura': [2, 1, 1, 2, 1, 1, 1, 2, 2, 2],
    },
}


EBA_TEXTOS_COMUNICACION = {
    'PRIMERO': [
        {'texto_num': 1, 'titulo': 'El esfuerzo que abre caminos', 'num_preguntas': 3},
        {'texto_num': 2, 'titulo': 'Las Líneas de Nasca, un legado en el desierto', 'num_preguntas': 2},
        {'texto_num': 3, 'titulo': 'Mi Perú', 'num_preguntas': 4},
        {'texto_num': 4, 'titulo': 'Producción escrita: carta formal al alcalde', 'num_preguntas': 1},
    ],
    'SEGUNDO': [
        {'texto_num': 1, 'titulo': 'Inclusión financiera', 'num_preguntas': 4},
        {'texto_num': 2, 'titulo': 'Comprensión lectora (Ítems 5–9)', 'num_preguntas': 5},
        {'texto_num': 3, 'titulo': 'Producción escrita: carta formal', 'num_preguntas': 1},
    ],
    'TERCERO': [
        {'texto_num': 1, 'titulo': 'Feria local e identidad', 'num_preguntas': 3},
        {'texto_num': 2, 'titulo': 'Cambio climático y agua en Ica', 'num_preguntas': 4},
        {'texto_num': 3, 'titulo': 'El Perú y su diversidad', 'num_preguntas': 2},
        {'texto_num': 4, 'titulo': 'Producción escrita: carta formal al alcalde', 'num_preguntas': 1},
    ],
    'CUARTO': [
        {'texto_num': 1, 'titulo': 'Fenómeno El Niño y prevención', 'num_preguntas': 3},
        {'texto_num': 2, 'titulo': 'Comprensión lectora (Ítems 4–9)', 'num_preguntas': 6},
        {'texto_num': 3, 'titulo': 'Producción escrita: carta formal al alcalde', 'num_preguntas': 1},
    ],
}

EBA_COMPETENCIAS_MAP = {
    'PRIMERO': {
        'matematica': [7, 7, 7, 8, 8, 7, 9, 9, 10, 10],
        'lectura': [11, 11, 11, 11, 11, 11, 11, 11, 11, 12],
    },
    'SEGUNDO': {
        'matematica': [7, 7, 7, 7, 8, 8, 9, 9, 10, 10],
        'lectura': [11, 11, 11, 11, 11, 11, 11, 11, 11, 12],
    },
    'TERCERO': {
        'matematica': [7, 7, 7, 8, 8, 8, 9, 9, 10, 10],
        'lectura': [11, 11, 11, 11, 11, 11, 11, 11, 11, 12],
    },
    'CUARTO': {
        'matematica': [7, 7, 7, 8, 8, 9, 9, 9, 10, 10],
        'lectura': [11, 11, 11, 11, 11, 11, 11, 11, 11, 12],
    },
}

_FALLBACK_COMPETENCIAS_EBA_COM = (
    SimpleNamespace(
        id=11,
        modalidad='EBA',
        area='lectura',
        orden=1,
        nombre='Lee diversos tipos de textos escritos en su lengua materna',
        descripcion='Evalúa la comprensión lectora de diversos tipos de textos (preguntas 1 a 9 en EBA Ciclo Avanzado).',
    ),
    SimpleNamespace(
        id=12,
        modalidad='EBA',
        area='lectura',
        orden=2,
        nombre='Escribe diversos tipos de textos en su lengua materna',
        descripcion='Evalúa la producción escrita: carta formal (pregunta 10 en EBA Ciclo Avanzado). La competencia "Se comunica oralmente en su lengua materna" no se evalúa en este instrumento.',
    ),
)


def obtener_textos_primaria(grado):
    g = str(grado or 'CUARTO').strip().upper()
    lista = EBR_PRIMARIA_TEXTOS_LECTURA.get(g) or EBR_PRIMARIA_TEXTOS_LECTURA['CUARTO']
    return [dict(item) for item in lista]


def obtener_textos_eba(grado):
    g = str(grado or 'PRIMERO').strip().upper()
    lista = EBA_TEXTOS_COMUNICACION.get(g) or EBA_TEXTOS_COMUNICACION['PRIMERO']
    return [dict(item) for item in lista]


def obtener_textos_secundaria(grado):
    g = str(grado or 'PRIMERO').strip().upper()
    lectura = _SECUNDARIA_CURRICULO.get('lectura', {})
    entry = lectura.get(g) or lectura.get('PRIMERO') or {}
    return [dict(item) for item in entry.get('textos', [])]


def obtener_especificacion_secundaria(grado, area):
    g = str(grado or 'PRIMERO').strip().upper()
    if area == 'lectura':
        lectura = _SECUNDARIA_CURRICULO.get('lectura', {})
        entry = lectura.get(g) or lectura.get('PRIMERO') or {}
        return [dict(item) for item in entry.get('preguntas', [])]
    if area == 'matematica':
        mat = _SECUNDARIA_CURRICULO.get('matematica', {})
        lista = mat.get(g) or mat.get('PRIMERO') or []
        return [dict(item) for item in lista]
    return []


def obtener_estructura_textos_defecto(area, grado='PRIMERO', modalidad='EBA'):
    if area != 'lectura':
        return None
    mod = parse_modalidad(modalidad)
    if mod == 'EBA':
        return obtener_textos_eba(grado)
    if mod == 'EBR_PRIMARIA':
        return obtener_textos_primaria(grado)
    if mod == 'EBR_SECUNDARIA':
        return obtener_textos_secundaria(grado)
    return [
        {'texto_num': 1, 'titulo': 'TEXTO 01', 'num_preguntas': 5},
        {'texto_num': 2, 'titulo': 'TEXTO 02', 'num_preguntas': 6},
        {'texto_num': 3, 'titulo': 'TEXTO 03', 'num_preguntas': 5},
    ]


def preguntas_por_defecto(area, grado='CUARTO', modalidad='EBA'):
    mod = parse_modalidad(modalidad)
    if mod == 'EBA' and area in ('matematica', 'lectura'):
        return 10
    if mod == 'EBR_PRIMARIA' and area in ('matematica', 'lectura'):
        return 10
    if area == 'escritura':
        return 6
    if mod == 'EBR_SECUNDARIA':
        if area == 'lectura':
            return len(obtener_especificacion_secundaria(grado, 'lectura')) or 18
        if area == 'matematica':
            return len(obtener_especificacion_secundaria(grado, 'matematica')) or (
                43 if str(grado or '').strip().upper() == 'TERCERO' else 42
            )
    if area == 'lectura':
        return 18
    return 20


def permite_parcial_area(_area, _usa_parcial=True):
    return True


def permite_omitida_area(_area):
    return True


def valor_por_defecto_area(_area):
    return 'O'


def normalizar_valor_area(_area, valor):
    if valor in ('A', 'P', 'I', 'O'):
        return valor
    return 'O'


def filtrar_competencias_por_modalidad(competencias, area, modalidad='EBA'):
    mod = parse_modalidad(modalidad)
    if mod == 'EBA':
        if area == 'matematica':
            return sorted(
                [c for c in competencias if c.area == 'matematica' and 7 <= int(c.id) <= 10],
                key=lambda c: c.orden,
            )
        if area == 'lectura':
            return sorted(
                [c for c in competencias if int(c.id) in (11, 12)],
                key=lambda c: c.orden,
            )
        return []
    if mod not in ('EBR_SECUNDARIA', 'EBR_PRIMARIA'):
        return []
    if mod == 'EBR_PRIMARIA' and area == 'escritura':
        return []
    return sorted(
        [
            c
            for c in competencias
            if c.area == area and 1 <= int(c.id) <= 10
        ],
        key=lambda c: c.orden,
    )


def _cargar_competencias_con_fallback():
    rows = [
        SimpleNamespace(
            id=c.id,
            modalidad=c.modalidad,
            area=c.area,
            orden=c.orden,
            nombre=c.nombre,
            descripcion=c.descripcion or '',
        )
        for c in Competencia.query.order_by(Competencia.id.asc()).all()
    ]
    ids_existentes = {int(c.id) for c in rows}
    for fb in _FALLBACK_COMPETENCIAS_EBA_COM:
        if fb.id not in ids_existentes:
            rows.append(fb)
    return sorted(rows, key=lambda c: int(c.id))


def obtener_competencias_cacheadas():
    rows = cache_get('competencias:v4', _cargar_competencias_con_fallback)
    return rows


_DEFAULT_RANGOS_ITEMS = {
    'PREVIO AL INICIO': (0, 2),
    'INICIO': (3, 5),
    'PROCESO': (6, 8),
    'SATISFACTORIO': (9, 10),
}


def normalizar_config_niveles_items(rows):
    stale = any(int(r.porcentaje_max) > 10 for r in rows)
    if not stale:
        return rows
    normalizados = []
    for r in rows:
        pmin, pmax = _DEFAULT_RANGOS_ITEMS.get(r.nivel, (0, 2))
        normalizados.append(
            SimpleNamespace(
                id=r.id,
                area=r.area,
                nivel=r.nivel,
                porcentaje_min=pmin,
                porcentaje_max=pmax,
            )
        )
    return normalizados


def obtener_config_niveles_cacheados():
    rows = cache_get(
        'config_niveles',
        lambda: normalizar_config_niveles_items([
            SimpleNamespace(
                id=n.id,
                area=n.area,
                nivel=n.nivel,
                porcentaje_min=n.porcentaje_min,
                porcentaje_max=n.porcentaje_max,
            )
            for n in ConfigNivel.query.order_by(ConfigNivel.id.asc()).all()
        ]),
    )
    return rows


def sanitizar_mapa_preguntas(raw_mapa, modalidad, area, competencias=None):
    mod = parse_modalidad(modalidad)
    if mod != 'EBR_SECUNDARIA':
        return None
    if not isinstance(raw_mapa, dict):
        return None

    if competencias is None:
        competencias = obtener_competencias_cacheadas()
    comp_validas = filtrar_competencias_por_modalidad(competencias, area, mod)
    comp_ids = {c.id for c in comp_validas}

    limpio = {}
    for codigo, val in raw_mapa.items():
        if not isinstance(val, dict):
            continue
        try:
            comp_id = int(val.get('competencia_id'))
        except (TypeError, ValueError):
            continue
        if comp_id not in comp_ids:
            continue
        limpio[str(codigo)] = {'competencia_id': comp_id, 'capacidad_id': None}

    return limpio if limpio else None


def generar_codigos_preguntas(evaluacion, competencias=None):
    if competencias is None:
        competencias = obtener_competencias_cacheadas()

    mod = parse_modalidad(getattr(evaluacion, 'modalidad', None))
    comps_validas = filtrar_competencias_por_modalidad(competencias, evaluacion.area, mod)
    comp_por_id = {c.id: c for c in comps_validas}
    mapa_manual = (
        evaluacion.mapa_preguntas
        if mod == 'EBR_SECUNDARIA' and isinstance(evaluacion.mapa_preguntas, dict)
        else {}
    )
    grado_norm = str(getattr(evaluacion, 'grado', '') or '').strip().upper()
    spec_primaria = (
        EBR_PRIMARIA_COMPETENCIAS_MAP.get(grado_norm, {}).get(evaluacion.area, [])
        if mod == 'EBR_PRIMARIA'
        else []
    )
    spec_eba = (
        EBA_COMPETENCIAS_MAP.get(grado_norm, EBA_COMPETENCIAS_MAP['PRIMERO']).get(evaluacion.area, [])
        if mod == 'EBA'
        else []
    )
    spec_sec = (
        obtener_especificacion_secundaria(grado_norm, evaluacion.area)
        if mod == 'EBR_SECUNDARIA' and evaluacion.area in ('lectura', 'matematica')
        else []
    )

    def resolver_item(codigo, indice_1_based):
        if mod == 'EBA':
            if 1 <= indice_1_based <= len(spec_eba):
                cid = spec_eba[indice_1_based - 1]
                return comp_por_id.get(cid), {}
            return None, {}
        if mod == 'EBR_PRIMARIA':
            if 1 <= indice_1_based <= len(spec_primaria):
                cid = spec_primaria[indice_1_based - 1]
                return comp_por_id.get(cid), {}
            return None, {}
        if mod != 'EBR_SECUNDARIA':
            return None, {}
        if evaluacion.area in ('lectura', 'matematica') and 1 <= indice_1_based <= len(spec_sec):
            item_sec = spec_sec[indice_1_based - 1]
            return comp_por_id.get(int(item_sec['competencia_id'])), item_sec
        asig = mapa_manual.get(codigo)
        if not isinstance(asig, dict):
            return None, {}
        try:
            comp_id = int(asig.get('competencia_id'))
        except (TypeError, ValueError):
            return None, {}
        return comp_por_id.get(comp_id), {}

    if evaluacion.area == 'escritura':
        total = max(1, int(evaluacion.num_preguntas or 6))
        lista = []
        for i in range(1, total + 1):
            cod = f'CRITERIO {i:02d}'
            comp, _meta = resolver_item(cod, i)
            lista.append({
                'codigo': cod,
                'etiqueta': cod,
                'texto_num': None,
                'titulo': None,
                'competencia_id': comp.id if comp else None,
                'competencia_nombre': comp.nombre if comp else None,
                'capacidad_id': None,
                'capacidad_nombre': None,
            })
        return lista

    if evaluacion.area == 'lectura':
        textos = (
            obtener_textos_eba(grado_norm)
            if mod == 'EBA'
            else (
                obtener_textos_secundaria(grado_norm)
                if mod == 'EBR_SECUNDARIA'
                else (
                    evaluacion.estructura_textos
                    if evaluacion.estructura_textos
                    else (obtener_textos_primaria(grado_norm) if mod == 'EBR_PRIMARIA' else [])
                )
            )
        )
        if textos:
            lista = []
            global_idx = 0
            for texto in textos:
                t_num = int(texto.get('texto_num', 1))
                cant = int(texto.get('num_preguntas', 5))
                titulo = texto.get('titulo') or f'TEXTO {t_num:02d}'
                for p in range(1, cant + 1):
                    global_idx += 1
                    cod = f'T{t_num}-P{p}'
                    comp, meta = resolver_item(cod, global_idx)
                    lista.append({
                        'codigo': cod,
                        'etiqueta': cod,
                        'texto_num': t_num,
                        'titulo': titulo,
                        'competencia_id': comp.id if comp else None,
                        'competencia_nombre': comp.nombre if comp else None,
                        'capacidad_id': None,
                        'capacidad_nombre': meta.get('capacidad_nombre'),
                        'enunciado': meta.get('enunciado'),
                    })
            return lista

    default_n = preguntas_por_defecto(evaluacion.area, evaluacion.grado, mod)
    if mod == 'EBR_SECUNDARIA' and evaluacion.area == 'matematica':
        total = default_n
    elif mod == 'EBA':
        total = 10
    else:
        total = max(1, int(evaluacion.num_preguntas or default_n))
    lista = []
    for i in range(1, total + 1):
        cod = f'P{i}'
        comp, meta = resolver_item(cod, i)
        lista.append({
            'codigo': cod,
            'etiqueta': cod,
            'texto_num': None,
            'titulo': meta.get('situacion_titulo'),
            'competencia_id': comp.id if comp else None,
            'competencia_nombre': comp.nombre if comp else None,
            'capacidad_id': None,
            'capacidad_nombre': meta.get('capacidad_nombre'),
            'nocion_matematica': meta.get('nocion_matematica'),
            'desempeno': meta.get('desempeno'),
            'clave': meta.get('clave'),
        })
    return lista


_RANGOS_FIJOS_SECUNDARIA = {
    18: ((0, 5), (6, 10), (11, 16), (17, 18)),
    42: ((0, 12), (13, 25), (26, 37), (38, 42)),
    43: ((0, 12), (13, 25), (26, 38), (39, 43)),
}


def obtener_nivel_logro(adecuadas, total_preg, area, config_niveles, modalidad='EBA'):
    if total_preg <= 0:
        return 'PREVIO AL INICIO'

    mod = parse_modalidad(modalidad)
    if mod == 'EBR_SECUNDARIA' and total_preg in _RANGOS_FIJOS_SECUNDARIA:
        r_prev, r_ini, r_proc, r_sat = _RANGOS_FIJOS_SECUNDARIA[total_preg]
        if adecuadas >= r_sat[0]:
            return 'SATISFACTORIO'
        if adecuadas >= r_proc[0]:
            return 'PROCESO'
        if adecuadas >= r_ini[0]:
            return 'INICIO'
        return 'PREVIO AL INICIO'

    equiv10 = adecuadas if total_preg == 10 else (adecuadas * 10) // total_preg

    if mod in ('EBA', 'EBR_SECUNDARIA'):
        if equiv10 >= 9:
            return 'SATISFACTORIO'
        if equiv10 >= 6:
            return 'PROCESO'
        if equiv10 >= 3:
            return 'INICIO'
        return 'PREVIO AL INICIO'

    rangos = sorted(
        [c for c in config_niveles if c.area == area],
        key=lambda x: x.porcentaje_min,
    )
    usa_escala_items = bool(rangos) and all(int(r.porcentaje_max) <= 10 for r in rangos)
    if usa_escala_items:
        for r in rangos:
            if r.porcentaje_min <= equiv10 <= r.porcentaje_max:
                return r.nivel

    if equiv10 >= 9:
        return 'SATISFACTORIO'
    if equiv10 >= 6:
        return 'PROCESO'
    if equiv10 >= 3:
        return 'INICIO'
    return 'PREVIO AL INICIO'


def calcular_resumen_evaluacion(
    evaluacion,
    config_niveles=None,
    competencias=None,
    estudiantes_override=None,
):
    if config_niveles is None:
        config_niveles = obtener_config_niveles_cacheados()
    if competencias is None:
        competencias = obtener_competencias_cacheadas()

    mod = parse_modalidad(getattr(evaluacion, 'modalidad', None))
    preguntas = generar_codigos_preguntas(evaluacion, competencias)
    total_preg = len(preguntas)
    lista_est = (
        estudiantes_override
        if estudiantes_override is not None
        else evaluacion.estudiantes
    )
    estudiantes = sorted(lista_est, key=lambda s: s.orden)

    niveles = {
        'PREVIO AL INICIO': 0,
        'INICIO': 0,
        'PROCESO': 0,
        'SATISFACTORIO': 0,
    }

    global_a = global_p = global_i = global_o = 0
    suma_adecuadas = 0
    por_estudiante = []

    mapa_resp_por_est = {}
    for est in estudiantes:
        mapa = {r.pregunta_codigo: r.valor for r in est.respuestas}
        mapa_resp_por_est[est.id] = mapa

        a = p = i = o = 0
        for preg in preguntas:
            val = normalizar_valor_area(
                evaluacion.area,
                mapa.get(preg['codigo'], 'O'),
            )
            if val == 'A':
                a += 1
            elif val in ('I', 'P'):
                # En cuadros estadísticos y reportes, Parcial ('P' / ·) se computa como Inadecuada ('I' / X)
                i += 1
            else:
                o += 1

        global_a += a
        global_p += p
        global_i += i
        global_o += o
        suma_adecuadas += a

        pct = (a / total_preg * 100.0) if total_preg > 0 else 0.0
        nivel = obtener_nivel_logro(a, total_preg, evaluacion.area, config_niveles, mod)
        if nivel in niveles:
            niveles[nivel] += 1

        por_estudiante.append({
            'estudiante_id': est.id,
            'orden': est.orden,
            'apellidos_nombres': est.apellidos_nombres,
            'adecuadas': a,
            'parciales': p,
            'inadecuadas': i,
            'omitidas': o,
            'porcentaje_adecuadas': round(pct, 1),
            'nivel_logro': nivel,
        })

    n_est = len(estudiantes)
    por_pregunta = []
    for preg in preguntas:
        a = p = i = o = 0
        for est in estudiantes:
            val = normalizar_valor_area(
                evaluacion.area,
                mapa_resp_por_est[est.id].get(preg['codigo'], 'O'),
            )
            if val == 'A':
                a += 1
            elif val in ('I', 'P'):
                # En cuadros estadísticos y reportes, Parcial ('P' / ·) se computa como Inadecuada ('I' / X)
                i += 1
            else:
                o += 1

        pct_logro = (a / n_est * 100.0) if n_est > 0 else 0.0
        por_pregunta.append({
            'codigo': preg['codigo'],
            'etiqueta': preg['etiqueta'],
            'texto_num': preg['texto_num'],
            'competencia_id': preg['competencia_id'],
            'competencia_nombre': preg['competencia_nombre'],
            'capacidad_id': None,
            'capacidad_nombre': None,
            'adecuadas': a,
            'parciales': p,
            'inadecuadas': i,
            'omitidas': o,
            'total_respuestas': n_est,
            'porcentaje_logro': round(pct_logro, 1),
        })

    por_texto = []
    textos_resumen = (
        obtener_textos_eba(getattr(evaluacion, 'grado', 'PRIMERO'))
        if (mod == 'EBA' and evaluacion.area == 'lectura')
        else (
            obtener_textos_secundaria(getattr(evaluacion, 'grado', 'PRIMERO'))
            if (mod == 'EBR_SECUNDARIA' and evaluacion.area == 'lectura')
            else (evaluacion.estructura_textos or [])
        )
    )
    if evaluacion.area == 'lectura' and textos_resumen:
        for t in textos_resumen:
            t_num = int(t.get('texto_num', 1))
            cant = int(t.get('num_preguntas', 5))
            items_t = [pq for pq in por_pregunta if pq['texto_num'] == t_num]
            ad = sum(x['adecuadas'] for x in items_t)
            pa = sum(x['parciales'] for x in items_t)
            ina = sum(x['inadecuadas'] for x in items_t)
            om = sum(x['omitidas'] for x in items_t)
            denom = cant * n_est
            por_texto.append({
                'texto_num': t_num,
                'titulo': t.get('titulo') or f'TEXTO {t_num:02d}',
                'num_preguntas': cant,
                'adecuadas': ad,
                'parciales': pa,
                'inadecuadas': ina,
                'omitidas': om,
                'porcentaje_logro': round((ad / denom * 100.0) if denom > 0 else 0.0, 1),
            })

    por_competencia = []
    comps_area = filtrar_competencias_por_modalidad(competencias, evaluacion.area, mod)
    for comp in comps_area:
        items_c = [pq for pq in por_pregunta if pq['competencia_id'] == comp.id]
        ad = sum(x['adecuadas'] for x in items_c)
        pa = sum(x['parciales'] for x in items_c)
        ina = sum(x['inadecuadas'] for x in items_c)
        om = sum(x['omitidas'] for x in items_c)
        tot = ad + pa + ina + om
        por_competencia.append({
            'competencia_id': comp.id,
            'orden': comp.orden,
            'nombre': comp.nombre,
            'adecuadas': ad,
            'parciales': pa,
            'inadecuadas': ina,
            'omitidas': om,
            'total': tot,
            'adecuadas_pct': round((ad / tot * 100.0) if tot > 0 else 0.0, 1),
            'parciales_pct': round((pa / tot * 100.0) if tot > 0 else 0.0, 1),
            'inadecuadas_pct': round((ina / tot * 100.0) if tot > 0 else 0.0, 1),
            'omitidas_pct': round((om / tot * 100.0) if tot > 0 else 0.0, 1),
        })

    total_celdas = n_est * total_preg
    prom_adecuadas = (suma_adecuadas / n_est) if n_est > 0 else 0.0
    prom_adecuadas_pct = (prom_adecuadas / total_preg * 100.0) if total_preg > 0 else 0.0
    participacion_pct = min(
        100.0,
        (evaluacion.evaluados / evaluacion.matriculados * 100.0)
        if evaluacion.matriculados > 0
        else 0.0,
    )

    dificiles = sorted(por_pregunta, key=lambda x: x['porcentaje_logro'])[:3]
    faciles = sorted(por_pregunta, key=lambda x: -x['porcentaje_logro'])[:3]

    return {
        'cache_version': 6,
        'evaluacion_id': evaluacion.id,
        'total_estudiantes_registrados': n_est,
        'total_preguntas': total_preg,
        'participacion_pct': round(participacion_pct, 1),
        'promedio_adecuadas': round(prom_adecuadas, 1),
        'promedio_adecuadas_pct': round(prom_adecuadas_pct, 1),
        'totales_globales': {
            'adecuadas': global_a,
            'parciales': global_p,
            'inadecuadas': global_i,
            'omitidas': global_o,
            'total_celdas': total_celdas,
            'adecuadas_pct': round((global_a / total_celdas * 100.0) if total_celdas > 0 else 0.0, 1),
            'parciales_pct': round((global_p / total_celdas * 100.0) if total_celdas > 0 else 0.0, 1),
            'inadecuadas_pct': round((global_i / total_celdas * 100.0) if total_celdas > 0 else 0.0, 1),
            'omitidas_pct': round((global_o / total_celdas * 100.0) if total_celdas > 0 else 0.0, 1),
        },
        'niveles': niveles,
        'por_estudiante': por_estudiante,
        'por_pregunta': por_pregunta,
        'por_texto': por_texto,
        'por_competencia': por_competencia,
        'por_capacidad': [],
        'preguntas_mas_dificiles': dificiles,
        'preguntas_mas_faciles': faciles,
    }


def recalcular_y_guardar_resumen(
    evaluacion,
    config_niveles=None,
    competencias=None,
    estudiantes_override=None,
):
    if estudiantes_override is None:
        estudiantes_override = (
            Estudiante.query.options(selectinload(Estudiante.respuestas))
            .filter_by(evaluacion_id=evaluacion.id)
            .order_by(Estudiante.orden.asc())
            .all()
        )
    resumen = calcular_resumen_evaluacion(
        evaluacion,
        config_niveles=config_niveles,
        competencias=competencias,
        estudiantes_override=estudiantes_override,
    )
    evaluacion.resumen_cache = resumen
    return resumen


def obtener_o_calcular_resumen(
    evaluacion,
    config_niveles=None,
    competencias=None,
):
    if (
        isinstance(evaluacion.resumen_cache, dict)
        and evaluacion.resumen_cache.get('cache_version') == 6
        and 'totales_globales' in evaluacion.resumen_cache
        and 'niveles' in evaluacion.resumen_cache
    ):
        return evaluacion.resumen_cache, False
    resumen = recalcular_y_guardar_resumen(
        evaluacion,
        config_niveles=config_niveles,
        competencias=competencias,
    )
    return resumen, True


def consolidar_bloques(items, competencias=None, modalidad='EBA'):
    if competencias is None:
        competencias = obtener_competencias_cacheadas()

    mod = parse_modalidad(modalidad)
    grados_mod = grados_por_modalidad(mod)
    areas_mod = areas_por_modalidad(mod)

    resultado = {}
    for area in areas_mod:
        resultado[area] = {}
        comps_area = filtrar_competencias_por_modalidad(competencias, area, mod)

        for grado in grados_mod:
            sub = [
                it
                for it in items
                if it['evaluacion']['area'] == area
                and it['evaluacion']['grado'] == grado
                and (it['evaluacion'].get('modalidad') or 'EBA') == mod
            ]
            ad = pa = ina = om = 0
            previo = inicio = proceso = satisf = 0
            matriculados = evaluados = preguntas_max = 0
            preg_map = {}

            comp_map = {
                comp.id: {
                    'competencia_id': comp.id,
                    'orden': comp.orden,
                    'nombre': comp.nombre,
                    'adecuadas': 0,
                    'parciales': 0,
                    'inadecuadas': 0,
                    'omitidas': 0,
                    'total': 0,
                    'adecuadas_pct': 0.0,
                    'parciales_pct': 0.0,
                    'inadecuadas_pct': 0.0,
                    'omitidas_pct': 0.0,
                }
                for comp in comps_area
            }

            for it in sub:
                ev = it['evaluacion']
                res = it['resumen']
                g = res['totales_globales']
                n = res['niveles']
                matriculados += ev['matriculados']
                evaluados += res['total_estudiantes_registrados']
                preguntas_max = max(preguntas_max, res['total_preguntas'])

                ad += g['adecuadas']
                pa += g['parciales']
                ina += g['inadecuadas']
                om += g['omitidas']
                previo += n['PREVIO AL INICIO']
                inicio += n['INICIO']
                proceso += n['PROCESO']
                satisf += n['SATISFACTORIO']

                for pq in res['por_pregunta']:
                    cod = pq['codigo']
                    if cod not in preg_map:
                        preg_map[cod] = dict(pq)
                    else:
                        prev = preg_map[cod]
                        prev['adecuadas'] += pq['adecuadas']
                        prev['parciales'] += pq['parciales']
                        prev['inadecuadas'] += pq['inadecuadas']
                        prev['omitidas'] += pq['omitidas']
                        prev['total_respuestas'] += pq['total_respuestas']
                        prev['porcentaje_logro'] = round(
                            (prev['adecuadas'] / prev['total_respuestas'] * 100.0)
                            if prev['total_respuestas'] > 0
                            else 0.0,
                            1,
                        )

                for rc in res['por_competencia']:
                    prev_c = comp_map.get(rc['competencia_id'])
                    if prev_c:
                        prev_c['adecuadas'] += rc['adecuadas']
                        prev_c['parciales'] += rc['parciales']
                        prev_c['inadecuadas'] += rc['inadecuadas']
                        prev_c['omitidas'] += rc['omitidas']
                        prev_c['total'] += rc['total']

            por_comp = []
            for comp in comps_area:
                c = comp_map[comp.id]
                ctot = c['total']
                c['adecuadas_pct'] = round((c['adecuadas'] / ctot * 100.0) if ctot > 0 else 0.0, 1)
                c['parciales_pct'] = round((c['parciales'] / ctot * 100.0) if ctot > 0 else 0.0, 1)
                c['inadecuadas_pct'] = round((c['inadecuadas'] / ctot * 100.0) if ctot > 0 else 0.0, 1)
                c['omitidas_pct'] = round((c['omitidas'] / ctot * 100.0) if ctot > 0 else 0.0, 1)
                por_comp.append(c)

            tot_celdas = ad + pa + ina + om
            tot_niv = previo + inicio + proceso + satisf

            resultado[area][grado] = {
                'area': area,
                'grado': grado,
                'fichas_count': len(sub),
                'matriculados': matriculados,
                'evaluados': evaluados,
                'preguntas_max': preguntas_max or preguntas_por_defecto(area, grado, mod),
                'adecuadas': ad,
                'parciales': pa,
                'inadecuadas': ina,
                'omitidas': om,
                'total_celdas': tot_celdas,
                'adecuadas_pct': round((ad / tot_celdas * 100.0) if tot_celdas > 0 else 0.0, 1),
                'parciales_pct': round((pa / tot_celdas * 100.0) if tot_celdas > 0 else 0.0, 1),
                'inadecuadas_pct': round((ina / tot_celdas * 100.0) if tot_celdas > 0 else 0.0, 1),
                'omitidas_pct': round((om / tot_celdas * 100.0) if tot_celdas > 0 else 0.0, 1),
                'niveles': {
                    'PREVIO AL INICIO': previo,
                    'INICIO': inicio,
                    'PROCESO': proceso,
                    'SATISFACTORIO': satisf,
                },
                'niveles_pct': {
                    'PREVIO AL INICIO': round((previo / tot_niv * 100.0) if tot_niv > 0 else 0.0, 1),
                    'INICIO': round((inicio / tot_niv * 100.0) if tot_niv > 0 else 0.0, 1),
                    'PROCESO': round((proceso / tot_niv * 100.0) if tot_niv > 0 else 0.0, 1),
                    'SATISFACTORIO': round((satisf / tot_niv * 100.0) if tot_niv > 0 else 0.0, 1),
                },
                'por_pregunta': list(preg_map.values()),
                'por_competencia': por_comp,
                'por_capacidad': [],
            }

    return resultado
