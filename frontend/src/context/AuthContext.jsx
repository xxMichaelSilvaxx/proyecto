/**
 * Contexto de autenticación: guarda el usuario que inició sesión y
 * ofrece las funciones entrar() y salir() a toda la aplicación.
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, registrarExpiracion, sesion } from '../api/cliente';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  const salir = useCallback(() => {
    sesion.borrar();
    setUsuario(null);
  }, []);

  // Al abrir la aplicación, si hay un token guardado se recupera el perfil.
  useEffect(() => {
    registrarExpiracion(salir);
    if (!sesion.obtener()) {
      setCargando(false);
      return;
    }
    api.get('/api/auth/perfil')
      .then(({ datos }) => setUsuario(datos))
      .catch(() => sesion.borrar())
      .finally(() => setCargando(false));
  }, [salir]);

  const entrar = async (email, clave) => {
    const { datos } = await api.post('/api/auth/login', { email, clave });
    sesion.guardar(datos.token);
    setUsuario(datos.usuario);
    return datos.usuario;
  };

  /** Comprueba si el usuario tiene alguno de los roles indicados. */
  const tieneRol = (...roles) => !!usuario && roles.includes(usuario.rol);

  return (
    <AuthContext.Provider value={{ usuario, cargando, entrar, salir, tieneRol }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
