/**
 * TOLERANCIA A FALLOS - Contención de errores de la interfaz (Error Boundary).
 *
 * Si una pantalla falla por un error inesperado de programación, React
 * normalmente deja toda la aplicación en blanco. Este componente aísla
 * el fallo: muestra un mensaje amable solo en el área de contenido, el
 * menú sigue funcionando y el usuario puede reintentar o volver al inicio.
 */
import { Component } from 'react';
import { AlertOctagon, Home, RotateCcw } from 'lucide-react';

export default class LimiteErrores extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Queda registrado en la consola del navegador para el equipo de desarrollo.
    console.error('[Centinela] Error en la interfaz:', error, info.componentStack);
  }

  componentDidUpdate(anteriores) {
    // Al navegar a otra pantalla se limpia el error.
    if (this.state.error && anteriores.clave !== this.props.clave) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="tarjeta pantalla-error">
        <AlertOctagon size={40} />
        <h2>Esta sección tuvo un problema</h2>
        <p>El resto del sistema sigue funcionando. Puede reintentar o volver al inicio.</p>
        <div className="encabezado-acciones">
          <button className="boton boton-primario" onClick={() => this.setState({ error: null })}><RotateCcw size={16} /> Reintentar</button>
          <a className="boton boton-secundario" href="#/"><Home size={16} /> Ir al inicio</a>
        </div>
      </div>
    );
  }
}
