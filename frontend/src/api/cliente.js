/**
 * Cliente HTTP de la API de Centinela.
 * Centraliza la URL base, el envío del token y el manejo de errores,
 * para que las pantallas solo llamen a api.get('/api/clientes').
 *
 * TOLERANCIA A FALLOS implementada aquí:
 *  1. Tiempo límite: ninguna petición espera más de 12 segundos.
 *  2. Reintentos con espera exponencial: las consultas (GET) que fallan
 *     por red o por error temporal del servidor (502, 503, 504) se repiten
 *     hasta 3 veces esperando 0,5 s, 1 s y 2 s (más una variación aleatoria
 *     para no saturar el servidor cuando vuelve).
 *  3. Las operaciones que modifican datos (POST, PUT, PATCH, DELETE) NO se
 *     reintentan solas, para no duplicar registros.
 *  4. Estado de conexión: avisa a la interfaz si el servidor está en
 *     línea, reintentando o sin conexión.
 *  5. Caché de respaldo: guarda la última respuesta correcta de cada
 *     consulta para mostrarla si el servidor no responde.
 */

// La URL del backend se configura en el archivo .env (VITE_API_URL).
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost/centinela/backend').replace(/\/$/, '');

const CLAVE_TOKEN = 'centinela_token';

export const sesion = {
  obtener: () => {
    try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; }
  },
  guardar: (token) => {
    try { localStorage.setItem(CLAVE_TOKEN, token); } catch { /* almacenamiento no disponible */ }
  },
  borrar: () => {
    try { localStorage.removeItem(CLAVE_TOKEN); } catch { /* almacenamiento no disponible */ }
    cache.limpiar();
  },
};

/** Error de la API con su código HTTP y los errores por campo. */
export class ErrorApi extends Error {
  constructor(mensaje, estado, errores = {}) {
    super(mensaje);
    this.estado = estado;
    this.errores = errores;
  }
}

// Función que se ejecuta cuando la sesión expira (la registra AuthContext).
let alExpirar = () => {};
export const registrarExpiracion = (fn) => { alExpirar = fn; };

// ---------------------------------------------------------------------
// Estado de la conexión con el servidor (lo muestra EstadoConexion.jsx)
// ---------------------------------------------------------------------
let estadoConexion = 'en_linea'; // 'en_linea' | 'reintentando' | 'sin_conexion'
const oyentes = new Set();

export const conexion = {
  obtener: () => estadoConexion,
  suscribir: (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); },
};

function cambiarEstado(nuevo) {
  if (nuevo !== estadoConexion) {
    estadoConexion = nuevo;
    oyentes.forEach((fn) => fn(nuevo));
  }
}

// ---------------------------------------------------------------------
// Caché de respaldo de las consultas (memoria + localStorage)
// ---------------------------------------------------------------------
const PREFIJO_CACHE = 'centinela_cache:';
const memoria = new Map();

export const cache = {
  guardar(ruta, valor) {
    const registro = { ...valor, guardado: Date.now() };
    memoria.set(ruta, registro);
    try { localStorage.setItem(PREFIJO_CACHE + ruta, JSON.stringify(registro)); } catch { /* sin espacio o bloqueado */ }
  },
  leer(ruta) {
    if (memoria.has(ruta)) return memoria.get(ruta);
    try {
      const texto = localStorage.getItem(PREFIJO_CACHE + ruta);
      return texto ? JSON.parse(texto) : null;
    } catch {
      return null;
    }
  },
  limpiar() {
    memoria.clear();
    try {
      Object.keys(localStorage).filter((k) => k.startsWith(PREFIJO_CACHE)).forEach((k) => localStorage.removeItem(k));
    } catch { /* almacenamiento no disponible */ }
  },
};

const TIEMPO_LIMITE_MS = 12000;
const MAX_REINTENTOS = 3;
const ESTADOS_TEMPORALES = [502, 503, 504];
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Espera exponencial con variación aleatoria: 0,5 s, 1 s, 2 s (± 25 %). */
const retardo = (intento) => 500 * 2 ** intento * (0.75 + Math.random() * 0.5);

/**
 * Realiza una petición y devuelve { datos, meta }.
 * Lanza ErrorApi si el servidor responde con error.
 */
async function enviar(metodo, ruta, cuerpo) {
  const cabeceras = { 'Content-Type': 'application/json' };
  const token = sesion.obtener();
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta;
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), TIEMPO_LIMITE_MS);
  try {
    respuesta = await fetch(API_URL + ruta, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      signal: control.signal,
    });
  } catch (e) {
    const mensaje = e.name === 'AbortError'
      ? 'El servidor tardó demasiado en responder.'
      : 'No se pudo conectar con el servidor. Verifique que el backend esté encendido.';
    throw new ErrorApi(mensaje, 0);
  } finally {
    clearTimeout(temporizador);
  }

  const json = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || json.ok === false) {
    // 401 en una ruta protegida = sesión vencida: se cierra la sesión.
    if (respuesta.status === 401 && token && ruta !== '/api/auth/login') alExpirar();
    throw new ErrorApi(json.mensaje || `Error ${respuesta.status}`, respuesta.status, json.errores || {});
  }
  return { datos: json.datos, meta: json.meta };
}

/**
 * Envía la petición aplicando la política de reintentos.
 * Solo las consultas GET se repiten automáticamente.
 */
async function peticion(metodo, ruta, cuerpo) {
  const reintentable = metodo === 'GET';
  for (let intento = 0; ; intento++) {
    try {
      const resultado = await enviar(metodo, ruta, cuerpo);
      cambiarEstado('en_linea');
      if (reintentable) cache.guardar(ruta, resultado);
      return resultado;
    } catch (error) {
      const temporal = error.estado === 0 || ESTADOS_TEMPORALES.includes(error.estado);
      if (!temporal) throw error; // errores de validación, permisos, etc.
      if (!reintentable || intento >= MAX_REINTENTOS) {
        cambiarEstado('sin_conexion');
        throw error;
      }
      cambiarEstado('reintentando');
      await esperar(retardo(intento));
    }
  }
}

/** Comprueba si el servidor volvió (lo usa EstadoConexion mientras está sin conexión). */
export async function comprobarServidor() {
  try {
    const r = await fetch(`${API_URL}/api/salud`, { cache: 'no-store' });
    if (r.ok) {
      cambiarEstado('en_linea');
      return true;
    }
  } catch { /* sigue sin conexión */ }
  return false;
}

/** Convierte un objeto en ?clave=valor omitiendo los vacíos. */
export function consulta(parametros = {}) {
  const limpios = Object.entries(parametros).filter(([, v]) => v !== '' && v !== null && v !== undefined);
  return limpios.length ? '?' + new URLSearchParams(limpios).toString() : '';
}

export const api = {
  get: (ruta) => peticion('GET', ruta),
  post: (ruta, cuerpo) => peticion('POST', ruta, cuerpo),
  put: (ruta, cuerpo) => peticion('PUT', ruta, cuerpo),
  patch: (ruta, cuerpo) => peticion('PATCH', ruta, cuerpo),
  delete: (ruta) => peticion('DELETE', ruta),
};
