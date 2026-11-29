import React, { useMemo, useState } from 'react';
import { MapPin, Search, Sparkles } from 'lucide-react';
import {
  DEPARTAMENTOS_LISTA,
  buscarDistritosUbigeo,
  obtenerDistritos,
  obtenerProvincias,
  sugerirUgel,
} from '../data/ubigeoPeru';

export interface NuevaIeForm {
  nombre: string;
  departamento: string;
  provincia: string;
  distrito: string;
  gestion: string;
  ugel: string;
  direccion: string;
}

interface UbigeoNuevaIeFieldsProps {
  value: NuevaIeForm;
  onChange: (next: NuevaIeForm) => void;
  compacto?: boolean;
}

export const crearNuevaIeInicial = (): NuevaIeForm => ({
  nombre: '',
  departamento: 'ICA',
  provincia: 'ICA',
  distrito: 'ICA',
  gestion: 'Pública - Sector Educación',
  ugel: 'UGEL ICA',
  direccion: '',
});

export const UbigeoNuevaIeFields: React.FC<UbigeoNuevaIeFieldsProps> = ({
  value,
  onChange,
  compacto = false,
}) => {
  const [busquedaDistrito, setBusquedaDistrito] = useState('');

  const provincias = useMemo(
    () => obtenerProvincias(value.departamento),
    [value.departamento]
  );

  const distritos = useMemo(
    () => obtenerDistritos(value.departamento, value.provincia),
    [value.departamento, value.provincia]
  );

  const sugerenciasUbigeo = useMemo(
    () => buscarDistritosUbigeo(busquedaDistrito, 6),
    [busquedaDistrito]
  );

  const aplicarUbigeoRapido = (
    departamento: string,
    provincia: string,
    distrito: string,
    ugelSugerida: string
  ) => {
    onChange({
      ...value,
      departamento,
      provincia,
      distrito,
      ugel: ugelSugerida,
    });
    setBusquedaDistrito('');
  };

  const cambiarDepartamento = (dep: string) => {
    const provs = obtenerProvincias(dep);
    const prov = provs[0] || '';
    const dists = prov ? obtenerDistritos(dep, prov) : [];
    const dist = dists[0] || '';
    onChange({
      ...value,
      departamento: dep,
      provincia: prov,
      distrito: dist,
      ugel: sugerirUgel(dep, prov),
    });
  };

  const cambiarProvincia = (prov: string) => {
    const dists = obtenerDistritos(value.departamento, prov);
    const dist = dists[0] || '';
    onChange({
      ...value,
      provincia: prov,
      distrito: dist,
      ugel: sugerirUgel(value.departamento, prov),
    });
  };

  return (
    <div
      className={`rounded-xl border border-emerald-200 bg-emerald-50/55 ${
        compacto ? 'p-3.5 space-y-3' : 'p-4 space-y-3.5'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
          <MapPin className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>
            Registrar nueva I.E. (se guardará en el sistema para futuros autocompletados)
          </span>
        </div>
      </div>

      {/* Buscador inteligente de distrito -> autocompleta Dep/Prov/UGEL */}
      <div className="space-y-1.5">
        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900">
          <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
          <span>Autocompletar Ubigeo buscando su distrito (ej. Parcona, Pisco, Marcona):</span>
        </label>
        <div className="relative">
          <input
            type="text"
            value={busquedaDistrito}
            onChange={(e) => setBusquedaDistrito(e.target.value)}
            placeholder="Escriba distrito o provincia para autocompletar..."
            className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
          <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-600" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {sugerenciasUbigeo.map((item) => (
            <button
              key={`${item.departamento}-${item.provincia}-${item.distrito}`}
              type="button"
              onClick={() =>
                aplicarUbigeoRapido(
                  item.departamento,
                  item.provincia,
                  item.distrito,
                  item.ugelSugerida
                )
              }
              className={`rounded-md border px-2 py-0.5 text-[11px] transition-colors ${
                value.distrito === item.distrito &&
                value.provincia === item.provincia
                  ? 'border-emerald-600 bg-emerald-600 text-white font-semibold'
                  : 'border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              {item.distrito} ({item.provincia})
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700">
            Nombre de la I.E. / CEBA *
          </label>
          <input
            type="text"
            required
            value={value.nombre}
            onChange={(e) => onChange({ ...value, nombre: e.target.value })}
            placeholder="Ej. CEBA SANTA ROSA DE LIMA"
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Departamento *
          </label>
          <select
            value={value.departamento}
            onChange={(e) => cambiarDepartamento(e.target.value)}
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          >
            {DEPARTAMENTOS_LISTA.map((dep) => (
              <option key={dep} value={dep}>
                {dep}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Provincia *
          </label>
          <select
            value={value.provincia}
            onChange={(e) => cambiarProvincia(e.target.value)}
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          >
            {provincias.map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Distrito *
          </label>
          <select
            value={distritos.includes(value.distrito) ? value.distrito : '__OTRO__'}
            onChange={(e) => {
              const val = e.target.value;
              onChange({ ...value, distrito: val === '__OTRO__' ? '' : val });
            }}
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          >
            {distritos.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
            <option value="__OTRO__">Otro distrito (escribir)...</option>
          </select>
          {!distritos.includes(value.distrito) && (
            <input
              type="text"
              value={value.distrito}
              onChange={(e) => onChange({ ...value, distrito: e.target.value })}
              placeholder="Escriba el distrito"
              className="mt-1.5 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Tipo de gestión *
          </label>
          <select
            value={value.gestion}
            onChange={(e) => onChange({ ...value, gestion: e.target.value })}
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          >
            <option value="Pública - Sector Educación">Pública - Sector Educación</option>
            <option value="Pública - En convenio">Pública - En convenio</option>
            <option value="Privada - Particular">Privada - Particular</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            UGEL *
          </label>
          <input
            type="text"
            required
            value={value.ugel}
            onChange={(e) => onChange({ ...value, ugel: e.target.value })}
            placeholder="Ej. UGEL ICA"
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Dirección (opcional)
          </label>
          <input
            type="text"
            value={value.direccion}
            onChange={(e) => onChange({ ...value, direccion: e.target.value })}
            placeholder="Av. / Calle / Jr."
            className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
