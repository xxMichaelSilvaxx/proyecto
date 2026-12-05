/**
 * Cliente HTTP de la API de Centinela.
 * Centraliza la URL base, el envío del token y el manejo de errores,
 * para que las pantallas solo llamen a api.get('/api/clientes').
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


/**
 * Realiza una petición y devuelve { datos, meta }.
 * Lanza ErrorApi si el servidor responde con error.
 */
async function enviar(metodo, ruta, cuerpo) {
  const cabeceras = { 'Content-Type': 'application/json' };
  const token = sesion.obtener();
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(API_URL + ruta, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch (e) {
    throw new ErrorApi('No se pudo conectar con el servidor. Verifique que el backend esté encendido.', 0);
  } finally {
  }

  const json = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || json.ok === false) {
    // 401 en una ruta protegida = sesión vencida: se cierra la sesión.
    if (respuesta.status === 401 && token && ruta !== '/api/auth/login') alExpirar();
    throw new ErrorApi(json.mensaje || `Error ${respuesta.status}`, respuesta.status, json.errores || {});
  }
  return { datos: json.datos, meta: json.meta };
}

const peticion = enviar;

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
