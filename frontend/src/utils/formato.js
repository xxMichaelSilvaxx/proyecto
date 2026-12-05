/**
 * Utilidades de formato y catálogos de etiquetas para mostrar
 * los valores de la base de datos con textos legibles.
 */

export const fecha = (valor) =>
  valor ? new Date(valor.replace(' ', 'T')).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const fechaHora = (valor) =>
  valor
    ? new Date(valor.replace(' ', 'T')).toLocaleString('es-EC', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—';

export const hora = (valor) =>
  valor ? new Date(valor.replace(' ', 'T')).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }) : '';

export const dinero = (valor) =>
  Number(valor || 0).toLocaleString('es-EC', { style: 'currency', currency: 'USD' });

/** Fecha local en formato AAAA-MM-DD (para inputs y filtros). */
export const isoFecha = (d = new Date()) => {
  const f = new Date(d);
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
};

/** Convierte "2026-11-23 10:00:00" al formato de <input type="datetime-local">. */
export const aInputFechaHora = (valor) => (valor ? valor.replace(' ', 'T').slice(0, 16) : '');

// Etiqueta y tono de color (clase CSS) de cada estado.
export const ESTADOS_ORDEN = {
  pendiente:   { texto: 'Pendiente',   tono: 'gris' },
  asignada:    { texto: 'Asignada',    tono: 'azul' },
  en_progreso: { texto: 'En progreso', tono: 'ambar' },
  completada:  { texto: 'Completada',  tono: 'verde' },
  cancelada:   { texto: 'Cancelada',   tono: 'rojo' },
};

export const PRIORIDADES = {
  baja:    { texto: 'Baja',    tono: 'gris' },
  media:   { texto: 'Media',   tono: 'azul' },
  alta:    { texto: 'Alta',    tono: 'ambar' },
  urgente: { texto: 'Urgente', tono: 'rojo' },
};

export const TIPOS_ORDEN = {
  instalacion: 'Instalación',
  mantenimiento: 'Mantenimiento',
  correctivo: 'Correctivo',
  inspeccion: 'Inspección',
};

export const TIPOS_SISTEMA = {
  alarma: 'Alarma',
  cctv: 'CCTV',
  videoportero: 'Videoportero',
  control_acceso: 'Control de acceso',
  incendio: 'Detección de incendio',
  mixto: 'Mixto',
};

export const ESTADOS_INSTALACION = {
  activa:     { texto: 'Activa',     tono: 'verde' },
  suspendida: { texto: 'Suspendida', tono: 'ambar' },
  retirada:   { texto: 'Retirada',   tono: 'gris' },
};

export const ESTADOS_EQUIPO = {
  operativo: { texto: 'Operativo', tono: 'verde' },
  falla:     { texto: 'En falla',  tono: 'rojo' },
  retirado:  { texto: 'Retirado',  tono: 'gris' },
};

export const ESTADOS_SISTEMA = {
  operativo:         { texto: 'Operativo',          tono: 'verde' },
  con_observaciones: { texto: 'Con observaciones',  tono: 'ambar' },
  fuera_de_servicio: { texto: 'Fuera de servicio',  tono: 'rojo' },
};

export const CATEGORIAS_EQUIPO = {
  panel: 'Panel', teclado: 'Teclado', sensor: 'Sensor', camara: 'Cámara', grabador: 'Grabador',
  videoportero: 'Videoportero', comunicador: 'Comunicador', sirena: 'Sirena', fuente: 'Fuente', accesorio: 'Accesorio',
};

export const ESPECIALIDADES = {
  alarmas: 'Alarmas', cctv: 'CCTV', videoporteros: 'Videoporteros',
  control_acceso: 'Control de acceso', incendio: 'Incendio', general: 'General',
};

export const ROLES = {
  admin: 'Administrador', supervisor: 'Supervisor', tecnico: 'Técnico', cliente: 'Cliente',
};

/** Convierte un catálogo en opciones [{valor, texto}] para los <select>. */
export const opciones = (catalogo) =>
  Object.entries(catalogo).map(([valor, v]) => ({ valor, texto: typeof v === 'string' ? v : v.texto }));
