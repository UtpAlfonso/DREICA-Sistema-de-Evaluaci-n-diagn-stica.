-- ============================================================================
-- Esquema MySQL 8.0+ para ECRE Diagnóstica 2026 – DRE Ica
-- Modalidades: EBA, EBR_PRIMARIA y EBR_SECUNDARIA
-- ============================================================================

CREATE DATABASE IF NOT EXISTS ecre_dre_ica
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ecre_dre_ica;

-- 1. Catálogo oficial BD-IIEE por modalidad
CREATE TABLE IF NOT EXISTS instituciones (
  codigo_modular VARCHAR(7) PRIMARY KEY,
  nombre VARCHAR(200) NOT NULL,
  modalidad ENUM('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA') NOT NULL DEFAULT 'EBA',
  nivel_modalidad VARCHAR(120) NOT NULL,
  gestion VARCHAR(80) NOT NULL,
  tipo_ie ENUM('PÚBLICA', 'PRIVADA') NOT NULL DEFAULT 'PÚBLICA',
  direccion VARCHAR(255) NULL,
  departamento VARCHAR(80) NOT NULL,
  provincia VARCHAR(80) NOT NULL,
  distrito VARCHAR(80) NOT NULL,
  ugel VARCHAR(120) NOT NULL,
  centro_poblado VARCHAR(120) NULL,
  codigo_local VARCHAR(20) NULL
) ENGINE=InnoDB;

-- 2. Usuarios (docente, directivo, ugel, admin)
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(160) NOT NULL,
  correo VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol ENUM('docente', 'directivo', 'ugel', 'admin') NOT NULL DEFAULT 'docente',
  modalidad ENUM('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA') NULL,
  codigo_modular VARCHAR(7) NULL,
  area ENUM('matematica', 'lectura', 'escritura', 'comunicacion') NULL,
  ugel_asignada VARCHAR(120) NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_usr_inst FOREIGN KEY (codigo_modular) REFERENCES instituciones(codigo_modular)
) ENGINE=InnoDB;

-- 3. Competencias y capacidades CNEB (exclusivo para EBR Secundaria)
CREATE TABLE IF NOT EXISTS competencias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  modalidad ENUM('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA') NOT NULL DEFAULT 'EBR_SECUNDARIA',
  area ENUM('matematica', 'lectura', 'escritura') NOT NULL,
  orden INT NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  descripcion TEXT NULL,
  UNIQUE KEY uq_comp_mod_area_orden (modalidad, area, orden)
) ENGINE=InnoDB;

-- 4. Plantilla referencial vacía por defecto (en EBR Secundaria la asignación es manual)
CREATE TABLE IF NOT EXISTS plantilla_preguntas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  modalidad ENUM('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA') NOT NULL DEFAULT 'EBA',
  area ENUM('matematica', 'lectura', 'escritura') NOT NULL,
  grado ENUM('PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO', 'QUINTO', 'SEXTO') NOT NULL,
  codigo_pregunta VARCHAR(30) NOT NULL,
  texto_nro INT NULL,
  competencia_id INT NOT NULL,
  CONSTRAINT fk_plantilla_comp FOREIGN KEY (competencia_id) REFERENCES competencias(id),
  UNIQUE KEY uq_plantilla_mod_area_grado_cod (modalidad, area, grado, codigo_pregunta)
) ENGINE=InnoDB;

-- 5. Configuración de rangos de niveles de logro (MINEDU)
CREATE TABLE IF NOT EXISTS config_niveles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  area ENUM('matematica', 'lectura', 'escritura') NOT NULL,
  nivel VARCHAR(40) NOT NULL,
  porcentaje_min INT NOT NULL,
  porcentaje_max INT NOT NULL,
  UNIQUE KEY uq_area_nivel (area, nivel)
) ENGINE=InnoDB;

-- 6. Configuración global del sistema
CREATE TABLE IF NOT EXISTS sistema_config (
  clave VARCHAR(60) PRIMARY KEY,
  valor VARCHAR(120) NOT NULL,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 7. Evaluaciones (Fichas creadas por los docentes aplicadores)
-- mapa_preguntas guarda asignación manual del docente en EBR Secundaria:
-- {"P1": {"competencia_id": 7, "capacidad_id": null}}
CREATE TABLE IF NOT EXISTS evaluaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  modalidad ENUM('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA') NOT NULL DEFAULT 'EBA',
  codigo_modular VARCHAR(7) NOT NULL,
  grado ENUM('PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO', 'QUINTO', 'SEXTO') NOT NULL DEFAULT 'CUARTO',
  seccion VARCHAR(15) NOT NULL,
  area ENUM('matematica', 'lectura', 'escritura') NOT NULL,
  usa_parcial TINYINT(1) NOT NULL DEFAULT 1,
  matriculados INT NOT NULL,
  evaluados INT NOT NULL,
  docente_aplicador VARCHAR(160) NOT NULL,
  observacion TEXT NULL,
  num_preguntas INT NOT NULL DEFAULT 28,
  estructura_textos JSON NULL,
  mapa_preguntas JSON NULL,
  resumen_cache JSON NULL,
  estado ENUM('borrador', 'enviado') NOT NULL DEFAULT 'borrador',
  pdf_url VARCHAR(500) NULL,
  pdf_nombre VARCHAR(255) NULL,
  pdf_tamano BIGINT NULL,
  pdf_actualizado_en DATETIME NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_eval_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  CONSTRAINT fk_eval_inst FOREIGN KEY (codigo_modular) REFERENCES instituciones(codigo_modular),
  CONSTRAINT chk_eval_cantidades CHECK (evaluados > 0 AND matriculados >= evaluados)
) ENGINE=InnoDB;

-- 8. Estudiantes registrados en cada ficha
CREATE TABLE IF NOT EXISTS estudiantes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  evaluacion_id INT NOT NULL,
  orden INT NOT NULL,
  apellidos_nombres VARCHAR(180) NOT NULL,
  CONSTRAINT fk_est_eval FOREIGN KEY (evaluacion_id) REFERENCES evaluaciones(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Respuestas individuales por estudiante y pregunta/criterio
-- A = ✔ (Adecuada), P = · (Parcial), I = X (Inadecuada), O = - (Omitida)
CREATE TABLE IF NOT EXISTS respuestas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  estudiante_id INT NOT NULL,
  pregunta_codigo VARCHAR(30) NOT NULL,
  valor ENUM('A', 'P', 'I', 'O') NOT NULL DEFAULT 'O',
  CONSTRAINT fk_resp_est FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
  UNIQUE KEY uq_resp_est_preg (estudiante_id, pregunta_codigo)
) ENGINE=InnoDB;

-- 10. Ficha resumen institucional por modalidad, I.E. y grado (Directivo)
CREATE TABLE IF NOT EXISTS ficha_ie (
  id INT AUTO_INCREMENT PRIMARY KEY,
  modalidad ENUM('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA') NOT NULL DEFAULT 'EBA',
  codigo_modular VARCHAR(7) NOT NULL,
  usuario_id INT NULL,
  grado ENUM('PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO', 'QUINTO', 'SEXTO') NOT NULL,
  secciones INT NOT NULL DEFAULT 0,
  matriculados INT NOT NULL DEFAULT 0,
  evaluados INT NOT NULL DEFAULT 0,
  director_nombre VARCHAR(160) NULL,
  observacion TEXT NULL,
  estado ENUM('borrador', 'enviado') NOT NULL DEFAULT 'borrador',
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_fichaie_inst FOREIGN KEY (codigo_modular) REFERENCES instituciones(codigo_modular),
  CONSTRAINT fk_fichaie_usr FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  UNIQUE KEY uq_fichaie_mod_cod_grado (modalidad, codigo_modular, grado)
) ENGINE=InnoDB;

-- Índices
CREATE INDEX idx_inst_modalidad ON instituciones(modalidad);
CREATE INDEX idx_usr_codigo_modular ON usuarios(codigo_modular);
CREATE INDEX idx_usr_modalidad_rol ON usuarios(modalidad, rol);
CREATE INDEX idx_eval_usuario_id ON evaluaciones(usuario_id);
CREATE INDEX idx_eval_mod_cod ON evaluaciones(modalidad, codigo_modular);
CREATE INDEX idx_eval_area_grado ON evaluaciones(area, grado);
CREATE INDEX idx_est_evaluacion_id ON estudiantes(evaluacion_id);
CREATE INDEX idx_resp_estudiante_id ON respuestas(estudiante_id);

-- Valores iniciales de sistema y niveles
INSERT INTO sistema_config (clave, valor) VALUES ('habilitar_escritura', 'true')
ON DUPLICATE KEY UPDATE valor = VALUES(valor);

INSERT INTO config_niveles (area, nivel, porcentaje_min, porcentaje_max) VALUES
  ('matematica', 'PREVIO AL INICIO', 0, 2),
  ('matematica', 'INICIO', 3, 5),
  ('matematica', 'PROCESO', 6, 8),
  ('matematica', 'SATISFACTORIO', 9, 10),
  ('lectura', 'PREVIO AL INICIO', 0, 2),
  ('lectura', 'INICIO', 3, 5),
  ('lectura', 'PROCESO', 6, 8),
  ('lectura', 'SATISFACTORIO', 9, 10),
  ('escritura', 'PREVIO AL INICIO', 0, 2),
  ('escritura', 'INICIO', 3, 5),
  ('escritura', 'PROCESO', 6, 8),
  ('escritura', 'SATISFACTORIO', 9, 10)
ON DUPLICATE KEY UPDATE
  porcentaje_min = VALUES(porcentaje_min),
  porcentaje_max = VALUES(porcentaje_max);

-- 12 competencias/capacidades oficiales (EBR Secundaria + EBA Comunicación)
INSERT INTO competencias (id, modalidad, area, orden, nombre, descripcion) VALUES
  (1, 'EBR_SECUNDARIA', 'lectura', 1, 'Obtiene información del texto escrito', 'Localiza datos explícitos relevantes en distintas partes del texto.'),
  (2, 'EBR_SECUNDARIA', 'lectura', 2, 'Infiere e interpreta información del texto', 'Deduce ideas implícitas, relaciones causa-efecto, propósito del autor, significado de expresiones y tema central.'),
  (3, 'EBR_SECUNDARIA', 'lectura', 3, 'Reflexiona y evalúa la forma, el contenido y contexto del texto', 'Opina sobre las ideas, estructura, recursos textuales e intención comunicativa en relación con su contexto.'),
  (4, 'EBR_SECUNDARIA', 'escritura', 1, 'Adecúa el texto a la situación comunicativa', 'Ajusta el registro, destinatario, propósito y formato textual al reto planteado.'),
  (5, 'EBR_SECUNDARIA', 'escritura', 2, 'Organiza y desarrolla las ideas de forma coherente y cohesionada', 'Estructura el texto en párrafos o secciones con secuencia lógica, conectores y referentes sin contradicciones ni vacíos de información.'),
  (6, 'EBR_SECUNDARIA', 'escritura', 3, 'Utiliza convenciones del lenguaje escrito de forma pertinente', 'Aplica adecuadamente la ortografía, puntuación, tildación, mayúsculas y gramática.'),
  (7, 'EBR_SECUNDARIA', 'matematica', 1, 'Resuelve problemas de cantidad', 'Evalúa la comprensión del número, las operaciones aritméticas y las relaciones entre cantidades.'),
  (8, 'EBR_SECUNDARIA', 'matematica', 2, 'Resuelve problemas de regularidad, equivalencia y cambio', 'Evalúa la capacidad de identificar patrones, establecer equivalencias y analizar relaciones de cambio o proporcionalidad.'),
  (9, 'EBR_SECUNDARIA', 'matematica', 3, 'Resuelve problemas de forma, movimiento y localización', 'Evalúa la comprensión de figuras geométricas, medidas espaciales, ubicaciones y transformaciones.'),
  (10, 'EBR_SECUNDARIA', 'matematica', 4, 'Resuelve problemas de gestión de datos e incertidumbre', 'Evalúa la capacidad de recoger, organizar, interpretar datos estadísticos y analizar probabilidad.'),
  (11, 'EBA', 'lectura', 1, 'Lee diversos tipos de textos escritos en su lengua materna', 'Evalúa la comprensión lectora de diversos tipos de textos (preguntas 1 a 9 en EBA Ciclo Avanzado).'),
  (12, 'EBA', 'lectura', 2, 'Escribe diversos tipos de textos en su lengua materna', 'Evalúa la producción escrita: carta formal (pregunta 10 en EBA Ciclo Avanzado). La competencia "Se comunica oralmente en su lengua materna" no se evalúa en este instrumento.')
ON DUPLICATE KEY UPDATE
  modalidad = VALUES(modalidad),
  area = VALUES(area),
  orden = VALUES(orden),
  nombre = VALUES(nombre),
  descripcion = VALUES(descripcion);

-- ============================================================================
-- Vistas SQL oficiales para Panel Directivo y Panel UGEL
-- ============================================================================

CREATE OR REPLACE VIEW v_resultados_ie_grado_area AS
WITH conteos_estudiante AS (
  SELECT
    e.id AS evaluacion_id,
    e.modalidad,
    s.id AS estudiante_id,
    e.area,
    e.num_preguntas,
    SUM(CASE WHEN r.valor = 'A' THEN 1 ELSE 0 END) AS est_adecuadas,
    0 AS est_parciales,
    SUM(CASE WHEN r.valor IN ('I', 'P') THEN 1 ELSE 0 END) AS est_inadecuadas,
    SUM(CASE WHEN r.valor = 'O' THEN 1 ELSE 0 END) AS est_omitidas,
    ROUND(
      CASE
        WHEN e.num_preguntas > 0
        THEN (SUM(CASE WHEN r.valor = 'A' THEN 1 ELSE 0 END) * 100.0) / e.num_preguntas
        ELSE 0
      END
    ) AS est_pct_adecuadas
  FROM evaluaciones e
  LEFT JOIN estudiantes s ON s.evaluacion_id = e.id
  LEFT JOIN respuestas r ON r.estudiante_id = s.id
  GROUP BY e.id, e.modalidad, s.id, e.area, e.num_preguntas
),
niveles_estudiante AS (
  SELECT
    ce.*,
    CASE
      WHEN ce.num_preguntas > 0 AND (ce.est_adecuadas * 10) >= (9 * ce.num_preguntas) THEN 'SATISFACTORIO'
      WHEN ce.num_preguntas > 0 AND (ce.est_adecuadas * 10) >= (6 * ce.num_preguntas) THEN 'PROCESO'
      WHEN ce.num_preguntas > 0 AND (ce.est_adecuadas * 10) >= (3 * ce.num_preguntas) THEN 'INICIO'
      ELSE 'PREVIO AL INICIO'
    END AS nivel_logro
  FROM conteos_estudiante ce
)
SELECT
  e.modalidad,
  i.codigo_modular,
  i.nombre AS nombre_ie,
  i.departamento,
  i.provincia,
  i.distrito,
  i.ugel,
  i.tipo_ie,
  e.grado,
  e.area,
  COUNT(DISTINCT e.id) AS total_fichas,
  SUM(e.matriculados) AS matriculados,
  SUM(e.evaluados) AS evaluados,
  COALESCE(SUM(ne.est_adecuadas), 0) AS adecuadas,
  COALESCE(SUM(ne.est_parciales), 0) AS parciales,
  COALESCE(SUM(ne.est_inadecuadas), 0) AS inadecuadas,
  COALESCE(SUM(ne.est_omitidas), 0) AS omitidas,
  SUM(CASE WHEN ne.estudiante_id IS NOT NULL AND ne.nivel_logro = 'PREVIO AL INICIO' THEN 1 ELSE 0 END) AS previo_inicio,
  SUM(CASE WHEN ne.estudiante_id IS NOT NULL AND ne.nivel_logro = 'INICIO' THEN 1 ELSE 0 END) AS inicio,
  SUM(CASE WHEN ne.estudiante_id IS NOT NULL AND ne.nivel_logro = 'PROCESO' THEN 1 ELSE 0 END) AS proceso,
  SUM(CASE WHEN ne.estudiante_id IS NOT NULL AND ne.nivel_logro = 'SATISFACTORIO' THEN 1 ELSE 0 END) AS satisfactorio
FROM evaluaciones e
JOIN instituciones i ON i.codigo_modular = e.codigo_modular
LEFT JOIN niveles_estudiante ne ON ne.evaluacion_id = e.id
GROUP BY
  e.modalidad, i.codigo_modular, i.nombre, i.departamento, i.provincia,
  i.distrito, i.ugel, i.tipo_ie, e.grado, e.area;

CREATE OR REPLACE VIEW v_resultados_por_pregunta AS
SELECT
  e.id AS evaluacion_id,
  e.modalidad,
  i.codigo_modular,
  i.ugel,
  i.tipo_ie,
  e.grado,
  e.area,
  r.pregunta_codigo,
  COUNT(r.id) AS total_respuestas,
  SUM(CASE WHEN r.valor = 'A' THEN 1 ELSE 0 END) AS adecuadas,
  0 AS parciales,
  SUM(CASE WHEN r.valor IN ('I', 'P') THEN 1 ELSE 0 END) AS inadecuadas,
  SUM(CASE WHEN r.valor = 'O' THEN 1 ELSE 0 END) AS omitidas,
  ROUND(
    CASE
      WHEN COUNT(r.id) > 0
      THEN (SUM(CASE WHEN r.valor = 'A' THEN 1 ELSE 0 END) * 100.0) / COUNT(r.id)
      ELSE 0
    END,
    1
  ) AS porcentaje_logro
FROM evaluaciones e
JOIN instituciones i ON i.codigo_modular = e.codigo_modular
JOIN estudiantes s ON s.evaluacion_id = e.id
JOIN respuestas r ON r.estudiante_id = s.id
GROUP BY e.id, e.modalidad, i.codigo_modular, i.ugel, i.tipo_ie, e.grado, e.area, r.pregunta_codigo;

CREATE OR REPLACE VIEW v_resultados_por_competencia AS
SELECT
  e.modalidad,
  i.codigo_modular,
  i.nombre AS nombre_ie,
  i.ugel,
  i.tipo_ie,
  e.grado,
  e.area,
  c.id AS competencia_id,
  c.orden AS competencia_orden,
  c.nombre AS competencia_nombre,
  COUNT(r.id) AS total_respuestas,
  SUM(CASE WHEN r.valor = 'A' THEN 1 ELSE 0 END) AS adecuadas,
  0 AS parciales,
  SUM(CASE WHEN r.valor IN ('I', 'P') THEN 1 ELSE 0 END) AS inadecuadas,
  SUM(CASE WHEN r.valor = 'O' THEN 1 ELSE 0 END) AS omitidas,
  ROUND(
    CASE
      WHEN COUNT(r.id) > 0
      THEN (SUM(CASE WHEN r.valor = 'A' THEN 1 ELSE 0 END) * 100.0) / COUNT(r.id)
      ELSE 0
    END,
    1
  ) AS porcentaje_adecuadas
FROM evaluaciones e
JOIN instituciones i ON i.codigo_modular = e.codigo_modular
JOIN estudiantes s ON s.evaluacion_id = e.id
JOIN respuestas r ON r.estudiante_id = s.id
JOIN competencias c
  ON c.id = CAST(
    JSON_UNQUOTE(
      JSON_EXTRACT(e.mapa_preguntas, CONCAT('$.\"', r.pregunta_codigo, '\".competencia_id'))
    ) AS UNSIGNED
  )
WHERE e.modalidad = 'EBR_SECUNDARIA'
  AND e.mapa_preguntas IS NOT NULL
GROUP BY
  e.modalidad, i.codigo_modular, i.nombre, i.ugel, i.tipo_ie, e.grado, e.area,
  c.id, c.orden, c.nombre;
