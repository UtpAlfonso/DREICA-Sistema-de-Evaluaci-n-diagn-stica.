import os
import secrets
import ssl
import tempfile
from datetime import timedelta
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
import certifi


def _resolver_ssl_ca_pem():
    raw_pem = (os.environ.get('DB_SSL_CA_PEM') or '').strip()
    if not raw_pem:
        return ''
    pem_normalizado = raw_pem.replace('\\n', '\n')
    ca_file = os.path.join(tempfile.gettempdir(), 'ecre_db_ca.pem')
    with open(ca_file, 'w', encoding='utf-8') as f:
        f.write(pem_normalizado)
        if not pem_normalizado.endswith('\n'):
            f.write('\n')
    return ca_file


def _build_db_config():
    raw_url = (
        os.environ.get('DATABASE_URL')
        or 'mysql+pymysql://root:@localhost:3306/ecre_dre_ica'
    ).strip()
    if raw_url.startswith('mysql://'):
        raw_url = 'mysql+pymysql://' + raw_url[len('mysql://') :]

    parsed = urlparse(raw_url)
    query_items = parse_qsl(parsed.query, keep_blank_values=True)
    ssl_keys = {
        'ssl_ca',
        'ssl_mode',
        'ssl-mode',
        'ssl_verify_cert',
        'ssl_verify_identity',
    }
    had_ssl_param = any(k.lower() in ssl_keys for k, _ in query_items)
    ssl_ca_param = next(
        (v for k, v in query_items if k.lower() == 'ssl_ca' and v), ''
    )
    filtered_query = [(k, v) for k, v in query_items if k.lower() not in ssl_keys]
    clean_url = urlunparse(parsed._replace(query=urlencode(filtered_query)))

    es_serverless = bool(os.environ.get('VERCEL') or os.environ.get('AWS_LAMBDA_FUNCTION_NAME'))
    connect_args = {'connect_timeout': 8}

    engine_options = {
        'pool_pre_ping': True,
        'pool_recycle': 280,
        'pool_size': 2 if es_serverless else 8,
        'max_overflow': 3 if es_serverless else 8,
        'pool_timeout': 10 if es_serverless else 20,
    }
    es_aiven = 'aivencloud.com' in clean_url.lower()
    use_ssl = (
        'tidbcloud.com' in clean_url.lower()
        or es_aiven
        or os.environ.get('DB_SSL', '').lower() == 'true'
        or bool(os.environ.get('DB_SSL_CA'))
        or bool(os.environ.get('DB_SSL_CA_PEM'))
        or had_ssl_param
    )
    if use_ssl:
        pem_path = _resolver_ssl_ca_pem()
        env_ca = (os.environ.get('DB_SSL_CA') or '').strip()
        verify_env = os.environ.get('DB_SSL_VERIFY', '').strip().lower()

        if pem_path:
            connect_args['ssl'] = {'ca': pem_path}
        elif env_ca and os.path.exists(env_ca):
            connect_args['ssl'] = {'ca': env_ca}
        elif ssl_ca_param and os.path.exists(ssl_ca_param):
            connect_args['ssl'] = {'ca': ssl_ca_param}
        elif verify_env == 'false' or (es_aiven and verify_env != 'true'):
            ctx = ssl.create_default_context()
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
            connect_args['ssl'] = ctx
        else:
            connect_args['ssl'] = {'ca': certifi.where()}

    engine_options['connect_args'] = connect_args
    return clean_url, engine_options


_DB_URI, _DB_ENGINE_OPTIONS = _build_db_config()


class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or secrets.token_hex(32)
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or secrets.token_hex(32)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=12)

    SQLALCHEMY_DATABASE_URI = _DB_URI
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = _DB_ENGINE_OPTIONS

    CORS_ORIGINS = [
        o.strip()
        for o in os.environ.get(
            'CORS_ORIGINS',
            'http://localhost:3000,http://localhost:3001,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:5173',
        ).split(',')
        if o.strip()
    ]

    PDF_STORAGE_MODE = os.environ.get('PDF_STORAGE_MODE', 'local').strip().lower()
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    UPLOAD_FOLDER = os.path.abspath(
        os.path.join(BASE_DIR, os.environ.get('UPLOAD_FOLDER', 'uploads_pdf'))
    )
    MAX_PDF_MB = int(os.environ.get('MAX_PDF_MB', '10'))
    MAX_CONTENT_LENGTH = MAX_PDF_MB * 1024 * 1024

    CLOUDINARY_CLOUD_NAME = os.environ.get('CLOUDINARY_CLOUD_NAME', '').strip()
    CLOUDINARY_API_KEY = os.environ.get('CLOUDINARY_API_KEY', '').strip()
    CLOUDINARY_API_SECRET = os.environ.get('CLOUDINARY_API_SECRET', '').strip()
    CLOUDINARY_FOLDER = os.environ.get('CLOUDINARY_FOLDER', 'ecre_pdfs').strip() or 'ecre_pdfs'

    SUPABASE_URL = os.environ.get('SUPABASE_URL', '')
    SUPABASE_SERVICE_KEY = os.environ.get('SUPABASE_SERVICE_KEY', '')
    SUPABASE_BUCKET = os.environ.get('SUPABASE_BUCKET', 'ecre-pdfs')
import os
import secrets
import ssl
import tempfile
from datetime import timedelta
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
import certifi


def _resolver_ssl_ca_pem():
    raw_pem = (os.environ.get('DB_SSL_CA_PEM') or '').strip()
    if not raw_pem:
        return ''
    pem_normalizado = raw_pem.replace('\\n', '\n')
    ca_file = os.path.join(tempfile.gettempdir(), 'ecre_db_ca.pem')
    with open(ca_file, 'w', encoding='utf-8') as f:
        f.write(pem_normalizado)
        if not pem_normalizado.endswith('\n'):
            f.write('\n')
    return ca_file


def _build_db_config():
    raw_url = (
        os.environ.get('DATABASE_URL')
        or 'mysql+pymysql://root:@localhost:3306/ecre_dre_ica'
    ).strip()
    if raw_url.startswith('mysql://'):
        raw_url = 'mysql+pymysql://' + raw_url[len('mysql://') :]

    parsed = urlparse(raw_url)
    query_items = parse_qsl(parsed.query, keep_blank_values=True)
    ssl_keys = {
        'ssl_ca',
        'ssl_mode',
        'ssl-mode',
        'ssl_verify_cert',
        'ssl_verify_identity',
    }
    had_ssl_param = any(k.lower() in ssl_keys for k, _ in query_items)
    ssl_ca_param = next(
        (v for k, v in query_items if k.lower() == 'ssl_ca' and v), ''
    )
    filtered_query = [(k, v) for k, v in query_items if k.lower() not in ssl_keys]
    clean_url = urlunparse(parsed._replace(query=urlencode(filtered_query)))

    es_serverless = bool(os.environ.get('VERCEL') or os.environ.get('AWS_LAMBDA_FUNCTION_NAME'))
    connect_args = {'connect_timeout': 8}

    engine_options = {
        'pool_pre_ping': True,
        'pool_recycle': 280,
        'pool_size': 2 if es_serverless else 8,
        'max_overflow': 3 if es_serverless else 8,
        'pool_timeout': 10 if es_serverless else 20,
    }
    es_aiven = 'aivencloud.com' in clean_url.lower()
    use_ssl = (
        'tidbcloud.com' in clean_url.lower()
        or es_aiven
        or os.environ.get('DB_SSL', '').lower() == 'true'
        or bool(os.environ.get('DB_SSL_CA'))
        or bool(os.environ.get('DB_SSL_CA_PEM'))
        or had_ssl_param
    )
    if use_ssl:
        pem_path = _resolver_ssl_ca_pem()
        env_ca = (os.environ.get('DB_SSL_CA') or '').strip()
        verify_env = os.environ.get('DB_SSL_VERIFY', '').strip().lower()

        if pem_path:
            connect_args['ssl'] = {'ca': pem_path}
        elif env_ca and os.path.exists(env_ca):
            connect_args['ssl'] = {'ca': env_ca}
        elif ssl_ca_param and os.path.exists(ssl_ca_param):
            connect_args['ssl'] = {'ca': ssl_ca_param}
        elif verify_env == 'false' or (es_aiven and verify_env != 'true'):
            ctx = ssl.create_default_context()
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
            connect_args['ssl'] = ctx
        else:
            connect_args['ssl'] = {'ca': certifi.where()}

    engine_options['connect_args'] = connect_args
    return clean_url, engine_options


_DB_URI, _DB_ENGINE_OPTIONS = _build_db_config()


class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or secrets.token_hex(32)
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or secrets.token_hex(32)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=12)

    SQLALCHEMY_DATABASE_URI = _DB_URI
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = _DB_ENGINE_OPTIONS

    CORS_ORIGINS = [
        o.strip()
        for o in os.environ.get(
            'CORS_ORIGINS',
            'http://localhost:3000,http://localhost:3001,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:5173',
        ).split(',')
        if o.strip()
    ]

    PDF_STORAGE_MODE = os.environ.get('PDF_STORAGE_MODE', 'local').strip().lower()
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    UPLOAD_FOLDER = os.path.abspath(
        os.path.join(BASE_DIR, os.environ.get('UPLOAD_FOLDER', 'uploads_pdf'))
    )
    MAX_PDF_MB = int(os.environ.get('MAX_PDF_MB', '10'))
    MAX_CONTENT_LENGTH = MAX_PDF_MB * 1024 * 1024

    CLOUDINARY_CLOUD_NAME = os.environ.get('CLOUDINARY_CLOUD_NAME', '').strip()
    CLOUDINARY_API_KEY = os.environ.get('CLOUDINARY_API_KEY', '').strip()
    CLOUDINARY_API_SECRET = os.environ.get('CLOUDINARY_API_SECRET', '').strip()
    CLOUDINARY_FOLDER = os.environ.get('CLOUDINARY_FOLDER', 'ecre_pdfs').strip() or 'ecre_pdfs'

    SUPABASE_URL = os.environ.get('SUPABASE_URL', '')
    SUPABASE_SERVICE_KEY = os.environ.get('SUPABASE_SERVICE_KEY', '')
    SUPABASE_BUCKET = os.environ.get('SUPABASE_BUCKET', 'ecre-pdfs')
