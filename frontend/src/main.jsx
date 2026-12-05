/**
 * Punto de entrada del frontend.
 * Se usa HashRouter (URLs con #) porque GitHub Pages no permite
 * redirigir todas las rutas a index.html; así no aparecen errores 404
 * al recargar una página interna.
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { AvisosProvider } from './context/AvisosContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <AuthProvider>
        <AvisosProvider>
          <App />
        </AvisosProvider>
      </AuthProvider>
    </HashRouter>
  </React.StrictMode>,
);
