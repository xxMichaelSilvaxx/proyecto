/**
 * Avisos flotantes (toasts) para confirmar acciones o mostrar errores.
 * Uso: const avisar = useAvisos();  avisar('Cliente guardado');
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from './AuthContext';

const AvisosContext = createContext(() => {});

export function AvisosProvider({ children }) {
  const [avisos, setAvisos] = useState([]);
  const { usuario } = useAuth();

  // Al cambiar de usuario (entrar o salir) se descartan los avisos anteriores.
  useEffect(() => { setAvisos([]); }, [usuario?.id]);

  const avisar = useCallback((texto, tipo = 'exito') => {
    const id = Date.now() + Math.random();
    setAvisos((lista) => [...lista, { id, texto, tipo }]);
    setTimeout(() => setAvisos((lista) => lista.filter((a) => a.id !== id)), 4500);
  }, []);

  return (
    <AvisosContext.Provider value={avisar}>
      {children}
      <div className="avisos" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`aviso aviso-${a.tipo}`}>
            {a.tipo === 'exito' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            <span>{a.texto}</span>
          </div>
        ))}
      </div>
    </AvisosContext.Provider>
  );
}

export const useAvisos = () => useContext(AvisosContext);
