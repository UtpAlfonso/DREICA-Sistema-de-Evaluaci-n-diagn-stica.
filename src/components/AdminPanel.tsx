import React, { useEffect, useState } from 'react';
import {
  Building2,
  PenTool,
  Plus,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import {
  Institucion,
  MODALIDADES_CONFIG,
  MODALIDADES_LISTA,
  ModalidadEducativa,
  SistemaConfig,
  UGELES_REGION_ICA,
  Usuario,
} from '../types/ecre';
import { api } from '../services/api';

interface AdminPanelProps {
  sistemaConfig: SistemaConfig;
  onSistemaConfigChange: (config: SistemaConfig) => void;
  onAbrirConfigNiveles: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  sistemaConfig,
  onSistemaConfigChange,
  onAbrirConfigNiveles,
}) => {
  const [instituciones, setInstituciones] = useState<Institucion[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);

  // Nueva IE BD-IIEE
  const [modalidadIe, setModalidadIe] = useState<ModalidadEducativa>('EBA');
  const [codigo, setCodigo] = useState('');
  const [nombreIe, setNombreIe] = useState('');
  const [gestion, setGestion] = useState('Pública - Sector Educación');
  const [distrito, setDistrito] = useState('ICA');
  const [provincia, setProvincia] = useState('ICA');
  const [departamento, setDepartamento] = useState('ICA');
  const [ugel, setUgel] = useState('UGEL ICA');
  const [direccion, setDireccion] = useState('');
  const [msgIe, setMsgIe] = useState<string | null>(null);
  const [ieDetectada, setIeDetectada] = useState<Institucion | null>(null);

  // Nuevo usuario UGEL (separado por modalidad)
  const [nombreUgel, setNombreUgel] = useState('');
  const [correoUgel, setCorreoUgel] = useState('');
  const [passUgel, setPassUgel] = useState('');
  const [modalidadUgelNuevo, setModalidadUgelNuevo] = useState<ModalidadEducativa>('EBA');
  const [ugelAsignada, setUgelAsignada] = useState('TODAS');
  const [msgUsuario, setMsgUsuario] = useState<string | null>(null);

  useEffect(() => {
    api.listarInstituciones().then(setInstituciones);
    api.listarUsuariosAdmin().then(setUsuarios);
  }, []);

  useEffect(() => {
    const limpio = codigo.replace(/\D/g, '');
    if (limpio.length !== 7) {
      setIeDetectada(null);
      return;
    }
    let cancelado = false;
    api
      .buscarInstitucion(limpio)
      .then((inst) => {
        if (cancelado) return;
        setIeDetectada(inst);
        if (inst.nombre) setNombreIe(inst.nombre);
        if (inst.departamento) setDepartamento(inst.departamento);
        if (inst.provincia) setProvincia(inst.provincia);
        if (inst.distrito) setDistrito(inst.distrito);
        if (inst.ugel) setUgel(inst.ugel);
        if (inst.gestion) setGestion(inst.gestion);
        if (
          inst.modalidad === 'EBA' ||
          inst.modalidad === 'EBR_PRIMARIA' ||
          inst.modalidad === 'EBR_SECUNDARIA'
        ) {
          setModalidadIe(inst.modalidad);
        }
      })
      .catch(() => {
        if (!cancelado) setIeDetectada(null);
      });
    return () => {
      cancelado = true;
    };
  }, [codigo]);

  const handleToggleEscritura = async () => {
    const actualizado = await api.actualizarSistemaConfig({
      habilitar_escritura: !sistemaConfig.habilitar_escritura,
    });
    onSistemaConfigChange(actualizado);
  };

  const handleCrearIe = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsgIe(null);
    if (!/^\d{7}$/.test(codigo.trim())) {
      setMsgIe('El código modular debe tener 7 dígitos.');
      return;
    }
    try {
      const nueva = await api.crearInstitucion({
        codigo_modular: codigo.trim(),
        nombre: nombreIe.trim().toUpperCase(),
        modalidad: modalidadIe,
        gestion,
        direccion: direccion.trim(),
        departamento: departamento.trim().toUpperCase(),
        provincia: provincia.trim().toUpperCase(),
        distrito: distrito.trim().toUpperCase(),
        ugel: ugel.trim().toUpperCase(),
      });
      setInstituciones((prev) => [...prev, nueva]);
      setCodigo('');
      setNombreIe('');
      setDireccion('');
      setMsgIe('Institución agregada al catálogo BD-IIEE correctamente.');
    } catch (err) {
      setMsgIe(err instanceof Error ? err.message : 'Error al registrar I.E.');
    }
  };

  const handleCrearUsuarioUgel = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsgUsuario(null);
    try {
      const nuevo = await api.crearUsuarioUgel({
        nombre: nombreUgel,
        correo: correoUgel,
        password: passUgel,
        rol: 'ugel',
        modalidad: modalidadUgelNuevo,
        ugel_asignada: ugelAsignada,
      });
      setUsuarios((prev) => [...prev, nuevo]);
      setNombreUgel('');
      setCorreoUgel('');
      setPassUgel('');
      setMsgUsuario(
        `Cuenta UGEL creada exclusivamente para ${MODALIDADES_CONFIG[modalidadUgelNuevo].nombreCorto}.`
      );
    } catch (err) {
      setMsgUsuario(
        err instanceof Error ? err.message : 'No se pudo crear el usuario.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            DRE Ica · Administración del Sistema ECRE 2026
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Catálogo BD-IIEE, Usuarios UGEL por Modalidad y Niveles
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleToggleEscritura}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
              sistemaConfig.habilitar_escritura
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-slate-300 bg-slate-100 text-slate-700'
            }`}
          >
            <PenTool className="h-4 w-4" />
            <span>
              Escritura Secundaria:{' '}
              {sistemaConfig.habilitar_escritura ? 'ACTIVADA' : 'DESACTIVADA'}
            </span>
          </button>

          <button
            type="button"
            onClick={onAbrirConfigNiveles}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Editar rangos de niveles MINEDU</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Registrar nueva IE en catálogo */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Building2 className="h-5 w-5 text-emerald-700" />
            <h2 className="font-display text-base font-bold">
              Catálogo BD-IIEE Multinivel ({instituciones.length})
            </h2>
          </div>

          {msgIe && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              {msgIe}
            </div>
          )}

          <form onSubmit={handleCrearIe} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Modalidad
              </label>
              <select
                value={modalidadIe}
                onChange={(e) => setModalidadIe(e.target.value as ModalidadEducativa)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                {MODALIDADES_LISTA.map((m) => (
                  <option key={m} value={m}>
                    {MODALIDADES_CONFIG[m].nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Código modular (7 dígitos)
              </label>
              <input
                type="text"
                maxLength={7}
                required
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                placeholder="0912345"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
              {ieDetectada && (
                <p className="mt-1 text-[11px] font-medium text-emerald-800">
                  Padrón oficial: <strong>{ieDetectada.nombre}</strong> ({ieDetectada.nivel_modalidad} · {ieDetectada.ugel}
                  {ieDetectada.estado ? ` · ${ieDetectada.estado}` : ''}).
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Gestión / Dependencia
              </label>
              <select
                value={gestion}
                onChange={(e) => setGestion(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="Pública - Sector Educación">
                  Pública - Sector Educación
                </option>
                <option value="Pública - En convenio">Pública - En convenio</option>
                <option value="Privada - Particular">Privada - Particular</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Nombre de SS.EE. (I.E.)
              </label>
              <input
                type="text"
                required
                value={nombreIe}
                onChange={(e) => setNombreIe(e.target.value)}
                placeholder="I.E. / CEBA..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Departamento
              </label>
              <input
                type="text"
                required
                value={departamento}
                onChange={(e) => setDepartamento(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Provincia
              </label>
              <input
                type="text"
                required
                value={provincia}
                onChange={(e) => setProvincia(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Distrito
              </label>
              <input
                type="text"
                required
                value={distrito}
                onChange={(e) => setDistrito(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                DRE / UGEL
              </label>
              <input
                type="text"
                required
                value={ugel}
                onChange={(e) => setUgel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                <span>Registrar I.E. en catálogo</span>
              </button>
            </div>
          </form>

          <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left">Código</th>
                  <th className="px-3 py-2 text-left">Modalidad</th>
                  <th className="px-3 py-2 text-left">Institución</th>
                  <th className="px-3 py-2 text-left">UGEL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {instituciones.map((i) => (
                  <tr key={i.codigo_modular}>
                    <td className="px-3 py-1.5 font-mono font-semibold">
                      {i.codigo_modular}
                    </td>
                    <td className="px-3 py-1.5 text-emerald-800 font-semibold">
                      {MODALIDADES_CONFIG[i.modalidad || 'EBA'].nombreCorto}
                    </td>
                    <td className="px-3 py-1.5">{i.nombre}</td>
                    <td className="px-3 py-1.5 text-slate-500">{i.ugel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Crear usuario UGEL */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <UserPlus className="h-5 w-5 text-emerald-700" />
            <h2 className="font-display text-base font-bold">
              Crear Representante UGEL ({usuarios.length} usuarios)
            </h2>
          </div>

          {msgUsuario && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              {msgUsuario}
            </div>
          )}

          <form onSubmit={handleCrearUsuarioUgel} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Nombre completo del especialista UGEL
              </label>
              <input
                type="text"
                required
                value={nombreUgel}
                onChange={(e) => setNombreUgel(e.target.value)}
                placeholder="Mg. Ana Lucía Paredes"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Correo institucional
                </label>
                <input
                  type="email"
                  required
                  value={correoUgel}
                  onChange={(e) => setCorreoUgel(e.target.value)}
                  placeholder="aparedes@ugelica.gob.pe"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  UGEL asignada
                </label>
                <select
                  value={ugelAsignada}
                  onChange={(e) => setUgelAsignada(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="TODAS">TODAS (DRE Ica regional)</option>
                  {UGELES_REGION_ICA.map((ug) => (
                    <option key={ug} value={ug}>
                      {ug}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Modalidad exclusiva UGEL
                </label>
                <select
                  value={modalidadUgelNuevo}
                  onChange={(e) =>
                    setModalidadUgelNuevo(e.target.value as ModalidadEducativa)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {MODALIDADES_LISTA.map((m) => (
                    <option key={m} value={m}>
                      {MODALIDADES_CONFIG[m].nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Contraseña temporal
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passUgel}
                  onChange={(e) => setPassUgel(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <UserPlus className="h-4 w-4" />
              <span>Crear usuario UGEL</span>
            </button>
          </form>

          <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 text-left">Nombre</th>
                  <th className="px-3 py-2 text-left">Rol</th>
                  <th className="px-3 py-2 text-left">Modalidad / Cód.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usuarios.map((u) => (
                  <tr key={u.id}>
                    <td className="px-3 py-1.5 font-medium">{u.nombre}</td>
                    <td className="px-3 py-1.5 uppercase text-emerald-800 font-semibold">
                      {u.rol}
                    </td>
                    <td className="px-3 py-1.5 text-slate-500 font-mono">
                      {u.modalidad ? `${u.modalidad} · ` : ''}
                      {u.codigo_modular || u.ugel_asignada || 'Todas'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
