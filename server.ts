import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  MOCK_CAPACIDADES,
  MOCK_COMPETENCIAS,
  MOCK_CONFIG_NIVELES,
  MOCK_ESTUDIANTES,
  MOCK_EVALUACIONES,
  MOCK_FICHAS_IE,
  MOCK_INSTITUCIONES,
  MOCK_PLANTILLA_PREGUNTAS,
  MOCK_USUARIOS,
} from './src/services/mockData';
import {
  calcularResumenEvaluacion,
  consolidarBloques,
  filtrarCompetenciasPorModalidad,
  generarEstructuraTextosDefault,
  preguntasPorDefecto,
} from './src/utils/calculations';
import {
  AREAS_POR_MODALIDAD,
  GRADOS_POR_MODALIDAD,
  MODALIDADES_CONFIG,
  MODALIDADES_LISTA,
  UGELES_REGION_ICA,
} from './src/types/ecre';
import type {
  AreaEvaluacion,
  AreaUsuario,
  AsignacionPreguntaDocente,
  Capacidad,
  Competencia,
  ConfigNivel,
  ConsolidadoItem,
  Estudiante,
  Evaluacion,
  FichaIEGrado,
  GradoEscolar,
  Institucion,
  ModalidadEducativa,
  PlantillaPregunta,
  RolUsuario,
  SistemaConfig,
  Usuario,
} from './src/types/ecre';

dotenv.config();

const PORT =
  process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT || 3000)
    : 3000;
const JWT_SECRET =
  process.env.JWT_SECRET_KEY ||
  process.env.SECRET_KEY ||
  crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'ecre_db_v5.json');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads_pdf');
const CODIGOS_OFICIALES_FILE = path.resolve(
  process.cwd(),
  'src/data/codigosModularesOficiales.json'
);

interface InstitucionOficialEntry extends Institucion {
  estado?: string;
  forma_atencion?: string;
}

const CODIGOS_OFICIALES_LIST: InstitucionOficialEntry[] = fs.existsSync(
  CODIGOS_OFICIALES_FILE
)
  ? (JSON.parse(
      fs.readFileSync(CODIGOS_OFICIALES_FILE, 'utf-8')
    ) as InstitucionOficialEntry[])
  : [];

const CODIGOS_OFICIALES_MAP = new Map<string, InstitucionOficialEntry>(
  CODIGOS_OFICIALES_LIST.map((item) => [item.codigo_modular, item])
);

const INSTITUCIONES_SEED_CATALOGO: Institucion[] = (() => {
  const mapa = new Map<string, Institucion>();
  for (const inst of MOCK_INSTITUCIONES) {
    mapa.set(inst.codigo_modular, { ...inst });
  }
  for (const item of CODIGOS_OFICIALES_LIST) {
    if (
      item.estado?.toLowerCase() === 'activo' &&
      (item.modalidad === 'EBA' ||
        item.modalidad === 'EBR_PRIMARIA' ||
        item.modalidad === 'EBR_SECUNDARIA') &&
      !(
        item.modalidad === 'EBA' &&
        (item.nivel_modalidad || '').toLowerCase().includes('secundaria de adultos')
      )
    ) {
      mapa.set(item.codigo_modular, {
        codigo_modular: item.codigo_modular,
        nombre: item.nombre,
        modalidad: item.modalidad,
        nivel_modalidad: item.nivel_modalidad,
        gestion: item.gestion,
        tipo_ie: item.tipo_ie,
        direccion: item.direccion || '',
        departamento: item.departamento,
        provincia: item.provincia,
        distrito: item.distrito,
        ugel: item.ugel,
        centro_poblado: item.centro_poblado,
        codigo_local: item.codigo_local,
        estado: item.estado,
        forma_atencion: item.forma_atencion,
      });
    }
  }
  return Array.from(mapa.values());
})();

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

interface UsuarioRecord extends Usuario {
  password_hash: string;
}

interface DatabaseState {
  usuarios: UsuarioRecord[];
  instituciones: Institucion[];
  competencias: Competencia[];
  capacidades: Capacidad[];
  plantillaPreguntas: PlantillaPregunta[];
  configNiveles: ConfigNivel[];
  sistemaConfig: SistemaConfig;
  evaluaciones: Evaluacion[];
  estudiantes: Estudiante[];
  fichasIe: FichaIEGrado[];
  nextIds: {
    usuario: number;
    evaluacion: number;
    estudiante: number;
    plantilla: number;
    fichaIe: number;
  };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function createInitialDb(): DatabaseState {
  return {
    usuarios: MOCK_USUARIOS.map((u) => ({
      id: u.id,
      nombre: u.nombre,
      correo: u.correo,
      rol: u.rol,
      modalidad: u.modalidad ?? null,
      codigo_modular: u.codigo_modular,
      area: u.area,
      ugel_asignada: u.ugel_asignada,
      creado_en: u.creado_en,
      password_hash: hashPassword(u.password_demo),
    })),
    instituciones: INSTITUCIONES_SEED_CATALOGO.map((i) => ({ ...i })),
    competencias: MOCK_COMPETENCIAS.map((c) => ({ ...c })),
    capacidades: MOCK_CAPACIDADES.map((cp) => ({ ...cp })),
    plantillaPreguntas: MOCK_PLANTILLA_PREGUNTAS.map((p) => ({ ...p })),
    configNiveles: MOCK_CONFIG_NIVELES.map((c) => ({ ...c })),
    sistemaConfig: { habilitar_escritura: true },
    evaluaciones: MOCK_EVALUACIONES.map((e) => ({
      ...e,
      estructura_textos: e.estructura_textos
        ? e.estructura_textos.map((t) => ({ ...t }))
        : null,
      mapa_preguntas: e.mapa_preguntas ? { ...e.mapa_preguntas } : null,
    })),
    estudiantes: MOCK_ESTUDIANTES.map((s) => ({
      ...s,
      respuestas: { ...s.respuestas },
    })),
    fichasIe: MOCK_FICHAS_IE.map((f) => ({ ...f })),
    nextIds: {
      usuario: 30,
      evaluacion: 400,
      estudiante: 6000,
      plantilla: 900,
      fichaIe: 100,
    },
  };
}

function loadDb(): DatabaseState {
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseState;
    const competenciasActuales = MOCK_COMPETENCIAS.map((c) => ({ ...c }));
    parsed.competencias = competenciasActuales;
    parsed.capacidades = [];
    if (!parsed.configNiveles || parsed.configNiveles.some((c) => c.porcentaje_max > 10)) {
      parsed.configNiveles = MOCK_CONFIG_NIVELES.map((c) => ({ ...c }));
    }
    parsed.instituciones = parsed.instituciones || [];
    const existingCodes = new Set(parsed.instituciones.map((i) => i.codigo_modular));
    for (const instSeed of INSTITUCIONES_SEED_CATALOGO) {
      if (!existingCodes.has(instSeed.codigo_modular)) {
        parsed.instituciones.push({ ...instSeed });
        existingCodes.add(instSeed.codigo_modular);
      }
    }
    parsed.usuarios = parsed.usuarios || [];
    for (const uMock of MOCK_USUARIOS) {
      if (
        !parsed.usuarios.some(
          (u) => u.id === uMock.id || u.correo.toLowerCase() === uMock.correo.toLowerCase()
        )
      ) {
        parsed.usuarios.push({
          id: uMock.id,
          nombre: uMock.nombre,
          correo: uMock.correo,
          rol: uMock.rol,
          modalidad: uMock.modalidad ?? null,
          codigo_modular: uMock.codigo_modular,
          area: uMock.area,
          ugel_asignada: uMock.ugel_asignada,
          creado_en: uMock.creado_en,
          password_hash: hashPassword(uMock.password_demo),
        });
      }
    }
    parsed.evaluaciones = (parsed.evaluaciones || []).map((ev) => {
      const mod = ev.modalidad || 'EBA';
      if (mod === 'EBA') {
        const esLectura = ev.area === 'lectura';
        return {
          ...ev,
          usa_parcial: true,
          num_preguntas: 10,
          estructura_textos: esLectura
            ? generarEstructuraTextosDefault(3, null, 'EBA', ev.grado)
            : null,
          mapa_preguntas: null,
        };
      }
      if (mod !== 'EBR_SECUNDARIA') {
        return { ...ev, usa_parcial: true, mapa_preguntas: null };
      }
      if (ev.area === 'lectura' || ev.area === 'matematica') {
        const esLectura = ev.area === 'lectura';
        return {
          ...ev,
          usa_parcial: true,
          num_preguntas: preguntasPorDefecto(ev.area, ev.grado, 'EBR_SECUNDARIA'),
          estructura_textos: esLectura
            ? generarEstructuraTextosDefault(3, null, 'EBR_SECUNDARIA', ev.grado)
            : null,
          mapa_preguntas: null,
        };
      }
      const compValidas = filtrarCompetenciasPorModalidad(
        competenciasActuales,
        ev.area,
        mod
      );
      const compIds = new Set(compValidas.map((c) => c.id));
      const mapaLimpio: Record<string, AsignacionPreguntaDocente> = {};
      if (ev.mapa_preguntas && typeof ev.mapa_preguntas === 'object') {
        for (const [codigo, val] of Object.entries(ev.mapa_preguntas)) {
          if (!val || typeof val !== 'object') continue;
          const compId = Number(val.competencia_id);
          if (!compIds.has(compId)) continue;
          mapaLimpio[codigo] = { competencia_id: compId, capacidad_id: null };
        }
      }
      return {
        ...ev,
        usa_parcial: true,
        mapa_preguntas: Object.keys(mapaLimpio).length > 0 ? mapaLimpio : null,
      };
    });
    return parsed;
  } catch {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

let db: DatabaseState = loadDb();

function saveDb() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): Buffer {
  const pad = input.length % 4 ? '='.repeat(4 - (input.length % 4)) : '';
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64');
}

interface JwtPayload {
  sub: number;
  rol: RolUsuario;
  modalidad: ModalidadEducativa | null;
  codigo_modular: string | null;
  area: string | null;
  ugel_asignada: string | null;
  exp: number;
}

function signToken(usuario: Usuario): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload: JwtPayload = {
    sub: usuario.id,
    rol: usuario.rol,
    modalidad: usuario.modalidad ?? null,
    codigo_modular: usuario.codigo_modular,
    area: usuario.area,
    ugel_asignada: usuario.ugel_asignada,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest();
  return `${header}.${body}.${base64UrlEncode(sig)}`;
}

function verifyToken(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(body).toString('utf-8')) as JwtPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  user?: JwtPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesión inválida o expirada. Inicie sesión nuevamente.' });
    return;
  }
  req.user = payload;
  next();
}

function sanitizeUsuario(u: UsuarioRecord): Usuario {
  const { password_hash: _omit, ...safe } = u;
  return safe;
}

function enrichEvaluacion(ev: Evaluacion): Evaluacion {
  const inst = db.instituciones.find((i) => i.codigo_modular === ev.codigo_modular);
  const ests = db.estudiantes
    .filter((s) => s.evaluacion_id === ev.id)
    .sort((a, b) => a.orden - b.orden);
  return {
    ...ev,
    institucion: inst,
    estudiantes: ests,
  };
}

function buildConsolidadoItems(evalList: Evaluacion[]): ConsolidadoItem[] {
  return evalList.map((ev) => {
    const inst =
      db.instituciones.find((i) => i.codigo_modular === ev.codigo_modular) ||
      db.instituciones[0];
    const ests = db.estudiantes
      .filter((s) => s.evaluacion_id === ev.id)
      .sort((a, b) => a.orden - b.orden);
    const resumen = calcularResumenEvaluacion(
      ev,
      ests,
      db.configNiveles,
      db.competencias,
      db.plantillaPreguntas,
      db.capacidades
    );
    return {
      evaluacion: { ...ev, institucion: inst, estudiantes: ests },
      institucion: inst,
      resumen,
    };
  });
}

function parseModalidad(val: unknown, fallback: ModalidadEducativa = 'EBA'): ModalidadEducativa {
  const s = String(val || '').trim() as ModalidadEducativa;
  return MODALIDADES_LISTA.includes(s) ? s : fallback;
}

function sanitizarMapaPreguntas(
  rawMapa: unknown,
  modalidad: ModalidadEducativa,
  area: AreaEvaluacion
): Record<string, AsignacionPreguntaDocente> | null {
  if (modalidad !== 'EBR_SECUNDARIA') {
    return null;
  }
  if (!rawMapa || typeof rawMapa !== 'object' || Array.isArray(rawMapa)) {
    return null;
  }
  const compValidas = filtrarCompetenciasPorModalidad(db.competencias, area, modalidad);
  const compIds = new Set(compValidas.map((c) => c.id));

  const limpio: Record<string, AsignacionPreguntaDocente> = {};
  for (const [codigo, val] of Object.entries(rawMapa as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const obj = val as { competencia_id?: unknown };
    const compId = Number(obj.competencia_id);
    if (!compIds.has(compId)) continue;
    limpio[codigo] = { competencia_id: compId, capacidad_id: null };
  }
  return Object.keys(limpio).length > 0 ? limpio : null;
}

function parseMultipartSingleFile(
  buffer: Buffer,
  contentType: string
): { filename: string; data: Buffer } | null {
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!match) return null;
  const boundary = `--${match[1] || match[2]}`;
  const rawStr = buffer.toString('latin1');
  const parts = rawStr.split(boundary);

  for (const part of parts) {
    if (!part.includes('filename=')) continue;
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) continue;
    const headers = part.slice(0, headerEnd);
    const nameMatch = headers.match(/filename="([^"]+)"/i);
    const filename = nameMatch ? nameMatch[1] : 'modelo.pdf';
    let bodyLatin1 = part.slice(headerEnd + 4);
    if (bodyLatin1.endsWith('\r\n')) {
      bodyLatin1 = bodyLatin1.slice(0, -2);
    }
    return {
      filename,
      data: Buffer.from(bodyLatin1, 'latin1'),
    };
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', sistema: 'ECRE Diagnóstica 2026 - EBA Avanzado' });
  });

  // ── AUTENTICACIÓN ──────────────────────────────────────────────────────────
  app.post('/api/auth/login', (req, res) => {
    const correo = String(req.body?.correo || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const modalidadSolicitada = req.body?.modalidad
      ? parseModalidad(req.body.modalidad, 'EBA')
      : null;

    const user = db.usuarios.find((u) => u.correo.toLowerCase() === correo);
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
      return;
    }

    if (
      user.rol !== 'admin' &&
      modalidadSolicitada &&
      user.modalidad &&
      user.modalidad !== modalidadSolicitada
    ) {
      res.status(403).json({
        error: `Esta cuenta (${user.rol.toUpperCase()}) pertenece exclusivamente a ${MODALIDADES_CONFIG[user.modalidad].nombre}. Regrese al selector inicial y elija esa modalidad.`,
      });
      return;
    }

    const safe = sanitizeUsuario(user);
    res.json({ access_token: signToken(safe), usuario: safe });
  });

  app.post('/api/auth/demo', (req, res) => {
    const usuarioId = Number(req.body?.usuario_id);
    const user = db.usuarios.find((u) => u.id === usuarioId);
    if (!user) {
      res.status(404).json({ error: 'Perfil de demostración no encontrado.' });
      return;
    }
    const safe = sanitizeUsuario(user);
    res.json({ access_token: signToken(safe), usuario: safe });
  });

  app.post('/api/auth/registro', (req, res) => {
    const nombre = String(req.body?.nombre || '').trim();
    const correo = String(req.body?.correo || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const rolRaw = String(req.body?.rol || 'docente').trim().toLowerCase();
    const rol: RolUsuario =
      rolRaw === 'directivo' ? 'directivo' : rolRaw === 'ugel' ? 'ugel' : 'docente';
    const modalidad = parseModalidad(req.body?.modalidad, 'EBA');
    const areasPermitidas = AREAS_POR_MODALIDAD[modalidad];
    const areasRegistroPermitidas: AreaUsuario[] =
      modalidad === 'EBR_SECUNDARIA'
        ? ['matematica', 'comunicacion']
        : areasPermitidas;
    const codigoModular = rol === 'ugel' ? null : String(req.body?.codigo_modular || '').trim();
    const areaRaw = req.body?.area || areasRegistroPermitidas[0];
    const area = rol === 'docente' ? areaRaw : null;
    const ugelRaw = String(req.body?.ugel_asignada || 'UGEL ICA').trim().toUpperCase();
    const ugelAsignada =
      rol === 'ugel'
        ? UGELES_REGION_ICA.includes(ugelRaw as (typeof UGELES_REGION_ICA)[number])
          ? ugelRaw
          : 'UGEL ICA'
        : null;

    if (nombre.length < 3) {
      res.status(400).json({ error: 'Ingrese sus apellidos y nombres completos.' });
      return;
    }
    if (!correo.includes('@') || !correo.includes('.')) {
      res.status(400).json({ error: 'Ingrese un correo electrónico válido.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }
    if (rol !== 'ugel') {
      if (!codigoModular || !/^\d{7}$/.test(codigoModular)) {
        res.status(400).json({ error: 'Ingrese un código modular válido (7 dígitos).' });
        return;
      }
      if (!db.instituciones.some((i) => i.codigo_modular === codigoModular)) {
        const oficial = CODIGOS_OFICIALES_MAP.get(codigoModular);
        if (oficial) {
          const modIe = parseModalidad(oficial.modalidad, modalidad);
          db.instituciones.push({
            ...oficial,
            modalidad: modIe,
            nivel_modalidad:
              oficial.nivel_modalidad || MODALIDADES_CONFIG[modIe].nivelInstitucionLabel,
          });
        } else {
          const nuevaIe = req.body?.institucion_nueva;
          const nombreIe = String(nuevaIe?.nombre || '').trim().toUpperCase();
          const depIe = String(nuevaIe?.departamento || '').trim().toUpperCase();
          const provIe = String(nuevaIe?.provincia || '').trim().toUpperCase();
          const distIe = String(nuevaIe?.distrito || '').trim().toUpperCase();
          if (nombreIe.length < 3 || !depIe || !provIe || !distIe) {
            res.status(400).json({
              error:
                'Código modular nuevo: complete Nombre de I.E., Departamento, Provincia y Distrito para registrarla.',
            });
            return;
          }
          const gestionIe = String(nuevaIe?.gestion || 'Pública - Sector Educación').trim();
          const tipoIe: 'PÚBLICA' | 'PRIVADA' = gestionIe.toUpperCase().includes('PRIVAD')
            ? 'PRIVADA'
            : 'PÚBLICA';
          db.instituciones.push({
            codigo_modular: codigoModular,
            nombre: nombreIe,
            modalidad,
            nivel_modalidad: MODALIDADES_CONFIG[modalidad].nivelInstitucionLabel,
            gestion: gestionIe,
            tipo_ie: tipoIe,
            direccion: String(nuevaIe?.direccion || '').trim(),
            departamento: depIe,
            provincia: provIe,
            distrito: distIe,
            ugel: String(nuevaIe?.ugel || `UGEL ${provIe}`).trim().toUpperCase(),
            centro_poblado: distIe,
            codigo_local: '',
          });
        }
      }
    }
    if (rol === 'docente' && !areasRegistroPermitidas.includes(area as AreaUsuario)) {
      res.status(400).json({ error: `Área no permitida para la modalidad ${MODALIDADES_CONFIG[modalidad].nombre}.` });
      return;
    }
    if (db.usuarios.some((u) => u.correo.toLowerCase() === correo)) {
      res.status(409).json({ error: 'Ya existe una cuenta registrada con este correo.' });
      return;
    }

    const nuevo: UsuarioRecord = {
      id: db.nextIds.usuario++,
      nombre,
      correo,
      rol,
      modalidad,
      codigo_modular: codigoModular,
      area: area as AreaUsuario | null,
      ugel_asignada: ugelAsignada,
      creado_en: new Date().toISOString(),
      password_hash: hashPassword(password),
    };
    db.usuarios.push(nuevo);
    saveDb();

    const safe = sanitizeUsuario(nuevo);
    res.status(201).json({ access_token: signToken(safe), usuario: safe });
  });

  // ── CATÁLOGO DE INSTITUCIONES ──────────────────────────────────────────────
  app.get('/api/instituciones', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol === 'directivo') {
      res.json(
        db.instituciones.filter((i) => i.codigo_modular === req.user!.codigo_modular)
      );
      return;
    }
    if (req.user?.rol === 'ugel') {
      const ugelAsig = String(req.user.ugel_asignada || 'TODAS').trim().toUpperCase();
      res.json(
        db.instituciones.filter((i) => {
          if (req.user!.modalidad && (i.modalidad || 'EBA') !== req.user!.modalidad) {
            return false;
          }
          if (ugelAsig && ugelAsig !== 'TODAS' && i.ugel.toUpperCase() !== ugelAsig) {
            return false;
          }
          return true;
        })
      );
      return;
    }
    const modParam = String(req.query?.modalidad || '').trim();
    if (MODALIDADES_LISTA.includes(modParam as ModalidadEducativa)) {
      res.json(db.instituciones.filter((i) => (i.modalidad || 'EBA') === modParam));
      return;
    }
    res.json(db.instituciones);
  });

  app.get('/api/instituciones/:codigo', (req, res) => {
    const codigo = String(req.params.codigo || '').trim();
    if (!/^\d{7}$/.test(codigo)) {
      res.status(400).json({ error: 'El código modular debe tener 7 dígitos.' });
      return;
    }
    const oficial = CODIGOS_OFICIALES_MAP.get(codigo);
    const inst = db.instituciones.find((i) => i.codigo_modular === codigo);
    if (inst) {
      res.json({
        ...inst,
        ...(oficial
          ? {
              estado: oficial.estado || 'Activo',
              forma_atencion: oficial.forma_atencion || '',
              nivel_modalidad: oficial.nivel_modalidad || inst.nivel_modalidad,
            }
          : {}),
      });
      return;
    }
    if (oficial) {
      res.json(oficial);
      return;
    }
    res.status(404).json({ error: 'Código no encontrado, contacte a la UGEL' });
  });

  // ── CONFIGURACIÓN, COMPETENCIAS, CAPACIDADES Y PLANTILLAS ──────────────────
  app.get('/api/sistema/config', requireAuth, (_req, res) => {
    res.json(db.sistemaConfig);
  });

  app.put('/api/admin/sistema-config', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol !== 'admin') {
      res.status(403).json({ error: 'Acceso exclusivo para administrador.' });
      return;
    }
    if (typeof req.body?.habilitar_escritura === 'boolean') {
      db.sistemaConfig.habilitar_escritura = req.body.habilitar_escritura;
      saveDb();
    }
    res.json(db.sistemaConfig);
  });

  app.get('/api/competencias', requireAuth, (_req, res) => {
    res.json(db.competencias);
  });

  app.get('/api/capacidades', requireAuth, (_req, res) => {
    res.json(db.capacidades);
  });

  app.get('/api/plantilla-preguntas', requireAuth, (_req, res) => {
    res.json(db.plantillaPreguntas);
  });

  app.put('/api/admin/plantilla-preguntas', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol !== 'admin') {
      res.status(403).json({ error: 'Acceso exclusivo para administrador.' });
      return;
    }
    const lista = req.body?.plantilla;
    if (!Array.isArray(lista)) {
      res.status(400).json({ error: 'Plantilla inválida.' });
      return;
    }
    for (const item of lista) {
      if (item?.modalidad === 'EBR_SECUNDARIA') {
        res.status(400).json({
          error:
            'En EBR Secundaria, Lectura y Matemática usan la matriz oficial fija y Escritura permite asignación manual del docente.',
        });
        return;
      }
      const target = db.plantillaPreguntas.find((p) => p.id === Number(item.id));
      if (target && (target.modalidad || 'EBA') !== 'EBR_SECUNDARIA' && item.competencia_id) {
        target.competencia_id = Number(item.competencia_id);
        target.capacidad_id = null;
      }
    }
    saveDb();
    res.json(db.plantillaPreguntas);
  });

  app.get('/api/config-niveles', requireAuth, (_req, res) => {
    res.json(db.configNiveles);
  });

  app.put('/api/admin/config-niveles', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol === 'ugel') {
      res.status(403).json({ error: 'El perfil UGEL es de solo lectura.' });
      return;
    }
    const lista = req.body?.niveles;
    if (!Array.isArray(lista)) {
      res.status(400).json({ error: 'Formato de niveles inválido.' });
      return;
    }
    for (const item of lista) {
      const target = db.configNiveles.find((c) => c.id === Number(item.id));
      if (target) {
        const pmin = Number(item.porcentaje_min);
        const pmax = Number(item.porcentaje_max);
        if (pmin < 0 || pmax > 10 || pmin > pmax) {
          res.status(400).json({ error: 'Rango de respuestas inválido (0-10).' });
          return;
        }
        target.porcentaje_min = pmin;
        target.porcentaje_max = pmax;
      }
    }
    saveDb();
    res.json(db.configNiveles);
  });

  // ── EVALUACIONES (DOCENTE) ─────────────────────────────────────────────────
  app.get('/api/evaluaciones', requireAuth, (req: AuthedRequest, res) => {
    let lista = db.evaluaciones;
    const modParam = String(req.query?.modalidad || '').trim();
    if (req.user?.rol === 'docente') {
      lista = lista.filter((e) => e.usuario_id === req.user?.sub);
    } else if (req.user?.rol === 'directivo') {
      lista = lista.filter(
        (e) =>
          e.codigo_modular === req.user?.codigo_modular &&
          (!req.user?.modalidad || (e.modalidad || 'EBA') === req.user.modalidad)
      );
    } else if (req.user?.rol === 'ugel') {
      const ugelAsig = String(req.user.ugel_asignada || 'TODAS').trim().toUpperCase();
      lista = lista.filter((e) => {
        if (req.user!.modalidad && (e.modalidad || 'EBA') !== req.user!.modalidad) {
          return false;
        }
        if (ugelAsig && ugelAsig !== 'TODAS') {
          const inst = db.instituciones.find((i) => i.codigo_modular === e.codigo_modular);
          if (inst && inst.ugel.toUpperCase() !== ugelAsig) return false;
        }
        return true;
      });
    }
    if (
      req.user?.rol !== 'ugel' &&
      req.user?.rol !== 'directivo' &&
      MODALIDADES_LISTA.includes(modParam as ModalidadEducativa)
    ) {
      lista = lista.filter((e) => (e.modalidad || 'EBA') === modParam);
    }
    lista = lista.filter((e) => {
      const mod = e.modalidad || 'EBA';
      return AREAS_POR_MODALIDAD[mod].includes(e.area);
    });
    const enriquecidas = lista
      .map(enrichEvaluacion)
      .sort(
        (a, b) =>
          new Date(b.actualizado_en).getTime() -
          new Date(a.actualizado_en).getTime()
      );
    res.json(enriquecidas);
  });

  app.get('/api/evaluaciones/:id', requireAuth, (req: AuthedRequest, res) => {
    const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
    if (!ev) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    if (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) {
      res.status(403).json({ error: 'Sin permisos sobre esta ficha.' });
      return;
    }
    if (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular) {
      res.status(403).json({ error: 'Solo puede consultar fichas de su I.E.' });
      return;
    }
    if (req.user?.rol === 'ugel') {
      if (req.user.modalidad && (ev.modalidad || 'EBA') !== req.user.modalidad) {
        res.status(403).json({ error: 'Esta ficha pertenece a otra modalidad educativa.' });
        return;
      }
      const ugelAsig = String(req.user.ugel_asignada || 'TODAS').trim().toUpperCase();
      if (ugelAsig && ugelAsig !== 'TODAS') {
        const inst = db.instituciones.find((i) => i.codigo_modular === ev.codigo_modular);
        if (inst && inst.ugel.toUpperCase() !== ugelAsig) {
          res.status(403).json({ error: `Esta ficha pertenece a otra jurisdicción (${inst.ugel}).` });
          return;
        }
      }
    }
    res.json(enrichEvaluacion(ev));
  });

  app.post('/api/evaluaciones', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol === 'ugel') {
      res.status(403).json({ error: 'El perfil UGEL es de solo lectura.' });
      return;
    }

    const body = req.body || {};
    const codigoModular = String(body.codigo_modular || '').trim();
    const instExistente = db.instituciones.find((i) => i.codigo_modular === codigoModular);
    const modalidad = parseModalidad(
      body.modalidad || instExistente?.modalidad || req.user?.modalidad,
      'EBA'
    );
    if (req.user?.rol === 'docente' && req.user.modalidad && modalidad !== req.user.modalidad) {
      res.status(403).json({ error: 'No puede crear fichas para otra modalidad educativa.' });
      return;
    }
    if (req.user?.rol === 'directivo' && codigoModular !== req.user.codigo_modular) {
      res.status(403).json({ error: 'El directivo solo puede gestionar fichas de su I.E.' });
      return;
    }
    const gradosPermitidos = GRADOS_POR_MODALIDAD[modalidad];
    const areasPermitidas = AREAS_POR_MODALIDAD[modalidad];

    const gradoInput = String(body.grado || MODALIDADES_CONFIG[modalidad].gradoDefecto) as GradoEscolar;
    if (!gradosPermitidos.includes(gradoInput)) {
      res.status(400).json({
        error: `El grado ${gradoInput} no corresponde a la modalidad ${MODALIDADES_CONFIG[modalidad].nombre}. Grados válidos: ${gradosPermitidos.join(', ')}.`,
      });
      return;
    }
    const grado = gradoInput;

    const seccion = String(body.seccion || '').trim().toUpperCase();
    const areaRaw = String(body.area || '').trim();
    if (!areaRaw) {
      res.status(400).json({
        error: 'Seleccione el área de evaluación para esta ficha.',
      });
      return;
    }
    if (!areasPermitidas.includes(areaRaw as AreaEvaluacion)) {
      res.status(400).json({
        error: `El área ${areaRaw} no está habilitada para la modalidad ${MODALIDADES_CONFIG[modalidad].nombre}.`,
      });
      return;
    }
    const area = areaRaw as AreaEvaluacion;
    if (req.user?.rol === 'docente' && req.user.area) {
      if (req.user.area === 'comunicacion') {
        if (area !== 'lectura' && area !== 'escritura') {
          res.status(403).json({
            error: 'Un docente de Comunicación solo puede crear fichas de Comprensión Lectora o Producción Escrita.',
          });
          return;
        }
      } else if (req.user.area !== area) {
        res.status(403).json({
          error: 'No puede crear fichas de un área curricular distinta a su especialidad.',
        });
        return;
      }
    }

    if (!/^\d{7}$/.test(codigoModular)) {
      res.status(400).json({ error: 'El código modular debe tener 7 dígitos.' });
      return;
    }
    if (!instExistente) {
      const oficial = CODIGOS_OFICIALES_MAP.get(codigoModular);
      if (oficial) {
        const modIe = parseModalidad(oficial.modalidad, modalidad);
        db.instituciones.push({
          ...oficial,
          modalidad: modIe,
          nivel_modalidad:
            oficial.nivel_modalidad || MODALIDADES_CONFIG[modIe].nivelInstitucionLabel,
        });
      } else {
        const nuevaIe = body.institucion_nueva;
        const nombreIe = String(nuevaIe?.nombre || '').trim().toUpperCase();
        const depIe = String(nuevaIe?.departamento || '').trim().toUpperCase();
        const provIe = String(nuevaIe?.provincia || '').trim().toUpperCase();
        const distIe = String(nuevaIe?.distrito || '').trim().toUpperCase();
        if (nombreIe.length < 3 || !depIe || !provIe || !distIe) {
          res.status(400).json({
            error:
              'I.E. nueva: complete Nombre de I.E., Departamento, Provincia y Distrito para registrarla.',
          });
          return;
        }
        const gestionIe = String(nuevaIe?.gestion || 'Pública - Sector Educación').trim();
        const tipoIe: 'PÚBLICA' | 'PRIVADA' = gestionIe.toUpperCase().includes('PRIVAD')
          ? 'PRIVADA'
          : 'PÚBLICA';
        db.instituciones.push({
          codigo_modular: codigoModular,
          nombre: nombreIe,
          modalidad,
          nivel_modalidad: MODALIDADES_CONFIG[modalidad].nivelInstitucionLabel,
          gestion: gestionIe,
          tipo_ie: tipoIe,
          direccion: String(nuevaIe?.direccion || '').trim(),
          departamento: depIe,
          provincia: provIe,
          distrito: distIe,
          ugel: String(nuevaIe?.ugel || `UGEL ${provIe}`).trim().toUpperCase(),
          centro_poblado: distIe,
          codigo_local: '',
        });
      }
    }
    if (!seccion) {
      res.status(400).json({ error: 'Seleccione una sección.' });
      return;
    }

    const matriculados = Number(body.matriculados);
    const evaluados = Number(body.evaluados);
    const docenteAplicador = String(body.docente_aplicador || '').trim();
    const observacion = String(body.observacion || '').trim();

    if (!Number.isInteger(matriculados) || !Number.isInteger(evaluados) || evaluados <= 0 || evaluados > matriculados) {
      res.status(400).json({ error: 'Evaluados debe ser mayor a 0 y menor o igual a matriculados.' });
      return;
    }
    if (docenteAplicador.length < 3) {
      res.status(400).json({ error: 'Ingrese el nombre del docente aplicador.' });
      return;
    }

    const ahora = new Date().toISOString();
    const estructuraTextos =
      area === 'lectura'
        ? modalidad === 'EBA'
          ? generarEstructuraTextosDefault(3, null, 'EBA', grado)
          : modalidad === 'EBR_SECUNDARIA'
            ? generarEstructuraTextosDefault(3, null, 'EBR_SECUNDARIA', grado)
            : body.estructura_textos ||
              generarEstructuraTextosDefault(3, null, modalidad, grado)
        : null;
    const numPreguntas =
      modalidad === 'EBA'
        ? 10
        : modalidad === 'EBR_SECUNDARIA' && (area === 'lectura' || area === 'matematica')
          ? preguntasPorDefecto(area, grado, 'EBR_SECUNDARIA')
          : area === 'lectura' && estructuraTextos
            ? estructuraTextos.reduce(
                (s: number, t: { num_preguntas: number }) => s + Number(t.num_preguntas || 5),
                0
              )
            : Number(body.num_preguntas || preguntasPorDefecto(area, grado, modalidad));

    const usaParcial = true;
    const mapaPreguntasFinal =
      modalidad === 'EBR_SECUNDARIA' && area === 'escritura'
        ? sanitizarMapaPreguntas(body.mapa_preguntas, modalidad, area)
        : null;

    const nueva: Evaluacion = {
      id: db.nextIds.evaluacion++,
      usuario_id: req.user!.sub,
      modalidad,
      codigo_modular: codigoModular,
      grado,
      seccion,
      area,
      usa_parcial: usaParcial,
      matriculados,
      evaluados,
      docente_aplicador: docenteAplicador,
      observacion,
      num_preguntas: numPreguntas,
      estructura_textos: estructuraTextos,
      mapa_preguntas: mapaPreguntasFinal,
      estado: 'borrador',
      pdf_url: null,
      pdf_nombre: null,
      pdf_tamano: null,
      pdf_actualizado_en: null,
      creado_en: ahora,
      actualizado_en: ahora,
    };

    db.evaluaciones.push(nueva);
    saveDb();
    res.status(201).json(enrichEvaluacion(nueva));
  });

  app.put('/api/evaluaciones/:id', requireAuth, (req: AuthedRequest, res) => {
    const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
    if (!ev) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    if (
      req.user?.rol === 'ugel' ||
      (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) ||
      (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular)
    ) {
      res.status(403).json({ error: 'Sin permisos para modificar esta ficha.' });
      return;
    }

    const modEv = ev.modalidad || 'EBA';
    const body = req.body || {};
    const actuales = db.estudiantes.filter((s) => s.evaluacion_id === ev.id).length;

    if (body.area && body.area !== ev.area) {
      if (actuales > 0) {
        res.status(400).json({
          error: `No puede cambiar el área cuando ya existen ${actuales} estudiantes registrados.`,
        });
        return;
      }
      const areasPermitidas = AREAS_POR_MODALIDAD[modEv];
      if (!areasPermitidas.includes(body.area)) {
        res.status(400).json({ error: `Área no válida para ${MODALIDADES_CONFIG[modEv].nombre}.` });
        return;
      }
      if (req.user?.rol === 'docente' && req.user.area) {
        const esComunicacion = req.user.area === 'comunicacion';
        const areaOk = esComunicacion
          ? body.area === 'lectura' || body.area === 'escritura'
          : body.area === req.user.area;
        if (!areaOk) {
          res.status(403).json({ error: 'El área no corresponde a su especialidad docente.' });
          return;
        }
      }
      ev.area = body.area as AreaEvaluacion;
      ev.estructura_textos =
        ev.area === 'lectura'
          ? generarEstructuraTextosDefault(3, null, modEv, ev.grado)
          : null;
      ev.num_preguntas =
        ev.area === 'lectura' && ev.estructura_textos
          ? ev.estructura_textos.reduce((s, t) => s + Number(t.num_preguntas || 1), 0)
          : preguntasPorDefecto(ev.area, ev.grado, modEv);
      ev.usa_parcial = true;
      ev.mapa_preguntas = null;
    }

    if (body.grado) {
      if (!GRADOS_POR_MODALIDAD[modEv].includes(body.grado)) {
        res.status(400).json({ error: `Grado no válido para ${MODALIDADES_CONFIG[modEv].nombre}.` });
        return;
      }
      const gradoCambio = body.grado !== ev.grado;
      ev.grado = body.grado;
      if (
        gradoCambio &&
        ev.area === 'lectura' &&
        (modEv === 'EBA' || (actuales === 0 && modEv === 'EBR_PRIMARIA' && !body.estructura_textos))
      ) {
        ev.estructura_textos = generarEstructuraTextosDefault(3, null, modEv, ev.grado);
        ev.num_preguntas =
          modEv === 'EBA'
            ? 10
            : ev.estructura_textos.reduce(
                (s, t) => s + Number(t.num_preguntas || 1),
                0
              );
      }
    }
    if (body.seccion) ev.seccion = String(body.seccion).trim().toUpperCase();
    if (body.docente_aplicador) ev.docente_aplicador = String(body.docente_aplicador).trim();
    if (typeof body.observacion === 'string') ev.observacion = body.observacion.trim();
    ev.usa_parcial = true;

    if (body.matriculados !== undefined || body.evaluados !== undefined) {
      const mat = Number(body.matriculados ?? ev.matriculados);
      const eva = Number(body.evaluados ?? ev.evaluados);
      if (eva <= 0 || eva > mat) {
        res.status(400).json({ error: 'Evaluados no puede exceder matriculados.' });
        return;
      }
      if (eva < actuales) {
        res.status(400).json({ error: `Ya hay ${actuales} estudiantes registrados.` });
        return;
      }
      ev.matriculados = mat;
      ev.evaluados = eva;
    }

    if (modEv === 'EBA') {
      ev.estructura_textos =
        ev.area === 'lectura'
          ? generarEstructuraTextosDefault(3, null, 'EBA', ev.grado)
          : null;
      ev.num_preguntas = 10;
    } else if (
      modEv === 'EBR_SECUNDARIA' &&
      (ev.area === 'lectura' || ev.area === 'matematica')
    ) {
      ev.estructura_textos =
        ev.area === 'lectura'
          ? generarEstructuraTextosDefault(3, null, 'EBR_SECUNDARIA', ev.grado)
          : null;
      ev.num_preguntas = preguntasPorDefecto(ev.area, ev.grado, 'EBR_SECUNDARIA');
    } else if (body.estructura_textos && ev.area === 'lectura') {
      ev.estructura_textos = body.estructura_textos;
      ev.num_preguntas = ev.estructura_textos!.reduce(
        (s, t) => s + Number(t.num_preguntas || 5),
        0
      );
    } else if (body.num_preguntas && ev.area !== 'lectura') {
      ev.num_preguntas = Math.max(1, Math.min(60, Number(body.num_preguntas)));
    }

    if (
      modEv !== 'EBR_SECUNDARIA' ||
      ev.area === 'lectura' ||
      ev.area === 'matematica'
    ) {
      ev.mapa_preguntas = null;
    } else if (body.mapa_preguntas !== undefined) {
      ev.mapa_preguntas = sanitizarMapaPreguntas(body.mapa_preguntas, modEv, ev.area);
    }

    ev.actualizado_en = new Date().toISOString();
    saveDb();
    res.json(enrichEvaluacion(ev));
  });

  app.delete('/api/evaluaciones/:id', requireAuth, (req: AuthedRequest, res) => {
    const idx = db.evaluaciones.findIndex((e) => e.id === Number(req.params.id));
    if (idx === -1) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    const ev = db.evaluaciones[idx];
    if (
      req.user?.rol === 'ugel' ||
      (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) ||
      (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular)
    ) {
      res.status(403).json({ error: 'Sin permisos para eliminar esta ficha.' });
      return;
    }

    db.evaluaciones.splice(idx, 1);
    db.estudiantes = db.estudiantes.filter((s) => s.evaluacion_id !== ev.id);
    saveDb();
    res.json({ ok: true });
  });

  app.get('/api/evaluaciones/:id/resumen', requireAuth, (req: AuthedRequest, res) => {
    const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
    if (!ev) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    if (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) {
      res.status(403).json({ error: 'Sin permisos sobre esta ficha.' });
      return;
    }
    if (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular) {
      res.status(403).json({ error: 'Solo puede consultar fichas de su I.E.' });
      return;
    }
    if (
      req.user?.rol === 'ugel' &&
      req.user.modalidad &&
      (ev.modalidad || 'EBA') !== req.user.modalidad
    ) {
      res.status(403).json({ error: 'Esta ficha pertenece a otra modalidad educativa.' });
      return;
    }
    const ests = db.estudiantes
      .filter((s) => s.evaluacion_id === ev.id)
      .sort((a, b) => a.orden - b.orden);
    res.json(
      calcularResumenEvaluacion(
        ev,
        ests,
        db.configNiveles,
        db.competencias,
        db.plantillaPreguntas,
        db.capacidades
      )
    );
  });

  // ── ESTUDIANTES Y RESPUESTAS ───────────────────────────────────────────────
  app.post('/api/evaluaciones/:id/estudiantes', requireAuth, (req: AuthedRequest, res) => {
    const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
    if (!ev) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    if (
      req.user?.rol === 'ugel' ||
      (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) ||
      (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular)
    ) {
      res.status(403).json({ error: 'Sin permisos sobre esta ficha.' });
      return;
    }

    const existentes = db.estudiantes.filter((s) => s.evaluacion_id === ev.id);
    if (existentes.length >= ev.evaluados) {
      res.status(400).json({
        error: `No puede superar la cantidad de evaluados declarada (${ev.evaluados}).`,
      });
      return;
    }

    const nombre = String(req.body?.apellidos_nombres || '').trim().toUpperCase();
    if (nombre.length < 2) {
      res.status(400).json({ error: 'Ingrese el nombre, código o iniciales del estudiante.' });
      return;
    }

    const nuevo: Estudiante = {
      id: db.nextIds.estudiante++,
      evaluacion_id: ev.id,
      orden: existentes.length + 1,
      apellidos_nombres: nombre,
      respuestas: { ...(req.body?.respuestas || {}) },
    };
    db.estudiantes.push(nuevo);
    ev.actualizado_en = new Date().toISOString();
    saveDb();
    res.status(201).json(nuevo);
  });

  app.put('/api/evaluaciones/:id/estudiantes/lote', requireAuth, (req: AuthedRequest, res) => {
    const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
    if (!ev) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    if (
      req.user?.rol === 'ugel' ||
      (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) ||
      (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular)
    ) {
      res.status(403).json({ error: 'Sin permisos sobre esta ficha.' });
      return;
    }

    const lista = Array.isArray(req.body?.estudiantes) ? req.body.estudiantes : [];
    db.estudiantes = db.estudiantes.filter((s) => s.evaluacion_id !== ev.id);
    const reordenados: Estudiante[] = lista.map((s: Estudiante, idx: number) => ({
      id: s.id || db.nextIds.estudiante++,
      evaluacion_id: ev.id,
      orden: idx + 1,
      apellidos_nombres: String(s.apellidos_nombres || '').trim().toUpperCase(),
      respuestas: { ...(s.respuestas || {}) },
    }));
    db.estudiantes.push(...reordenados);
    ev.actualizado_en = new Date().toISOString();
    saveDb();
    res.json(reordenados);
  });

  app.put('/api/evaluaciones/:id/estudiantes/:estId', requireAuth, (req: AuthedRequest, res) => {
    const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
    if (!ev) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    if (
      req.user?.rol === 'ugel' ||
      (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) ||
      (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular)
    ) {
      res.status(403).json({ error: 'Sin permisos sobre esta ficha.' });
      return;
    }

    const est = db.estudiantes.find(
      (s) => s.id === Number(req.params.estId) && s.evaluacion_id === ev.id
    );
    if (!est) {
      res.status(404).json({ error: 'Estudiante no encontrado.' });
      return;
    }
    if (req.body?.apellidos_nombres) {
      est.apellidos_nombres = String(req.body.apellidos_nombres).trim().toUpperCase();
    }
    if (req.body?.respuestas) {
      est.respuestas = { ...req.body.respuestas };
    }
    ev.actualizado_en = new Date().toISOString();
    saveDb();
    res.json(est);
  });

  app.delete('/api/evaluaciones/:id/estudiantes/:estId', requireAuth, (req: AuthedRequest, res) => {
    const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
    if (!ev) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    if (
      req.user?.rol === 'ugel' ||
      (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) ||
      (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular)
    ) {
      res.status(403).json({ error: 'Sin permisos sobre esta ficha.' });
      return;
    }

    db.estudiantes = db.estudiantes.filter((s) => s.id !== Number(req.params.estId));
    let orden = 1;
    for (const s of db.estudiantes) {
      if (s.evaluacion_id === ev.id) s.orden = orden++;
    }
    ev.actualizado_en = new Date().toISOString();
    saveDb();
    res.json({ ok: true });
  });

  // ── MODELO PDF ─────────────────────────────────────────────────────────────
  app.post(
    '/api/evaluaciones/:id/pdf',
    requireAuth,
    express.raw({ type: '*/*', limit: '11mb' }),
    (req: AuthedRequest, res) => {
      const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
      if (!ev) {
        res.status(404).json({ error: 'Evaluación no encontrada.' });
        return;
      }
      if (
      req.user?.rol === 'ugel' ||
      (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) ||
      (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular)
    ) {
        res.status(403).json({ error: 'Sin permisos sobre esta ficha.' });
        return;
      }

      const contentType = String(req.headers['content-type'] || '');
      const bodyBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const parsed = parseMultipartSingleFile(bodyBuf, contentType);
      if (!parsed) {
        res.status(400).json({ error: 'No se recibió ningún archivo PDF válido.' });
        return;
      }
      if (!parsed.filename.toLowerCase().endsWith('.pdf')) {
        res.status(400).json({ error: 'Solo se permiten archivos .pdf.' });
        return;
      }
      if (parsed.data.length > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'El archivo PDF supera el máximo de 10 MB.' });
        return;
      }
      if (!parsed.data.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
        res.status(400).json({ error: 'El archivo no tiene una cabecera PDF válida.' });
        return;
      }

      const safeFilename = `${crypto.randomUUID()}.pdf`;
      const destPath = path.resolve(UPLOAD_DIR, safeFilename);
      if (!destPath.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Ruta de almacenamiento inválida.' });
        return;
      }
      fs.writeFileSync(destPath, parsed.data);

      ev.pdf_url = `/api/evaluaciones/${ev.id}/pdf/archivo/${safeFilename}`;
      ev.pdf_nombre = path.basename(parsed.filename).slice(0, 200);
      ev.pdf_tamano = parsed.data.length;
      ev.pdf_actualizado_en = new Date().toISOString();
      ev.actualizado_en = new Date().toISOString();
      saveDb();

      res.json(enrichEvaluacion(ev));
    }
  );

  app.get('/api/evaluaciones/:id/pdf/archivo/:filename', (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    const targetPath = path.resolve(UPLOAD_DIR, filename);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Archivo PDF no encontrado.' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.sendFile(targetPath);
  });

  app.delete('/api/evaluaciones/:id/pdf', requireAuth, (req: AuthedRequest, res) => {
    const ev = db.evaluaciones.find((e) => e.id === Number(req.params.id));
    if (!ev) {
      res.status(404).json({ error: 'Evaluación no encontrada.' });
      return;
    }
    if (
      req.user?.rol === 'ugel' ||
      (req.user?.rol === 'docente' && ev.usuario_id !== req.user.sub) ||
      (req.user?.rol === 'directivo' && ev.codigo_modular !== req.user.codigo_modular)
    ) {
      res.status(403).json({ error: 'Sin permisos sobre esta ficha.' });
      return;
    }
    if (ev.pdf_url && ev.pdf_url.includes('/pdf/archivo/')) {
      const filePart = path.basename(ev.pdf_url);
      const targetPath = path.resolve(UPLOAD_DIR, filePart);
      if (targetPath.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
    }
    ev.pdf_url = null;
    ev.pdf_nombre = null;
    ev.pdf_tamano = null;
    ev.pdf_actualizado_en = null;
    ev.actualizado_en = new Date().toISOString();
    saveDb();
    res.json(enrichEvaluacion(ev));
  });

  // ── MÓDULO DIRECTIVO (I.E.) ────────────────────────────────────────────────
  function validarAccesoIe(req: AuthedRequest, res: Response, soloLectura: boolean): string | null {
    const codigo = String(req.params.codigo || '').trim();
    const rol = req.user?.rol;
    if (rol === 'docente') {
      res.status(403).json({ error: 'Acceso restringido a Directivo, UGEL o Admin.' });
      return null;
    }
    if (rol === 'directivo' && req.user?.codigo_modular !== codigo) {
      res.status(403).json({ error: 'Solo puede acceder a los datos de su propia I.E.' });
      return null;
    }
    if (!soloLectura && rol === 'ugel') {
      res.status(403).json({ error: 'El perfil UGEL es de solo lectura.' });
      return null;
    }
    if (rol === 'ugel') {
      const inst = db.instituciones.find((i) => i.codigo_modular === codigo);
      if (inst) {
        if (req.user?.modalidad && (inst.modalidad || 'EBA') !== req.user.modalidad) {
          res.status(403).json({
            error: `Esta I.E. corresponde a otra modalidad (${MODALIDADES_CONFIG[inst.modalidad || 'EBA'].nombreCorto}).`,
          });
          return null;
        }
        const ugelAsig = String(req.user?.ugel_asignada || 'TODAS').trim().toUpperCase();
        if (ugelAsig && ugelAsig !== 'TODAS' && inst.ugel.toUpperCase() !== ugelAsig) {
          res.status(403).json({
            error: `Esta I.E. pertenece a otra jurisdicción (${inst.ugel}).`,
          });
          return null;
        }
      }
    }
    return codigo;
  }

  app.get('/api/ie/:codigo/ficha', requireAuth, (req: AuthedRequest, res) => {
    const codigo = validarAccesoIe(req, res, true);
    if (!codigo) return;
    const inst = db.instituciones.find((i) => i.codigo_modular === codigo);
    if (!inst) {
      res.status(404).json({ error: 'Institución no encontrada.' });
      return;
    }
    const filas = db.fichasIe.filter((f) => f.codigo_modular === codigo);
    res.json({ institucion: inst, fichas_grado: filas });
  });

  app.put('/api/ie/:codigo/ficha', requireAuth, (req: AuthedRequest, res) => {
    const codigo = validarAccesoIe(req, res, false);
    if (!codigo) return;

    const filas = Array.isArray(req.body?.fichas_grado) ? req.body.fichas_grado : [];
    const directorNombre = String(req.body?.director_nombre || '').trim();
    const observacion = String(req.body?.observacion || '').trim();

    db.fichasIe = db.fichasIe.filter((f) => f.codigo_modular !== codigo);
    for (const f of filas) {
      db.fichasIe.push({
        id: db.nextIds.fichaIe++,
        codigo_modular: codigo,
        usuario_id: req.user?.sub,
        grado: f.grado,
        secciones: Math.max(0, Number(f.secciones || 0)),
        matriculados: Math.max(0, Number(f.matriculados || 0)),
        evaluados: Math.max(0, Number(f.evaluados || 0)),
        director_nombre: directorNombre || f.director_nombre || '',
        observacion: observacion || f.observacion || '',
        estado: f.estado === 'enviado' ? 'enviado' : 'borrador',
      });
    }
    saveDb();
    res.json({ ok: true, fichas_grado: db.fichasIe.filter((f) => f.codigo_modular === codigo) });
  });

  app.get('/api/ie/:codigo/consolidado', requireAuth, (req: AuthedRequest, res) => {
    const codigo = validarAccesoIe(req, res, true);
    if (!codigo) return;
    const inst = db.instituciones.find((i) => i.codigo_modular === codigo);
    const modalidad =
      (req.user?.rol === 'ugel' || req.user?.rol === 'directivo') && req.user.modalidad
        ? req.user.modalidad
        : parseModalidad(req.query?.modalidad || inst?.modalidad || req.user?.modalidad, 'EBA');
    const areasPermitidas = AREAS_POR_MODALIDAD[modalidad];
    const evals = db.evaluaciones.filter(
      (e) =>
        e.codigo_modular === codigo &&
        (e.modalidad || 'EBA') === modalidad &&
        areasPermitidas.includes(e.area)
    );
    const items = buildConsolidadoItems(evals);
    const bloques = consolidarBloques(items, db.competencias, modalidad, db.capacidades);
    const fichasIe = db.fichasIe.filter((f) => f.codigo_modular === codigo);
    res.json({ institucion: inst, modalidad, items, bloques, fichas_ie: fichasIe });
  });

  app.get('/api/ie/:codigo/graficos', requireAuth, (req: AuthedRequest, res) => {
    const codigo = validarAccesoIe(req, res, true);
    if (!codigo) return;
    const inst = db.instituciones.find((i) => i.codigo_modular === codigo);
    const modalidad =
      (req.user?.rol === 'ugel' || req.user?.rol === 'directivo') && req.user.modalidad
        ? req.user.modalidad
        : parseModalidad(req.query?.modalidad || inst?.modalidad || req.user?.modalidad, 'EBA');
    const areasPermitidas = AREAS_POR_MODALIDAD[modalidad];
    const evals = db.evaluaciones.filter(
      (e) =>
        e.codigo_modular === codigo &&
        (e.modalidad || 'EBA') === modalidad &&
        areasPermitidas.includes(e.area)
    );
    const items = buildConsolidadoItems(evals);
    const bloques = consolidarBloques(items, db.competencias, modalidad, db.capacidades);
    res.json({ modalidad, bloques, total_fichas: items.length });
  });

  app.post('/api/ie/:codigo/enviar', requireAuth, (req: AuthedRequest, res) => {
    const codigo = validarAccesoIe(req, res, false);
    if (!codigo) return;
    db.evaluaciones.forEach((e) => {
      if (e.codigo_modular === codigo) {
        e.estado = 'enviado';
        e.actualizado_en = new Date().toISOString();
      }
    });
    db.fichasIe.forEach((f) => {
      if (f.codigo_modular === codigo) {
        f.estado = 'enviado';
      }
    });
    saveDb();
    res.json({ ok: true, estado: 'enviado' });
  });

  // ── MÓDULO UGEL ────────────────────────────────────────────────────────────
  function filtrarEvalsUgel(
    query: Request['query'],
    modalidad: ModalidadEducativa,
    ugelFija?: string | null
  ): Evaluacion[] {
    const area = String(query.area || '').trim();
    const grado = String(query.grado || '').trim();
    const ugel =
      ugelFija && ugelFija !== 'TODAS'
        ? ugelFija
        : String(query.ugel || '').trim().toUpperCase();
    const provincia = String(query.provincia || '').trim().toUpperCase();
    const distrito = String(query.distrito || '').trim().toUpperCase();
    const tipo = String(query.tipo || '').trim().toUpperCase();
    const estado = String(query.estado || '').trim();
    const q = String(query.q || '').trim().toLowerCase();
    const areasPermitidas = AREAS_POR_MODALIDAD[modalidad];

    return db.evaluaciones.filter((ev) => {
      if ((ev.modalidad || 'EBA') !== modalidad) return false;
      if (!areasPermitidas.includes(ev.area)) return false;
      if (area && ev.area !== area) return false;
      if (grado && ev.grado !== grado) return false;
      if (estado && ev.estado !== estado) return false;

      const inst = db.instituciones.find((i) => i.codigo_modular === ev.codigo_modular);
      if (!inst) return false;
      if (ugel && ugel !== 'TODAS' && inst.ugel.toUpperCase() !== ugel) return false;
      if (provincia && inst.provincia.toUpperCase() !== provincia) return false;
      if (distrito && inst.distrito.toUpperCase() !== distrito) return false;
      if (tipo && inst.tipo_ie.toUpperCase() !== tipo) return false;
      if (q) {
        const hit =
          inst.codigo_modular.toLowerCase().includes(q) ||
          inst.nombre.toLowerCase().includes(q) ||
          ev.docente_aplicador.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }

  app.get('/api/ugel/consolidado', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol !== 'ugel' && req.user?.rol !== 'admin') {
      res.status(403).json({ error: 'Acceso exclusivo para UGEL o Administrador.' });
      return;
    }

    const modalidad =
      req.user.rol === 'ugel'
        ? req.user.modalidad || 'EBA'
        : parseModalidad(req.query?.modalidad, 'EBA');
    const ugelFija =
      req.user.rol === 'ugel'
        ? String(req.user.ugel_asignada || 'TODAS').trim().toUpperCase()
        : 'TODAS';
    const evals = filtrarEvalsUgel(req.query, modalidad, ugelFija);
    const items = buildConsolidadoItems(evals);
    const bloques = consolidarBloques(items, db.competencias, modalidad, db.capacidades);

    const catalogoModalidad = db.instituciones.filter((i) => {
      if ((i.modalidad || 'EBA') !== modalidad) return false;
      if (ugelFija !== 'TODAS' && i.ugel.toUpperCase() !== ugelFija) return false;
      return true;
    });
    const codigosRegistrados = new Set(
      db.evaluaciones
        .filter((e) => {
          if ((e.modalidad || 'EBA') !== modalidad) return false;
          if (ugelFija !== 'TODAS') {
            const inst = db.instituciones.find((i) => i.codigo_modular === e.codigo_modular);
            if (!inst || inst.ugel.toUpperCase() !== ugelFija) return false;
          }
          return true;
        })
        .map((e) => e.codigo_modular)
    );

    res.json({
      modalidad,
      ugel_asignada: ugelFija,
      items,
      bloques,
      catalogo_total: catalogoModalidad.length,
      ie_registradas: codigosRegistrados.size,
      ie_pendientes: catalogoModalidad.filter(
        (i) => !codigosRegistrados.has(i.codigo_modular)
      ),
    });
  });

  app.get('/api/ugel/graficos', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol !== 'ugel' && req.user?.rol !== 'admin') {
      res.status(403).json({ error: 'Acceso exclusivo para UGEL o Administrador.' });
      return;
    }
    const modalidad =
      req.user.rol === 'ugel'
        ? req.user.modalidad || 'EBA'
        : parseModalidad(req.query?.modalidad, 'EBA');
    const ugelFija =
      req.user.rol === 'ugel'
        ? String(req.user.ugel_asignada || 'TODAS').trim().toUpperCase()
        : 'TODAS';
    const evals = filtrarEvalsUgel(req.query, modalidad, ugelFija);
    const items = buildConsolidadoItems(evals);
    const bloques = consolidarBloques(items, db.competencias, modalidad, db.capacidades);
    res.json({ modalidad, bloques, total_fichas: items.length });
  });

  // ── ADMIN ──────────────────────────────────────────────────────────────────
  app.get('/api/admin/usuarios', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol !== 'admin') {
      res.status(403).json({ error: 'Acceso exclusivo para administrador.' });
      return;
    }
    res.json(db.usuarios.map(sanitizeUsuario));
  });

  app.post('/api/admin/usuarios', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol !== 'admin') {
      res.status(403).json({ error: 'Acceso exclusivo para administrador.' });
      return;
    }
    const nombre = String(req.body?.nombre || '').trim();
    const correo = String(req.body?.correo || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const rol: RolUsuario = req.body?.rol === 'admin' ? 'admin' : 'ugel';
    const modalidadUgel = parseModalidad(req.body?.modalidad, 'EBA');
    const ugelAsignada = String(req.body?.ugel_asignada || 'TODAS').trim().toUpperCase();

    if (nombre.length < 3 || !correo.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Datos de usuario inválidos.' });
      return;
    }
    if (db.usuarios.some((u) => u.correo.toLowerCase() === correo)) {
      res.status(409).json({ error: 'Correo ya registrado.' });
      return;
    }

    const nuevo: UsuarioRecord = {
      id: db.nextIds.usuario++,
      nombre,
      correo,
      rol,
      modalidad: rol === 'admin' ? null : modalidadUgel,
      codigo_modular: null,
      area: null,
      ugel_asignada: ugelAsignada,
      creado_en: new Date().toISOString(),
      password_hash: hashPassword(password),
    };
    db.usuarios.push(nuevo);
    saveDb();
    res.status(201).json(sanitizeUsuario(nuevo));
  });

  app.post('/api/admin/instituciones', requireAuth, (req: AuthedRequest, res) => {
    if (req.user?.rol !== 'admin') {
      res.status(403).json({ error: 'Acceso exclusivo para administrador.' });
      return;
    }
    const codigo = String(req.body?.codigo_modular || '').trim();
    if (!/^\d{7}$/.test(codigo)) {
      res.status(400).json({ error: 'Código modular debe tener 7 dígitos.' });
      return;
    }
    if (db.instituciones.some((i) => i.codigo_modular === codigo)) {
      res.status(409).json({ error: 'El código modular ya existe en el catálogo.' });
      return;
    }
    const gestion = String(req.body?.gestion || 'Pública').trim();
    const tipo_ie: 'PÚBLICA' | 'PRIVADA' = gestion.toUpperCase().includes('PRIVAD')
      ? 'PRIVADA'
      : 'PÚBLICA';

    const modIe = parseModalidad(req.body?.modalidad, 'EBA');
    const nueva: Institucion = {
      codigo_modular: codigo,
      nombre: String(req.body?.nombre || '').trim().toUpperCase(),
      modalidad: modIe,
      nivel_modalidad: MODALIDADES_CONFIG[modIe].nivelInstitucionLabel,
      gestion,
      tipo_ie,
      direccion: String(req.body?.direccion || '').trim(),
      departamento: String(req.body?.departamento || 'ICA').trim().toUpperCase(),
      provincia: String(req.body?.provincia || 'ICA').trim().toUpperCase(),
      distrito: String(req.body?.distrito || 'ICA').trim().toUpperCase(),
      ugel: String(req.body?.ugel || 'UGEL ICA').trim().toUpperCase(),
      centro_poblado: String(req.body?.centro_poblado || '').trim().toUpperCase(),
      codigo_local: String(req.body?.codigo_local || '').trim(),
    };
    db.instituciones.push(nueva);
    saveDb();
    res.status(201).json(nueva);
  });

  if (process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor ECRE Diagnóstica 2026 corriendo en http://0.0.0.0:${PORT}`);
  });
}

startServer();
