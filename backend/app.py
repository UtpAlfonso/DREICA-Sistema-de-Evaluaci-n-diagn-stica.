import os
import re
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS

load_dotenv()

from config import Config  # noqa: E402
from extensions import db, jwt  # noqa: E402
from routes import registrar_rutas  # noqa: E402


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.url_map.strict_slashes = False

    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    db.init_app(app)
    jwt.init_app(app)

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

    if os.environ.get('AUTO_INIT_DB', 'false').lower() == 'true':
        with app.app_context():
            db.create_all()
            from models import Competencia, Institucion, Usuario

            if Institucion.query.count() == 0:
                from seed_instituciones import importar_csv

                csv_path = os.path.join(
                    os.path.dirname(os.path.abspath(__file__)),
                    'data',
                    'instituciones_ica_ejemplo.csv',
                )
                if os.path.exists(csv_path):
                    importar_csv(csv_path)

            if Competencia.query.count() == 0 or Usuario.query.count() == 0:
                from seed_competencias import seed_todo

                seed_todo()

    @app.get('/api/health')
    def health():
        return jsonify({
            'status': 'ok',
            'servicio': 'ECRE Diagnóstica 2026 – DRE Ica (EBA · Primaria · Secundaria)',
        })

    @app.errorhandler(413)
    def archivo_muy_grande(_err):
        return jsonify({'error': 'El archivo supera el tamaño máximo de 10 MB.'}), 413

    return app


app = create_app()

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', '5000')))
