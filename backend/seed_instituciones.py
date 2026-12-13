"""
Script de carga inicial (seed) del catálogo BD-IIEE multinivel desde CSV.

Uso:
  python seed_instituciones.py data/instituciones_ica_ejemplo.csv
"""

import csv
import os
import sys
from dotenv import load_dotenv

load_dotenv()

from extensions import db  # noqa: E402
from models import Institucion  # noqa: E402


def derivar_tipo_ie(gestion: str) -> str:
    return 'PRIVADA' if 'PRIVAD' in (gestion or '').upper() else 'PÚBLICA'


def derivar_modalidad(nivel_modalidad: str):
    txt = (nivel_modalidad or '').strip().lower()
    if 'alternativa' in txt or 'eba' in txt:
        return 'EBA', 'Básica Alternativa - Avanzado'
    if 'primaria' in txt:
        return 'EBR_PRIMARIA', 'Básica Regular - Primaria'
    if 'secundaria' in txt:
        return 'EBR_SECUNDARIA', 'Básica Regular - Secundaria'
    return None, ''


def separar_ubigeo(valor: str):
    partes = [p.strip() for p in (valor or '').split('/')]
    dep = partes[0] if len(partes) > 0 and partes[0] else 'ICA'
    prov = partes[1] if len(partes) > 1 and partes[1] else dep
    dist = partes[2] if len(partes) > 2 and partes[2] else prov
    return dep.upper(), prov.upper(), dist.upper()


def importar_csv(ruta_csv: str):
    if not os.path.exists(ruta_csv):
        print(f"Archivo no encontrado: {ruta_csv}")
        sys.exit(1)

    insertadas = 0
    actualizadas = 0
    omitidas = 0

    existentes = {i.codigo_modular: i for i in Institucion.query.all()}
    nuevas = []

    with open(ruta_csv, mode='r', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        for row in reader:
            raw_mod = (row.get('Nivel/Modalidad') or '').strip()
            modalidad, nivel_label = derivar_modalidad(raw_mod)
            if not modalidad:
                omitidas += 1
                continue

            raw_cod = row.get('Código Modular') or row.get('Código modular') or ''
            codigo = raw_cod.strip().zfill(7)
            if len(codigo) != 7 or not codigo.isdigit():
                omitidas += 1
                continue

            if row.get('Departamento') or row.get('Provincia') or row.get('Distrito'):
                dep = (row.get('Departamento') or 'ICA').strip().upper()
                prov = (row.get('Provincia') or dep).strip().upper()
                dist = (row.get('Distrito') or prov).strip().upper()
            else:
                dep, prov, dist = separar_ubigeo(
                    row.get('Departamento/Provincia/Distrito') or ''
                )

            gestion = (row.get('Gestión/Dependencia') or 'Pública - Sector Educación').strip()
            nombre = (row.get('Nombre de SS.EE.') or row.get('Nombre de IE') or '').strip().upper()
            ugel = (row.get('DRE/UGEL') or row.get('UGEL') or 'UGEL ICA').strip().upper()

            inst = existentes.get(codigo)
            if not inst:
                inst = Institucion(codigo_modular=codigo)
                existentes[codigo] = inst
                nuevas.append(inst)
                insertadas += 1
            else:
                actualizadas += 1

            inst.nombre = nombre
            inst.modalidad = modalidad
            inst.nivel_modalidad = nivel_label
            inst.gestion = gestion
            inst.tipo_ie = derivar_tipo_ie(gestion)
            inst.direccion = (row.get('Dirección') or '').strip()
            inst.departamento = dep
            inst.provincia = prov
            inst.distrito = dist
            inst.ugel = ugel
            inst.centro_poblado = (row.get('Centro Poblado') or dist).strip().upper()
            inst.codigo_local = (row.get('Código Local') or '').strip()

    if nuevas:
        db.session.add_all(nuevas)
    db.session.commit()
    print(
        f"Catálogo BD-IIEE procesado -> Insertadas: {insertadas}, "
        f"Actualizadas: {actualizadas}, Omitidas: {omitidas}"
    )


if __name__ == '__main__':
    from app import create_app  # noqa: E402

    ruta = (
        sys.argv[1]
        if len(sys.argv) > 1
        else os.path.join(os.path.dirname(__file__), 'data', 'instituciones_ica_ejemplo.csv')
    )
    app = create_app()
    with app.app_context():
        db.create_all()
        importar_csv(ruta)
