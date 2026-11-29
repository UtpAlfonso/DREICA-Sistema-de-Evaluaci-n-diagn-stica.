# ECRE Diagnóstica 2026 – DRE Ica (Backend Flask + MySQL 8)

Backend REST en Python (**Flask + Flask-SQLAlchemy + Flask-JWT-Extended + Flask-CORS + bcrypt + PyMySQL**) con base de datos **MySQL 8.0+** para el sistema **ECRE Diagnóstica 2026 – DRE Ica** en sus tres modalidades (**EBA**, **EBR Primaria** y **EBR Secundaria**).

- **4 opciones de respuesta** (`A` = `✔`, `P` = `·`, `I` = `X`, `O` = `-`) en las 3 modalidades y en Lectura, Escritura y Matemática.
- **Competencias/capacidades exclusivas de EBR Secundaria** (4 de Matemática, 3 de Lectura, 3 de Escritura) con **asignación manual docente** almacenada en `evaluaciones.mapa_preguntas` (sin asignación automática).
- **Control estricto por rol:**
  - `docente`: solo ve, edita y gestiona sus propias fichas creadas.
  - `directivo`: solo accede al consolidado y fichas de su I.E. según `codigo_modular` y `modalidad`.
  - `ugel`: visualiza en solo lectura todas las II.EE. de su `modalidad`.

---

## Ejecución local paso a paso

1. Crear la base de datos `ecre_dre_ica` y sus tablas en MySQL 8.0+:
   ```bash
   mysql -u root -p < schema.sql
   ```
2. Crear entorno virtual Python e instalar librerías:
   ```bash
   cd backend
   python -m venv venv
   # En Windows (CMD): venv\Scripts\activate
   # En Linux/macOS: source venv/bin/activate
   pip install -r requirements.txt
   ```
3. Configurar variables de entorno:
   ```bash
   cp .env.example .env
   ```
   Edita `backend/.env` con tu `DATABASE_URL=mysql+pymysql://root:TU_CLAVE@localhost:3306/ecre_dre_ica`, `SECRET_KEY`, `JWT_SECRET_KEY`, `ALLOW_DEMO_AUTH=true` y `CORS_ORIGINS=http://localhost:3000,http://localhost:5173`.
4. Cargar el catálogo BD-IIEE y las competencias/niveles/cuentas iniciales:
   ```bash
   python seed_instituciones.py data/instituciones_ica_ejemplo.csv
   python seed_competencias.py
   ```
5. Iniciar Flask en el puerto `5000`:
   ```bash
   python app.py
   ```
6. En otra terminal, en la raíz del proyecto, configura `VITE_API_URL=http://localhost:5000/api` en `.env` e inicia el frontend:
   ```bash
   npm install
   npx vite --port 3000
   ```
