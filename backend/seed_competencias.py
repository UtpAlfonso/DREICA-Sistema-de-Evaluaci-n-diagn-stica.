"""
Script de carga inicial (seed) de las 10 competencias/capacidades de EBR Secundaria,
rangos de niveles de logro MINEDU, configuración del sistema y cuentas iniciales
por modalidad. No crea fichas ni estudiantes de muestra (quedan vacíos).

Uso:
  python seed_competencias.py
"""

import os
import bcrypt
from dotenv import load_dotenv

load_dotenv()

from extensions import db  # noqa: E402
from models import (  # noqa: E402
    Competencia,
    ConfigNivel,
    Institucion,
    SistemaConfig,
    Usuario,
)

# Exclusivo para EBR Secundaria (IDs 1..10)
COMPETENCIAS_SECUNDARIA_SEED = [
    (
        1,
        'lectura',
        1,
        'Obtiene información del texto escrito',
        'Localiza datos explícitos relevantes en distintas partes del texto.',
    ),
    (
        2,
        'lectura',
        2,
        'Infiere e interpreta información del texto',
        'Deduce ideas implícitas, relaciones causa-efecto, propósito del autor, significado de expresiones y tema central.',
    ),
    (
        3,
        'lectura',
        3,
        'Reflexiona y evalúa la forma, el contenido y contexto del texto',
        'Opina sobre las ideas, estructura, recursos textuales e intención comunicativa en relación con su contexto.',
    ),
    (
        4,
        'escritura',
        1,
        'Adecúa el texto a la situación comunicativa',
        'Ajusta el registro, destinatario, propósito y formato textual al reto planteado.',
    ),
    (
        5,
        'escritura',
        2,
        'Organiza y desarrolla las ideas de forma coherente y cohesionada',
        'Estructura el texto en párrafos o secciones con secuencia lógica, conectores y referentes sin contradicciones ni vacíos de información.',
    ),
    (
        6,
        'escritura',
        3,
        'Utiliza convenciones del lenguaje escrito de forma pertinente',
        'Aplica adecuadamente la ortografía, puntuación, tildación, mayúsculas y gramática.',
    ),
    (
        7,
        'matematica',
        1,
        'Resuelve problemas de cantidad',
        'Evalúa la comprensión del número, las operaciones aritméticas y las relaciones entre cantidades.',
    ),
    (
        8,
        'matematica',
        2,
        'Resuelve problemas de regularidad, equivalencia y cambio',
        'Evalúa la capacidad de identificar patrones, establecer equivalencias y analizar relaciones de cambio o proporcionalidad.',
    ),
    (
        9,
        'matematica',
        3,
        'Resuelve problemas de forma, movimiento y localización',
        'Evalúa la comprensión de figuras geométricas, medidas espaciales, ubicaciones y transformaciones.',
    ),
    (
        10,
        'matematica',
        4,
        'Resuelve problemas de gestión de datos e incertidumbre',
        'Evalúa la capacidad de recoger, organizar, interpretar datos estadísticos y analizar probabilidad.',
    ),
]


# Competencias exclusivas de Comunicación EBA Ciclo Avanzado (IDs 11..12)
COMPETENCIAS_EBA_COM_SEED = [
    (
        11,
        'EBA',
        'lectura',
        1,
        'Lee diversos tipos de textos escritos en su lengua materna',
        'Evalúa la comprensión lectora de diversos tipos de textos (preguntas 1 a 9 en EBA Ciclo Avanzado).',
    ),
    (
        12,
        'EBA',
        'lectura',
        2,
        'Escribe diversos tipos de textos en su lengua materna',
        'Evalúa la producción escrita: carta formal (pregunta 10 en EBA Ciclo Avanzado). La competencia "Se comunica oralmente en su lengua materna" no se evalúa en este instrumento.',
    ),
]


def seed_todo():
    # 1. Sistema config
    if not db.session.get(SistemaConfig, 'habilitar_escritura'):
        db.session.add(SistemaConfig(clave='habilitar_escritura', valor='true'))

    # 2. Niveles de logro MINEDU (por cantidad de respuestas correctas, base 10 ítems)
    for area in ('matematica', 'lectura', 'escritura'):
        defaults = [
            ('PREVIO AL INICIO', 0, 2),
            ('INICIO', 3, 5),
            ('PROCESO', 6, 8),
            ('SATISFACTORIO', 9, 10),
        ]
        for nivel, pmin, pmax in defaults:
            reg_nivel = ConfigNivel.query.filter_by(area=area, nivel=nivel).first()
            if not reg_nivel:
                db.session.add(
                    ConfigNivel(
                        area=area,
                        nivel=nivel,
                        porcentaje_min=pmin,
                        porcentaje_max=pmax,
                    )
                )
            elif reg_nivel.porcentaje_max > 10:
                reg_nivel.porcentaje_min = pmin
                reg_nivel.porcentaje_max = pmax

    # 3. Competencias y capacidades oficiales (EBR Secundaria + EBA Comunicación)
    todas_comps = [
        (cid, 'EBR_SECUNDARIA', area, orden, nombre, descripcion)
        for cid, area, orden, nombre, descripcion in COMPETENCIAS_SECUNDARIA_SEED
    ] + COMPETENCIAS_EBA_COM_SEED

    for cid, mod_c, area, orden, nombre, descripcion in todas_comps:
        comp = db.session.get(Competencia, cid)
        if not comp:
            comp = Competencia(
                id=cid,
                modalidad=mod_c,
                area=area,
                orden=orden,
                nombre=nombre,
                descripcion=descripcion,
            )
            db.session.add(comp)
        else:
            comp.modalidad = mod_c
            comp.area = area
            comp.orden = orden
            comp.nombre = nombre
            comp.descripcion = descripcion

    db.session.flush()

    # 4. Cuentas iniciales por modalidad (idénticas al catálogo demo)
    def cod_si_existe(cod):
        return cod if cod and db.session.get(Institucion, cod) else None

    cuentas = [
        # EBA
        (
            1,
            'Prof. Carlos Alberto Mendoza Quispe',
            os.environ.get('SEED_DOCENTE_EMAIL', 'cmendoza@ceba.edu.pe'),
            os.environ.get('SEED_DOCENTE_PASSWORD', 'Docente2026!'),
            'docente',
            'EBA',
            cod_si_existe('0275941'),
            'matematica',
            None,
        ),
        (
            2,
            'Prof. Rosa Elena Huamán Flores',
            'rhuaman@ceba.edu.pe',
            os.environ.get('SEED_DOCENTE_PASSWORD', 'Docente2026!'),
            'docente',
            'EBA',
            cod_si_existe('0275941'),
            'lectura',
            None,
        ),
        (
            3,
            'Mg. Jorge Luis Pachas Hernández (Director)',
            os.environ.get('SEED_DIRECTIVO_EMAIL', 'director.polo@ceba.edu.pe'),
            os.environ.get('SEED_DIRECTIVO_PASSWORD', 'Director2026!'),
            'directivo',
            'EBA',
            cod_si_existe('0275941'),
            None,
            None,
        ),
        (
            4,
            'Mg. Luis Fernando Torres Peña',
            os.environ.get('SEED_UGEL_EMAIL', 'especialista.eba@ugelica.gob.pe'),
            os.environ.get('SEED_UGEL_PASSWORD', 'Ugel2026!'),
            'ugel',
            'EBA',
            None,
            None,
            'TODAS',
        ),
        (
            5,
            'Admin Sistema ECRE DRE Ica',
            os.environ.get('SEED_ADMIN_EMAIL', 'admin@ugelica.gob.pe'),
            os.environ.get('SEED_ADMIN_PASSWORD', 'Admin2026!'),
            'admin',
            None,
            None,
            None,
            None,
        ),
        # EBR PRIMARIA
        (
            6,
            'Prof. Elena Patricia Rojas Ramos',
            'erojas@primariaica.edu.pe',
            os.environ.get('SEED_DOCENTE_PASSWORD', 'Docente2026!'),
            'docente',
            'EBR_PRIMARIA',
            cod_si_existe('0284512'),
            'matematica',
            None,
        ),
        (
            7,
            'Prof. Manuel Jesús Quispe Vega',
            'mquispe@primariaica.edu.pe',
            os.environ.get('SEED_DOCENTE_PASSWORD', 'Docente2026!'),
            'docente',
            'EBR_PRIMARIA',
            cod_si_existe('0284512'),
            'lectura',
            None,
        ),
        (
            8,
            'Mg. Carmen Luz Paredes Salazar (Directora)',
            'directora.primaria@primariaica.edu.pe',
            os.environ.get('SEED_DIRECTIVO_PASSWORD', 'Director2026!'),
            'directivo',
            'EBR_PRIMARIA',
            cod_si_existe('0284512'),
            None,
            None,
        ),
        (
            13,
            'Mg. Patricia Isabel Mendoza Guerra',
            'especialista.primaria@ugelica.gob.pe',
            os.environ.get('SEED_UGEL_PASSWORD', 'Ugel2026!'),
            'ugel',
            'EBR_PRIMARIA',
            None,
            None,
            'TODAS',
        ),
        # EBR SECUNDARIA
        (
            9,
            'Prof. Víctor Hugo Aparcana Villa',
            'vaparcana@sanluis.edu.pe',
            os.environ.get('SEED_DOCENTE_PASSWORD', 'Docente2026!'),
            'docente',
            'EBR_SECUNDARIA',
            cod_si_existe('0276105'),
            'matematica',
            None,
        ),
        (
            10,
            'Prof. Silvia Beatriz Cárdenas Ormeño',
            'scardenas@sanluis.edu.pe',
            os.environ.get('SEED_DOCENTE_PASSWORD', 'Docente2026!'),
            'docente',
            'EBR_SECUNDARIA',
            cod_si_existe('0276105'),
            'comunicacion',
            None,
        ),
        (
            12,
            'Mg. Ricardo Alonso Tasayco Tipacti (Director)',
            'director.sanluis@sanluis.edu.pe',
            os.environ.get('SEED_DIRECTIVO_PASSWORD', 'Director2026!'),
            'directivo',
            'EBR_SECUNDARIA',
            cod_si_existe('0276105'),
            None,
            None,
        ),
        (
            14,
            'Mg. Carlos Enrique Huamán Chávez',
            'especialista.secundaria@ugelica.gob.pe',
            os.environ.get('SEED_UGEL_PASSWORD', 'Ugel2026!'),
            'ugel',
            'EBR_SECUNDARIA',
            None,
            None,
            'TODAS',
        ),
        # Representantes UGEL específicos por provincia (Ica, Chincha, Pisco, Nasca, Palpa)
        (
            15,
            'Mg. Ana María Córdova Levano (UGEL Ica)',
            'ugel.ica@ugelica.gob.pe',
            os.environ.get('SEED_UGEL_PASSWORD', 'Ugel2026!'),
            'ugel',
            'EBR_PRIMARIA',
            None,
            None,
            'UGEL ICA',
        ),
        (
            16,
            'Mg. Marco Antonio Yataco Saravia (UGEL Chincha)',
            'ugel.chincha@ugelica.gob.pe',
            os.environ.get('SEED_UGEL_PASSWORD', 'Ugel2026!'),
            'ugel',
            'EBR_PRIMARIA',
            None,
            None,
            'UGEL CHINCHA',
        ),
        (
            17,
            'Mg. Sofía Mercedes Navarro Uribe (UGEL Pisco)',
            'ugel.pisco@ugelica.gob.pe',
            os.environ.get('SEED_UGEL_PASSWORD', 'Ugel2026!'),
            'ugel',
            'EBR_SECUNDARIA',
            None,
            None,
            'UGEL PISCO',
        ),
        (
            18,
            'Mg. César Augusto Bendezú Gallegos (UGEL Nasca)',
            'ugel.nasca@ugelica.gob.pe',
            os.environ.get('SEED_UGEL_PASSWORD', 'Ugel2026!'),
            'ugel',
            'EBR_SECUNDARIA',
            None,
            None,
            'UGEL NASCA',
        ),
        (
            19,
            'Mg. Rosaura Milagros Peña Herrera (UGEL Palpa)',
            'ugel.palpa@ugelica.gob.pe',
            os.environ.get('SEED_UGEL_PASSWORD', 'Ugel2026!'),
            'ugel',
            'EBA',
            None,
            None,
            'UGEL PALPA',
        ),
    ]

    existentes_id = {u.id for u in Usuario.query.all()}
    existentes_correo = {u.correo for u in Usuario.query.all()}
    hashes_cache = {}

    for uid, nombre, correo, password, rol, modalidad, cod_mod, area, ugel_asig in cuentas:
        if correo not in existentes_correo and uid not in existentes_id:
            if password not in hashes_cache:
                hashes_cache[password] = bcrypt.hashpw(
                    password.encode('utf-8'), bcrypt.gensalt()
                ).decode('utf-8')
            db.session.add(
                Usuario(
                    id=uid,
                    nombre=nombre,
                    correo=correo,
                    password_hash=hashes_cache[password],
                    rol=rol,
                    modalidad=modalidad,
                    codigo_modular=cod_mod,
                    area=area,
                    ugel_asignada=ugel_asig,
                )
            )
            existentes_id.add(uid)
            existentes_correo.add(correo)
            print(f"Usuario {rol} ({modalidad or 'ADMIN'}) creado: {correo}")

    db.session.commit()
    print("Competencias EBR Secundaria, niveles MINEDU y cuentas iniciales cargados correctamente.")


if __name__ == '__main__':
    from app import create_app  # noqa: E402

    app = create_app()
    with app.app_context():
        db.create_all()
        seed_todo()
