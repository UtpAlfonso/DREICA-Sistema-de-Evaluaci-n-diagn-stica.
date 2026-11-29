from .auth import auth_bp
from .instituciones import inst_bp
from .evaluaciones import eval_bp
from .estudiantes import est_bp
from .ie import ie_bp
from .ugel import ugel_bp
from .admin import admin_bp


def registrar_rutas(app):
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(inst_bp, url_prefix='/api/instituciones')
    app.register_blueprint(eval_bp, url_prefix='/api/evaluaciones')
    app.register_blueprint(est_bp, url_prefix='/api/evaluaciones')
    app.register_blueprint(ie_bp, url_prefix='/api/ie')
    app.register_blueprint(ugel_bp, url_prefix='/api/ugel')
    app.register_blueprint(admin_bp, url_prefix='/api')
