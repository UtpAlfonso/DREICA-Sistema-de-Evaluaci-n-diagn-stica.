export interface DistritoUbigeo {
  distrito: string;
  provincia: string;
  departamento: string;
  ugelSugerida: string;
}

export const UBIGEO_PERU: Record<string, Record<string, string[]>> = {
  ICA: {
    ICA: [
      'ICA',
      'LA TINGUIÑA',
      'LOS AQUIJES',
      'OCUCAJE',
      'PACHACÚTEC',
      'PARCONA',
      'PUEBLO NUEVO',
      'SALAS',
      'SAN JOSÉ DE LOS MOLINOS',
      'SAN JUAN BAUTISTA',
      'SANTIAGO',
      'SUBTANJALLA',
      'TATE',
      'YAUCA DEL ROSARIO',
    ],
    CHINCHA: [
      'CHINCHA ALTA',
      'ALTO LARÁN',
      'CHAVÍN',
      'CHINCHA BAJA',
      'EL CARMEN',
      'GROCIO PRADO',
      'PUEBLO NUEVO',
      'SAN JUAN DE YÁNAC',
      'SAN PEDRO DE HUACARPANA',
      'SUNAMPE',
      'TAMBO DE MORA',
    ],
    NAZCA: [
      'NASCA',
      'CHANGUILLO',
      'EL INGENIO',
      'MARCONA',
      'VISTA ALEGRE',
    ],
    PALPA: [
      'PALPA',
      'LLIPATA',
      'RÍO GRANDE',
      'SANTA CRUZ',
      'TIBILLO',
    ],
    PISCO: [
      'PISCO',
      'HUANCANO',
      'HUMAY',
      'INDEPENDENCIA',
      'PARACAS',
      'SAN ANDRÉS',
      'SAN CLEMENTE',
      'TÚPAC AMARU INCA',
    ],
  },
  LIMA: {
    LIMA: [
      'LIMA',
      'ATE',
      'BARRANCO',
      'BREÑA',
      'CARABAYLLO',
      'CHORRILLOS',
      'COMAS',
      'EL AGUSTINO',
      'INDEPENDENCIA',
      'JESÚS MARÍA',
      'LA MOLINA',
      'LA VICTORIA',
      'LINCE',
      'LOS OLIVOS',
      'LURIGANCHO',
      'LURÍN',
      'MAGDALENA DEL MAR',
      'MIRAFLORES',
      'PUEBLO LIBRE',
      'PUENTE PIEDRA',
      'RÍMAC',
      'SAN BORJA',
      'SAN ISIDRO',
      'SAN JUAN DE LURIGANCHO',
      'SAN JUAN DE MIRAFLORES',
      'SAN LUIS',
      'SAN MARTÍN DE PORRES',
      'SAN MIGUEL',
      'SANTA ANITA',
      'SANTIAGO DE SURCO',
      'SURQUILLO',
      'VILLA EL SALVADOR',
      'VILLA MARÍA DEL TRIUNFO',
    ],
    CAÑETE: ['SAN VICENTE DE CAÑETE', 'ASIA', 'CHILCA', 'IMPERIAL', 'MALA', 'QUILMANÁ'],
    HUARAL: ['HUARAL', 'CHANCAY', 'AUCALLAMA'],
    HUAURA: ['HUACHO', 'HUAURA', 'SAYÁN', 'VÉGUETA'],
  },
  AREQUIPA: {
    AREQUIPA: ['AREQUIPA', 'ALTO SELVA ALEGRE', 'CAYMA', 'CERRO COLORADO', 'JACOBO HUNTER', 'J. L. BUSTAMANTE Y RIVERO', 'MIRAFLORES', 'PAUCARPATA', 'SOCABAYA', 'YANAHUARA'],
    CAMANÁ: ['CAMANÁ', 'SAMUEL PASTOR'],
    ISLAY: ['MOLLENDO', 'COCACHACRA'],
  },
  AYACUCHO: {
    HUAMANGA: ['AYACUCHO', 'CARMEN ALTO', 'JESÚS NAZARENO', 'SAN JUAN BAUTISTA'],
    LUCANAS: ['PUQUIO', 'SAN JUAN'],
    PARINACOCHAS: ['CORACORA'],
  },
  HUANCAVELICA: {
    HUANCAVELICA: ['HUANCAVELICA', 'ASCENSIÓN'],
    CASTROVIRREYNA: ['CASTROVIRREYNA', 'TICRAPO'],
    HUAYTARÁ: ['HUAYTARÁ', 'CÓRDOVA', 'LARAMARCA'],
  },
  'LA LIBERTAD': {
    TRUJILLO: ['TRUJILLO', 'EL PORVENIR', 'FLORENCIA DE MORA', 'LA ESPERANZA', 'LAREDO', 'VÍCTOR LARCO HERRERA'],
  },
  PIURA: {
    PIURA: ['PIURA', 'CASTILLA', 'CATACAOS', 'VEINTISÉIS DE OCTUBRE'],
    SULLANA: ['SULLANA', 'BELLAVISTA'],
  },
  CUSCO: {
    CUSCO: ['CUSCO', 'SAN JERÓNIMO', 'SAN SEBASTIÁN', 'SANTIAGO', 'WANCHAQ'],
  },
  JUNÍN: {
    HUANCAYO: ['HUANCAYO', 'CHILCA', 'EL TAMBO'],
  },
  CALLAO: {
    CALLAO: ['CALLAO', 'BELLAVISTA', 'CARMEN DE LA LEGUA', 'LA PERLA', 'VENTANILLA'],
  },
  ANCASH: {
    HUARAZ: ['HUARAZ', 'INDEPENDENCIA'],
    SANTA: ['CHIMBOTE', 'NUEVO CHIMBOTE'],
  },
  LAMBAYEQUE: {
    CHICLAYO: ['CHICLAYO', 'JOSÉ LEONARDO ORTIZ', 'LA VICTORIA', 'PIMENTEL'],
  },
  LORETO: {
    MAYNAS: ['IQUITOS', 'BELÉN', 'PUNCHANA', 'SAN JUAN BAUTISTA'],
  },
  TACNA: {
    TACNA: ['TACNA', 'ALTO DE LA ALIANZA', 'CIUDAD NUEVA', 'CORONEL GREGORIO ALBARRACÍN LANCHIPA'],
  },
  PUNO: {
    PUNO: ['PUNO'],
    'SAN ROMÁN': ['JULIACA'],
  },
};

export const DEPARTAMENTOS_LISTA = Object.keys(UBIGEO_PERU);

export function obtenerProvincias(departamento: string): string[] {
  const dep = UBIGEO_PERU[departamento.toUpperCase()];
  return dep ? Object.keys(dep) : [];
}

export function obtenerDistritos(departamento: string, provincia: string): string[] {
  const dep = UBIGEO_PERU[departamento.toUpperCase()];
  if (!dep) return [];
  return dep[provincia.toUpperCase()] || [];
}

export function sugerirUgel(departamento: string, provincia: string): string {
  const dep = departamento.toUpperCase();
  const prov = provincia.toUpperCase();
  if (dep === 'ICA') {
    if (prov === 'NAZCA') return 'UGEL NASCA';
    return `UGEL ${prov}`;
  }
  return `UGEL ${prov || dep || 'REGIONAL'}`;
}

export const INDICE_DISTRITOS: DistritoUbigeo[] = Object.entries(UBIGEO_PERU).flatMap(
  ([departamento, provincias]) =>
    Object.entries(provincias).flatMap(([provincia, distritos]) =>
      distritos.map((distrito) => ({
        distrito,
        provincia,
        departamento,
        ugelSugerida: sugerirUgel(departamento, provincia),
      }))
    )
);

export function buscarDistritosUbigeo(termino: string, limite = 8): DistritoUbigeo[] {
  const q = termino.trim().toUpperCase();
  if (!q) return INDICE_DISTRITOS.filter((d) => d.departamento === 'ICA').slice(0, limite);
  return INDICE_DISTRITOS.filter(
    (d) =>
      d.distrito.includes(q) ||
      d.provincia.includes(q) ||
      d.departamento.includes(q)
  ).slice(0, limite);
}
