from datetime import datetime, timezone
from extensions import db

MODALIDADES_VALIDAS = ('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA')
GRADOS_VALIDOS = ('PRIMERO', 'SEGUNDO', 'TERCERO', 'CUARTO', 'QUINTO', 'SEXTO')


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Institucion(db.Model):
    __tablename__ = 'instituciones'

    codigo_modular = db.Column(db.String(7), primary_key=True)
    nombre = db.Column(db.String(200), nullable=False)
    modalidad = db.Column(
        db.Enum('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA', name='modalidad_inst_enum'),
        nullable=False,
        default='EBA',
    )
    nivel_modalidad = db.Column(db.String(120), nullable=False)
    gestion = db.Column(db.String(80), nullable=False)
    tipo_ie = db.Column(
        db.Enum('PÚBLICA', 'PRIVADA', name='tipo_ie_enum'),
        nullable=False,
        default='PÚBLICA',
    )
    direccion = db.Column(db.String(255), nullable=True)
    departamento = db.Column(db.String(80), nullable=False)
    provincia = db.Column(db.String(80), nullable=False)
    distrito = db.Column(db.String(80), nullable=False)
    ugel = db.Column(db.String(120), nullable=False)
    centro_poblado = db.Column(db.String(120), nullable=True)
    codigo_local = db.Column(db.String(20), nullable=True)

    def to_dict(self):
        return {
            'codigo_modular': self.codigo_modular,
            'nombre': self.nombre,
            'modalidad': self.modalidad or 'EBA',
            'nivel_modalidad': self.nivel_modalidad,
            'gestion': self.gestion,
            'tipo_ie': self.tipo_ie,
            'direccion': self.direccion or '',
            'departamento': self.departamento,
            'provincia': self.provincia,
            'distrito': self.distrito,
            'ugel': self.ugel,
            'centro_poblado': self.centro_poblado or '',
            'codigo_local': self.codigo_local or '',
        }


class Usuario(db.Model):
    __tablename__ = 'usuarios'

    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(160), nullable=False)
    correo = db.Column(db.String(160), nullable=False, unique=True)
    password_hash = db.Column(db.String(255), nullable=False)
    rol = db.Column(
        db.Enum('docente', 'directivo', 'ugel', 'admin', name='rol_usuario_enum'),
        nullable=False,
        default='docente',
    )
    modalidad = db.Column(
        db.Enum('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA', name='modalidad_usr_enum'),
        nullable=True,
    )
    codigo_modular = db.Column(
        db.String(7), db.ForeignKey('instituciones.codigo_modular'), nullable=True
    )
    area = db.Column(
        db.Enum(
            'matematica',
            'lectura',
            'escritura',
            'comunicacion',
            name='area_usuario_enum',
        ),
        nullable=True,
    )
    ugel_asignada = db.Column(db.String(120), nullable=True)
    creado_en = db.Column(db.DateTime, nullable=False, default=utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'nombre': self.nombre,
            'correo': self.correo,
            'rol': self.rol,
            'modalidad': self.modalidad,
            'codigo_modular': self.codigo_modular,
            'area': self.area,
            'ugel_asignada': self.ugel_asignada,
            'creado_en': self.creado_en.isoformat() if self.creado_en else None,
        }


class Competencia(db.Model):
    __tablename__ = 'competencias'

    id = db.Column(db.Integer, primary_key=True)
    modalidad = db.Column(
        db.Enum('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA', name='modalidad_comp_enum'),
        nullable=False,
        default='EBR_SECUNDARIA',
    )
    area = db.Column(
        db.Enum('matematica', 'lectura', 'escritura', name='area_comp_enum'),
        nullable=False,
    )
    orden = db.Column(db.Integer, nullable=False)
    nombre = db.Column(db.String(255), nullable=False)
    descripcion = db.Column(db.Text, nullable=True)

    __table_args__ = (
        db.UniqueConstraint(
            'modalidad', 'area', 'orden', name='uq_comp_mod_area_orden'
        ),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'modalidad': self.modalidad,
            'area': self.area,
            'orden': self.orden,
            'nombre': self.nombre,
            'descripcion': self.descripcion or '',
        }


class PlantillaPregunta(db.Model):
    __tablename__ = 'plantilla_preguntas'

    id = db.Column(db.Integer, primary_key=True)
    modalidad = db.Column(
        db.Enum('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA', name='modalidad_plantilla_enum'),
        nullable=False,
        default='EBA',
    )
    area = db.Column(
        db.Enum('matematica', 'lectura', 'escritura', name='area_plantilla_enum'),
        nullable=False,
    )
    grado = db.Column(
        db.Enum(
            'PRIMERO',
            'SEGUNDO',
            'TERCERO',
            'CUARTO',
            'QUINTO',
            'SEXTO',
            name='grado_plantilla_enum',
        ),
        nullable=False,
    )
    codigo_pregunta = db.Column(db.String(30), nullable=False)
    texto_nro = db.Column(db.Integer, nullable=True)
    competencia_id = db.Column(
        db.Integer, db.ForeignKey('competencias.id'), nullable=False
    )

    __table_args__ = (
        db.UniqueConstraint(
            'modalidad',
            'area',
            'grado',
            'codigo_pregunta',
            name='uq_plantilla_mod_area_grado_cod',
        ),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'modalidad': self.modalidad,
            'area': self.area,
            'grado': self.grado,
            'codigo_pregunta': self.codigo_pregunta,
            'texto_nro': self.texto_nro,
            'competencia_id': self.competencia_id,
            'capacidad_id': None,
        }


class ConfigNivel(db.Model):
    __tablename__ = 'config_niveles'

    id = db.Column(db.Integer, primary_key=True)
    area = db.Column(
        db.Enum('matematica', 'lectura', 'escritura', name='area_config_enum'),
        nullable=False,
    )
    nivel = db.Column(db.String(40), nullable=False)
    porcentaje_min = db.Column(db.Integer, nullable=False)
    porcentaje_max = db.Column(db.Integer, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'area': self.area,
            'nivel': self.nivel,
            'porcentaje_min': self.porcentaje_min,
            'porcentaje_max': self.porcentaje_max,
        }


class SistemaConfig(db.Model):
    __tablename__ = 'sistema_config'

    clave = db.Column(db.String(60), primary_key=True)
    valor = db.Column(db.String(120), nullable=False)
    actualizado_en = db.Column(
        db.DateTime, nullable=False, default=utcnow, onupdate=utcnow
    )


class Evaluacion(db.Model):
    __tablename__ = 'evaluaciones'

    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(
        db.Integer, db.ForeignKey('usuarios.id'), nullable=False
    )
    modalidad = db.Column(
        db.Enum('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA', name='modalidad_eval_enum'),
        nullable=False,
        default='EBA',
    )
    codigo_modular = db.Column(
        db.String(7),
        db.ForeignKey('instituciones.codigo_modular'),
        nullable=False,
        index=True,
    )
    grado = db.Column(
        db.Enum(
            'PRIMERO',
            'SEGUNDO',
            'TERCERO',
            'CUARTO',
            'QUINTO',
            'SEXTO',
            name='grado_eval_enum',
        ),
        nullable=False,
        default='CUARTO',
    )
    seccion = db.Column(db.String(15), nullable=False)
    area = db.Column(
        db.Enum('matematica', 'lectura', 'escritura', name='area_eval_enum'),
        nullable=False,
    )
    usa_parcial = db.Column(db.Boolean, nullable=False, default=True)
    matriculados = db.Column(db.Integer, nullable=False)
    evaluados = db.Column(db.Integer, nullable=False)
    docente_aplicador = db.Column(db.String(160), nullable=False)
    observacion = db.Column(db.Text, nullable=True)
    num_preguntas = db.Column(db.Integer, nullable=False, default=28)
    estructura_textos = db.Column(db.JSON, nullable=True)
    mapa_preguntas = db.Column(db.JSON, nullable=True)
    resumen_cache = db.Column(db.JSON, nullable=True)
    estado = db.Column(
        db.Enum('borrador', 'enviado', name='estado_eval_enum'),
        nullable=False,
        default='borrador',
    )
    pdf_url = db.Column(db.String(500), nullable=True)
    pdf_nombre = db.Column(db.String(255), nullable=True)
    pdf_tamano = db.Column(db.BigInteger, nullable=True)
    pdf_actualizado_en = db.Column(db.DateTime, nullable=True)
    creado_en = db.Column(db.DateTime, nullable=False, default=utcnow)
    actualizado_en = db.Column(
        db.DateTime, nullable=False, default=utcnow, onupdate=utcnow
    )

    institucion = db.relationship('Institucion', lazy='joined')
    estudiantes = db.relationship(
        'Estudiante',
        backref='evaluacion',
        cascade='all, delete-orphan',
        order_by='Estudiante.orden',
    )

    def to_dict(self, include_estudiantes=False, estudiantes_count=None):
        mod = self.modalidad or 'EBA'
        if include_estudiantes:
            total_est = len(self.estudiantes)
        elif estudiantes_count is not None:
            total_est = int(estudiantes_count)
        elif (
            isinstance(self.resumen_cache, dict)
            and 'total_estudiantes_registrados' in self.resumen_cache
        ):
            total_est = int(
                self.resumen_cache.get('total_estudiantes_registrados') or 0
            )
        else:
            total_est = 0

        data = {
            'id': self.id,
            'usuario_id': self.usuario_id,
            'modalidad': mod,
            'codigo_modular': self.codigo_modular,
            'institucion': self.institucion.to_dict() if self.institucion else None,
            'grado': self.grado,
            'seccion': self.seccion,
            'area': self.area,
            'usa_parcial': True,
            'matriculados': self.matriculados,
            'evaluados': self.evaluados,
            'docente_aplicador': self.docente_aplicador,
            'observacion': self.observacion or '',
            'num_preguntas': self.num_preguntas,
            'estructura_textos': self.estructura_textos,
            'mapa_preguntas': self.mapa_preguntas if mod == 'EBR_SECUNDARIA' else None,
            'estado': self.estado,
            'total_estudiantes_registrados': total_est,
            'pdf_url': self.pdf_url,
            'pdf_nombre': self.pdf_nombre,
            'pdf_tamano': self.pdf_tamano,
            'pdf_actualizado_en': (
                self.pdf_actualizado_en.isoformat()
                if self.pdf_actualizado_en
                else None
            ),
            'creado_en': self.creado_en.isoformat() if self.creado_en else None,
            'actualizado_en': (
                self.actualizado_en.isoformat() if self.actualizado_en else None
            ),
        }
        if include_estudiantes:
            data['estudiantes'] = [e.to_dict() for e in self.estudiantes]
        return data


class Estudiante(db.Model):
    __tablename__ = 'estudiantes'

    id = db.Column(db.Integer, primary_key=True)
    evaluacion_id = db.Column(
        db.Integer,
        db.ForeignKey('evaluaciones.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    orden = db.Column(db.Integer, nullable=False)
    apellidos_nombres = db.Column(db.String(180), nullable=False)

    respuestas = db.relationship(
        'Respuesta',
        backref='estudiante',
        cascade='all, delete-orphan',
        lazy='selectin',
    )

    def to_dict(self):
        return {
            'id': self.id,
            'evaluacion_id': self.evaluacion_id,
            'orden': self.orden,
            'apellidos_nombres': self.apellidos_nombres,
            'respuestas': {r.pregunta_codigo: r.valor for r in self.respuestas},
        }


class Respuesta(db.Model):
    __tablename__ = 'respuestas'

    id = db.Column(db.Integer, primary_key=True)
    estudiante_id = db.Column(
        db.Integer,
        db.ForeignKey('estudiantes.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    pregunta_codigo = db.Column(db.String(30), nullable=False)
    valor = db.Column(
        db.Enum('A', 'P', 'I', 'O', name='valor_respuesta_enum'),
        nullable=False,
        default='O',
    )

    __table_args__ = (
        db.UniqueConstraint(
            'estudiante_id', 'pregunta_codigo', name='uq_resp_est_preg'
        ),
    )


class FichaIE(db.Model):
    __tablename__ = 'ficha_ie'

    id = db.Column(db.Integer, primary_key=True)
    modalidad = db.Column(
        db.Enum('EBA', 'EBR_PRIMARIA', 'EBR_SECUNDARIA', name='modalidad_fichaie_enum'),
        nullable=False,
        default='EBA',
    )
    codigo_modular = db.Column(
        db.String(7),
        db.ForeignKey('instituciones.codigo_modular'),
        nullable=False,
        index=True,
    )
    usuario_id = db.Column(
        db.Integer, db.ForeignKey('usuarios.id'), nullable=True
    )
    grado = db.Column(
        db.Enum(
            'PRIMERO',
            'SEGUNDO',
            'TERCERO',
            'CUARTO',
            'QUINTO',
            'SEXTO',
            name='grado_fichaie_enum',
        ),
        nullable=False,
    )
    secciones = db.Column(db.Integer, nullable=False, default=0)
    matriculados = db.Column(db.Integer, nullable=False, default=0)
    evaluados = db.Column(db.Integer, nullable=False, default=0)
    director_nombre = db.Column(db.String(160), nullable=True)
    observacion = db.Column(db.Text, nullable=True)
    estado = db.Column(
        db.Enum('borrador', 'enviado', name='estado_fichaie_enum'),
        nullable=False,
        default='borrador',
    )
    actualizado_en = db.Column(
        db.DateTime, nullable=False, default=utcnow, onupdate=utcnow
    )

    __table_args__ = (
        db.UniqueConstraint(
            'modalidad', 'codigo_modular', 'grado', name='uq_fichaie_mod_cod_grado'
        ),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'modalidad': self.modalidad or 'EBA',
            'codigo_modular': self.codigo_modular,
            'usuario_id': self.usuario_id,
            'grado': self.grado,
            'secciones': self.secciones,
            'matriculados': self.matriculados,
            'evaluados': self.evaluados,
            'director_nombre': self.director_nombre or '',
            'observacion': self.observacion or '',
            'estado': self.estado,
            'actualizado_en': (
                self.actualizado_en.isoformat() if self.actualizado_en else None
            ),
        }
