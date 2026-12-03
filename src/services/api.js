/**
 * Capa única de acceso a datos (api.js) para ECRE Diagnóstica 2026 – EBA Avanzado.
 *
 * Se conecta por defecto a /api (servidor Express integrado en puerto 3000)
 * o al backend Flask + MySQL configurando VITE_API_URL en .env.
 */

const rawApiUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '/api';
const API_BASE_URL = rawApiUrl.replace(/\/+$/, '') || '/api';

// Token JWT almacenado únicamente en memoria
let authToken = null;
let currentUser = null;

async function request(path, options = {}) {
  const headers = {
    ...(options.body instanceof FormData
      ? {}
      : { 'Content-Type': 'application/json' }),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let mensaje = `Error HTTP ${response.status}`;
    try {
      const errData = await response.json();
      mensaje = errData.error || errData.msg || mensaje;
    } catch {
      // respuesta no JSON
    }
    throw new Error(mensaje);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response;
}

export const api = {
  setSession(token, user) {
    authToken = token;
    currentUser = user;
  },

  clearSession() {
    authToken = null;
    currentUser = null;
  },

  getCurrentUser() {
    return currentUser;
  },

  // ── AUTENTICACIÓN ──────────────────────────────────────────────────────────
  async login(correo, password, modalidad) {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        correo,
        password,
        ...(modalidad ? { modalidad } : {}),
      }),
    });
    this.setSession(data.access_token, data.usuario);
    return data;
  },

  async loginDemo(usuarioId) {
    const data = await request('/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ usuario_id: usuarioId }),
    });
    this.setSession(data.access_token, data.usuario);
    return data;
  },

  async registro({
    nombre,
    correo,
    password,
    rol,
    modalidad,
    codigo_modular,
    area,
    ugel_asignada,
    institucion_nueva,
  }) {
    const data = await request('/auth/registro', {
      method: 'POST',
      body: JSON.stringify({
        nombre,
        correo,
        password,
        rol,
        modalidad,
        codigo_modular,
        area,
        ...(ugel_asignada ? { ugel_asignada } : {}),
        ...(institucion_nueva ? { institucion_nueva } : {}),
      }),
    });
    this.setSession(data.access_token, data.usuario);
    return data;
  },

  // ── INSTITUCIONES Y CONFIGURACIÓN ──────────────────────────────────────────
  async buscarInstitucion(codigoModular) {
    return request(`/instituciones/${encodeURIComponent(codigoModular)}`);
  },

  async listarInstituciones(modalidad) {
    const qs = modalidad ? `?modalidad=${encodeURIComponent(modalidad)}` : '';
    return request(`/instituciones${qs}`);
  },

  async crearInstitucion(payload) {
    return request('/admin/instituciones', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async obtenerSistemaConfig() {
    return request('/sistema/config');
  },

  async actualizarSistemaConfig(config) {
    return request('/admin/sistema-config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },

  async obtenerCompetencias() {
    return request('/competencias');
  },

  async obtenerPlantillaPreguntas() {
    return request('/plantilla-preguntas');
  },

  async actualizarPlantillaPreguntas(plantilla) {
    return request('/admin/plantilla-preguntas', {
      method: 'PUT',
      body: JSON.stringify({ plantilla }),
    });
  },

  async obtenerConfigNiveles() {
    return request('/config-niveles');
  },

  async actualizarConfigNiveles(nivelesActualizados) {
    return request('/admin/config-niveles', {
      method: 'PUT',
      body: JSON.stringify({ niveles: nivelesActualizados }),
    });
  },

  // ── EVALUACIONES (DOCENTE) ─────────────────────────────────────────────────
  async listarEvaluaciones(modalidad) {
    const qs = modalidad ? `?modalidad=${encodeURIComponent(modalidad)}` : '';
    return request(`/evaluaciones${qs}`);
  },

  async obtenerEvaluacion(id) {
    return request(`/evaluaciones/${id}`);
  },

  async crearEvaluacion(payload) {
    return request('/evaluaciones', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async actualizarEvaluacion(id, payload) {
    return request(`/evaluaciones/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async eliminarEvaluacion(id) {
    return request(`/evaluaciones/${id}`, { method: 'DELETE' });
  },

  // ── ESTUDIANTES Y RESPUESTAS ───────────────────────────────────────────────
  async guardarEstudiante(evaluacionId, estudiante) {
    if (estudiante.id) {
      return request(`/evaluaciones/${evaluacionId}/estudiantes/${estudiante.id}`, {
        method: 'PUT',
        body: JSON.stringify(estudiante),
      });
    }
    return request(`/evaluaciones/${evaluacionId}/estudiantes`, {
      method: 'POST',
      body: JSON.stringify(estudiante),
    });
  },

  async guardarMatrizCompleta(evaluacionId, estudiantesActualizados) {
    return request(`/evaluaciones/${evaluacionId}/estudiantes/lote`, {
      method: 'PUT',
      body: JSON.stringify({ estudiantes: estudiantesActualizados }),
    });
  },

  async eliminarEstudiante(evaluacionId, estudianteId) {
    return request(`/evaluaciones/${evaluacionId}/estudiantes/${estudianteId}`, {
      method: 'DELETE',
    });
  },

  // ── MODELO PDF ─────────────────────────────────────────────────────────────
  async subirPdf(evaluacionId, file) {
    const formData = new FormData();
    formData.append('archivo', file);
    return request(`/evaluaciones/${evaluacionId}/pdf`, {
      method: 'POST',
      body: formData,
    });
  },

  async eliminarPdf(evaluacionId) {
    return request(`/evaluaciones/${evaluacionId}/pdf`, {
      method: 'DELETE',
    });
  },

  // ── DIRECTIVO (I.E.) ───────────────────────────────────────────────────────
  async obtenerFichaIE(codigoModular) {
    return request(`/ie/${encodeURIComponent(codigoModular)}/ficha`);
  },

  async guardarFichaIE(codigoModular, payload) {
    return request(`/ie/${encodeURIComponent(codigoModular)}/ficha`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async obtenerConsolidadoIE(codigoModular, modalidad) {
    const qs = modalidad ? `?modalidad=${encodeURIComponent(modalidad)}` : '';
    return request(`/ie/${encodeURIComponent(codigoModular)}/consolidado${qs}`);
  },

  async enviarConsolidadoIE(codigoModular) {
    return request(`/ie/${encodeURIComponent(codigoModular)}/enviar`, {
      method: 'POST',
    });
  },

  // ── UGEL Y ADMIN ───────────────────────────────────────────────────────────
  async obtenerConsolidadoUGEL(filtros = {}) {
    const params = new URLSearchParams();
    Object.entries(filtros).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    const qs = params.toString();
    return request(`/ugel/consolidado${qs ? `?${qs}` : ''}`);
  },

  async listarUsuariosAdmin() {
    return request('/admin/usuarios');
  },

  async crearUsuarioUgel({
    nombre,
    correo,
    password,
    rol = 'ugel',
    modalidad = 'EBA',
    ugel_asignada = 'TODAS',
  }) {
    return request('/admin/usuarios', {
      method: 'POST',
      body: JSON.stringify({ nombre, correo, password, rol, modalidad, ugel_asignada }),
    });
  },
};
