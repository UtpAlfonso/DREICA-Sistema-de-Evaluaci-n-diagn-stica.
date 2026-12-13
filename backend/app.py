import os
import re
import sys
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

_BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

load_dotenv()

from config import Config  # noqa: E402
from extensions import db, jwt  # noqa: E402
from routes import registrar_rutas  # noqa: E402

try:
    from flask_compress import Compress
except ImportError:
    Compress = None


def _asegurar_columna_resumen_cache():
    try:
        tiene_col = db.session.execute(
            text(
                "SELECT COUNT(*) FROM information_schema.COLUMNS "
                "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'evaluaciones' "
                "AND COLUMN_NAME = 'resumen_cache'"
            )
        ).scalar()
        if tiene_col == 0:
            db.session.execute(
                text(
                    "ALTER TABLE evaluaciones ADD COLUMN resumen_cache JSON NULL AFTER mapa_preguntas"
                )
            )
            db.session.commit()
    except Exception:
        db.session.rollback()


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.url_map.strict_slashes = False

    try:
        os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    except OSError:
        app.config['UPLOAD_FOLDER'] = '/tmp/uploads_pdf'
        os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    db.init_app(app)
    jwt.init_app(app)
    if Compress is not None:
        Compress(app)

    cors_origins = list(app.config['CORS_ORIGINS'])
    if os.environ.get('FLASK_ENV', 'development').lower() != 'production':
        cors_origins.append(re.compile(r'^https?://(localhost|127\.0\.0\.1)(:\d+)?$'))

    CORS(
        app,
        resources={
            r'/api/*': {
                'origins': cors_origins,
                'methods': ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
                'allow_headers': ['Content-Type', 'Authorization'],
            }
        },
        supports_credentials=False,
    )

    registrar_rutas(app)

    app.config['DB_INIT_ERROR'] = None
    if os.environ.get('AUTO_INIT_DB', 'false').lower() == 'true':
        with app.app_context():
            try:
                db.create_all()
                _asegurar_columna_resumen_cache()
                from models import Competencia, Institucion, Usuario

                if Institucion.query.count() < 700:
                    from seed_instituciones import importar_csv

                    csv_path = os.path.join(
                        os.path.dirname(os.path.abspath(__file__)),
                        'data',
                        'instituciones_ica_ejemplo.csv',
                    )
                    if os.path.exists(csv_path):
                        importar_csv(csv_path)

                if Competencia.query.count() < 12 or Usuario.query.count() < 18:
                    from seed_competencias import seed_todo

                    seed_todo()
            except Exception as exc:
                db.session.rollback()
                app.config['DB_INIT_ERROR'] = (
                    f'{type(exc).__name__}: {str(exc).splitlines()[0][:220]}'
                )
                app.logger.exception('Error en AUTO_INIT_DB: %s', exc)
    else:
        with app.app_context():
            _asegurar_columna_resumen_cache()

    @app.get('/api/health')
    def health():
        db_estado = 'ok'
        db_error = app.config.get('DB_INIT_ERROR')
        try:
            db.session.execute(text('SELECT 1'))
            db.session.execute(text('SELECT 1 FROM instituciones LIMIT 1'))
        except Exception as exc:
            db.session.rollback()
            db_estado = 'error'
            db_error = f'{type(exc).__name__}: {str(exc).splitlines()[0][:220]}'

        payload = {
            'status': 'ok',
            'servicio': 'ECRE Cierre 2026 – DRE Ica (EBA · Primaria · Secundaria)',
            'db': db_estado,
        }
        if db_error:
            payload['db_error'] = db_error
        return jsonify(payload)

    @app.errorhandler(SQLAlchemyError)
    def error_base_datos(err):
        db.session.rollback()
        app.logger.exception('Error de base de datos en API: %s', err)
        return (
            jsonify({
                'error': 'Error de conexión o esquema en la base de datos. Verifique DATABASE_URL, DB_SSL=true y AUTO_INIT_DB=true.',
                'detalle': f'{type(err).__name__}: {str(err).splitlines()[0][:200]}',
            }),
            500,
        )

    @app.errorhandler(413)
    def archivo_muy_grande(_err):
        return jsonify({'error': 'El archivo supera el tamaño máximo de 10 MB.'}), 413

    return app


app = create_app()

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', '5000')))
