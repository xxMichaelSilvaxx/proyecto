/**
 * Componentes de interfaz reutilizables en todas las pantallas:
 * botones, insignias, campos de formulario, ventanas modales, etc.
 */
import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Inbox, Loader2, X } from 'lucide-react';

/** Insignia de color para estados y prioridades. */
export function Insignia({ tono = 'gris', children }) {
  return <span className={`insignia insignia-${tono}`}>{children}</span>;
}

/** Insignia a partir de un catálogo de formato.js (texto + tono). */
export function InsigniaCatalogo({ catalogo, valor }) {
  const item = catalogo[valor];
  if (!item) return <Insignia>{valor}</Insignia>;
  return <Insignia tono={item.tono}>{item.texto}</Insignia>;
}

export function Boton({ variante = 'primario', icono: Icono, cargando, children, ...props }) {
  return (
    <button className={`boton boton-${variante}`} disabled={cargando || props.disabled} {...props}>
      {cargando ? <Loader2 size={16} className="girar" /> : Icono && <Icono size={16} />}
      {children && <span>{children}</span>}
    </button>
  );
}

/**
 * Campo de formulario con etiqueta y mensaje de error.
 * tipo: text, email, number, date, datetime-local, select, textarea...
 */
export function Campo({ etiqueta, error, tipo = 'text', opciones, ayuda, ancho, ...props }) {
  let control;
  if (tipo === 'select') {
    control = (
      <select {...props}>
        {props.placeholder !== undefined && <option value="">{props.placeholder}</option>}
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>{o.texto}</option>
        ))}
      </select>
    );
  } else if (tipo === 'textarea') {
    control = <textarea rows={3} {...props} />;
  } else {
    control = <input type={tipo} {...props} />;
  }
  return (
    <label className={`campo ${error ? 'campo-error' : ''} ${ancho === 'completo' ? 'campo-completo' : ''}`}>
      <span className="campo-etiqueta">{etiqueta}{props.required && <b> *</b>}</span>
      {control}
      {error ? <small className="campo-mensaje">{error}</small> : ayuda && <small className="campo-ayuda">{ayuda}</small>}
    </label>
  );
}

/** Ventana modal. Se cierra con la tecla Escape o el botón X. */
export function Modal({ titulo, abierto, alCerrar, children, pie, ancho = 'normal' }) {
  useEffect(() => {
    if (!abierto) return undefined;
    const tecla = (e) => e.key === 'Escape' && alCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierto, alCerrar]);

  if (!abierto) return null;
  return (
    <div className="modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div className={`modal modal-${ancho}`} role="dialog" aria-modal="true" aria-label={titulo}>
        <header className="modal-cabecera">
          <h3>{titulo}</h3>
          <button className="icono-boton" onClick={alCerrar} aria-label="Cerrar"><X size={18} /></button>
        </header>
        <div className="modal-cuerpo">{children}</div>
        {pie && <footer className="modal-pie">{pie}</footer>}
      </div>
    </div>
  );
}

export function Cargando({ texto = 'Cargando...' }) {
  return <div className="estado-vacio"><Loader2 className="girar" size={22} /> {texto}</div>;
}

export function Vacio({ texto = 'No hay registros para mostrar' }) {
  return <div className="estado-vacio"><Inbox size={22} /> {texto}</div>;
}

export function MensajeError({ error }) {
  if (!error) return null;
  return <div className="alerta alerta-error">{error.message || String(error)}</div>;
}

/** Controles de paginación a partir del bloque "meta" de la API. */
export function Paginacion({ meta, alCambiar }) {
  if (!meta || meta.paginas <= 1) return null;
  return (
    <div className="paginacion">
      <span>{meta.total} registros · página {meta.pagina} de {meta.paginas}</span>
      <div>
        <button className="icono-boton" disabled={meta.pagina <= 1} onClick={() => alCambiar(meta.pagina - 1)} aria-label="Anterior"><ChevronLeft size={18} /></button>
        <button className="icono-boton" disabled={meta.pagina >= meta.paginas} onClick={() => alCambiar(meta.pagina + 1)} aria-label="Siguiente"><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}

/** Encabezado de cada pantalla con título, descripción y acciones. */
export function Encabezado({ titulo, descripcion, children }) {
  return (
    <div className="encabezado">
      <div>
        <h1>{titulo}</h1>
        {descripcion && <p>{descripcion}</p>}
      </div>
      {children && <div className="encabezado-acciones">{children}</div>}
    </div>
  );
}

/** Tarjeta de indicador (KPI) para el dashboard. */
export function Indicador({ icono: Icono, etiqueta, valor, detalle, tono = 'azul' }) {
  return (
    <div className="indicador">
      <div className={`indicador-icono tono-${tono}`}><Icono size={20} /></div>
      <div>
        <span className="indicador-etiqueta">{etiqueta}</span>
        <strong className="indicador-valor">{valor}</strong>
        {detalle && <span className="indicador-detalle">{detalle}</span>}
      </div>
    </div>
  );
}
