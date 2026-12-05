import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración de Vite.
// base: './' genera rutas relativas, así el mismo build funciona en
// GitHub Pages (https://usuario.github.io/repositorio/) y en local.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
  build: {
    // Separa las librerías grandes en archivos propios para que el
    // navegador las guarde en caché y la carga inicial sea más rápida.
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          graficos: ['recharts'],
          mapas: ['leaflet', 'react-leaflet'],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
});
