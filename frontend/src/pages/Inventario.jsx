/**
 * MÓDULO 4 - Inventario: catálogo de equipos con stock y kárdex
 * de movimientos (entradas, salidas y ajustes).
 */
import { useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Pencil, Plus, Save, Search, SlidersHorizontal } from 'lucide-react';
import { api, consulta } from '../api/cliente';
import { useAvisos } from '../context/AvisosContext';
import { useConsulta, useDiferido, useEnvio } from '../hooks/useApi';
import { Boton, Campo, Cargando, Encabezado, Insignia, MensajeError, Modal, Paginacion, Vacio } from '../components/ui';
import { CATEGORIAS_EQUIPO, dinero, fechaHora, opciones } from '../utils/formato';

const TIPOS_MOV = {
  entrada: { texto: 'Entrada', tono: 'verde', icono: ArrowDownToLine },
  salida: { texto: 'Salida', tono: 'rojo', icono: ArrowUpFromLine },
  ajuste: { texto: 'Ajuste', tono: 'ambar', icono: SlidersHorizontal },
};

function FormularioEquipo({ equipo, alCerrar, alGuardar }) {
  const avisar = useAvisos();
  const { guardando, errores, error, enviar } = useEnvio();
  const [form, setForm] = useState({
    codigo: equipo?.codigo ?? '', nombre: equipo?.nombre ?? '', marca: equipo?.marca ?? '', modelo: equipo?.modelo ?? '',
    categoria: equipo?.categoria ?? 'sensor', stock: '', stock_minimo: equipo?.stock_minimo ?? 0, precio_unitario: equipo?.precio_unitario ?? '',
  });
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    const { stock, ...resto } = form;
    enviar(async () => {
      if (equipo) await api.put(`/api/equipos/${equipo.id}`, resto);
      else await api.post('/api/equipos', { ...resto, stock });
      avisar(equipo ? 'Equipo actualizado' : 'Equipo agregado al catálogo');
      alGuardar();
    }).catch(() => {});
  };

  return (
    <Modal abierto titulo={equipo ? 'Editar equipo' : 'Nuevo equipo'} alCerrar={alCerrar} pie={<>
      <Boton variante="secundario" onClick={alCerrar}>Cancelar</Boton>
      <Boton form="form-inv" type="submit" icono={Save} cargando={guardando}>Guardar</Boton>
    </>}>
      <form id="form-inv" className="formulario" onSubmit={guardar}>
        <MensajeError error={error && !Object.keys(errores).length ? error : null} />
        <Campo etiqueta="Código" value={form.codigo} onChange={cambiar('codigo')} error={errores.codigo} required />
        <Campo etiqueta="Categoría" tipo="select" opciones={opciones(CATEGORIAS_EQUIPO)} value={form.categoria} onChange={cambiar('categoria')} required />
        <Campo etiqueta="Nombre" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} required ancho="completo" />
        <Campo etiqueta="Marca" value={form.marca} onChange={cambiar('marca')} />
        <Campo etiqueta="Modelo" value={form.modelo} onChange={cambiar('modelo')} />
        {!equipo && <Campo etiqueta="Stock inicial" tipo="number" min="0" value={form.stock} onChange={cambiar('stock')} error={errores.stock} />}
        <Campo etiqueta="Stock mínimo" tipo="number" min="0" value={form.stock_minimo} onChange={cambiar('stock_minimo')} error={errores.stock_minimo} ayuda="Alerta cuando el stock llega a este valor" />
        <Campo etiqueta="Precio unitario (USD)" tipo="number" min="0" step="0.01" value={form.precio_unitario} onChange={cambiar('precio_unitario')} error={errores.precio_unitario} />
      </form>
    </Modal>
  );
}

function FormularioMovimiento({ equipo, alCerrar, alGuardar }) {
  const avisar = useAvisos();
  const { guardando, errores, error, enviar } = useEnvio();
  const [form, setForm] = useState({ tipo: 'entrada', cantidad: 1, referencia: '', nota: '' });
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const guardar = (e) => {
    e.preventDefault();
    enviar(async () => {
      const { datos } = await api.post(`/api/equipos/${equipo.id}/movimientos`, form);
      avisar(`Stock de ${equipo.codigo}: ${datos.stock} unidades`);
      alGuardar();
    }).catch(() => {});
  };

  return (
    <Modal abierto titulo={`Movimiento de ${equipo.nombre}`} alCerrar={alCerrar} pie={<>
      <Boton variante="secundario" onClick={alCerrar}>Cancelar</Boton>
      <Boton form="form-mov" type="submit" icono={Save} cargando={guardando}>Registrar</Boton>
    </>}>
      <form id="form-mov" className="formulario" onSubmit={guardar}>
        <MensajeError error={error && !Object.keys(errores).length ? error : null} />
        <p className="texto-suave campo-completo">Stock actual: <strong>{equipo.stock}</strong> unidades</p>
        <Campo etiqueta="Tipo" tipo="select" opciones={opciones(TIPOS_MOV)} value={form.tipo} onChange={cambiar('tipo')} />
        <Campo etiqueta="Cantidad" tipo="number" value={form.cantidad} onChange={cambiar('cantidad')} error={errores.cantidad} required ayuda={form.tipo === 'ajuste' ? 'Use un valor negativo para restar' : ''} />
        <Campo etiqueta="Referencia" value={form.referencia} onChange={cambiar('referencia')} placeholder="N.º de factura o guía" />
        <Campo etiqueta="Nota" value={form.nota} onChange={cambiar('nota')} />
      </form>
    </Modal>
  );
}

export default function Inventario() {
  const [pestana, setPestana] = useState('catalogo');
  const [texto, setTexto] = useState('');
  const [categoria, setCategoria] = useState('');
  const [bajoStock, setBajoStock] = useState(false);
  const [paginaMov, setPaginaMov] = useState(1);
  const [modal, setModal] = useState(null);
  const q = useDiferido(texto);

  const equipos = useConsulta('/api/equipos' + consulta({ q, categoria, bajo_stock: bajoStock ? 1 : '' }));
  const movimientos = useConsulta(pestana === 'kardex' ? '/api/movimientos' + consulta({ pagina: paginaMov }) : null);
  const recargarTodo = () => { setModal(null); equipos.recargar(); movimientos.recargar(); };
  const valorTotal = (equipos.datos || []).reduce((s, e) => s + Number(e.valor_total), 0);

  return (
    <>
      <Encabezado titulo="Inventario de equipos" descripcion={`Valor del inventario mostrado: ${dinero(valorTotal)}`}>
        <Boton icono={Plus} onClick={() => setModal({ tipo: 'equipo' })}>Nuevo equipo</Boton>
      </Encabezado>

      <div className="pestanas">
        <button className={pestana === 'catalogo' ? 'activa' : ''} onClick={() => setPestana('catalogo')}>Catálogo y stock</button>
        <button className={pestana === 'kardex' ? 'activa' : ''} onClick={() => setPestana('kardex')}>Kárdex de movimientos</button>
      </div>

      {pestana === 'catalogo' ? (
        <>
          <div className="filtros">
            <div className="buscador"><Search size={16} /><input placeholder="Buscar por código, nombre, marca o modelo" value={texto} onChange={(e) => setTexto(e.target.value)} /></div>
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="">Todas las categorías</option>
              {opciones(CATEGORIAS_EQUIPO).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
            </select>
            <label className="casilla"><input type="checkbox" checked={bajoStock} onChange={(e) => setBajoStock(e.target.checked)} /> Solo stock bajo</label>
          </div>
          <MensajeError error={equipos.error} />
          <section className="tarjeta sin-relleno">
            {equipos.cargando && !equipos.datos ? <Cargando /> : equipos.datos.length === 0 ? <Vacio /> : (
              <div className="tabla-contenedor">
                <table className="tabla">
                  <thead><tr><th>Código</th><th>Equipo</th><th>Categoría</th><th>Stock</th><th>Precio</th><th>Valor</th><th></th></tr></thead>
                  <tbody>
                    {equipos.datos.map((e) => (
                      <tr key={e.id}>
                        <td><strong>{e.codigo}</strong></td>
                        <td><div className="celda-doble"><strong>{e.nombre}</strong><span>{e.marca} {e.modelo}</span></div></td>
                        <td>{CATEGORIAS_EQUIPO[e.categoria]}</td>
                        <td>{Number(e.bajo_stock) ? <Insignia tono="rojo">{e.stock} (mín. {e.stock_minimo})</Insignia> : <span>{e.stock}</span>}</td>
                        <td>{dinero(e.precio_unitario)}</td>
                        <td>{dinero(e.valor_total)}</td>
                        <td className="acciones-fila">
                          <button className="icono-boton" title="Registrar movimiento" onClick={() => setModal({ tipo: 'movimiento', equipo: e })}><SlidersHorizontal size={16} /></button>
                          <button className="icono-boton" title="Editar" onClick={() => setModal({ tipo: 'equipo', equipo: e })}><Pencil size={16} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="tarjeta sin-relleno">
          <MensajeError error={movimientos.error} />
          {movimientos.cargando && !movimientos.datos ? <Cargando /> : movimientos.datos?.length === 0 ? <Vacio /> : (
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead><tr><th>Fecha</th><th>Equipo</th><th>Tipo</th><th>Cantidad</th><th>Referencia</th><th>Nota</th><th>Usuario</th></tr></thead>
                <tbody>
                  {movimientos.datos?.map((m) => {
                    const t = TIPOS_MOV[m.tipo];
                    return (
                      <tr key={m.id}>
                        <td>{fechaHora(m.fecha)}</td>
                        <td><div className="celda-doble"><strong>{m.codigo}</strong><span>{m.equipo_nombre}</span></div></td>
                        <td><Insignia tono={t.tono}>{t.texto}</Insignia></td>
                        <td><strong className={m.tipo === 'salida' || m.cantidad < 0 ? 'texto-rojo' : 'texto-verde'}>{m.tipo === 'salida' ? `−${m.cantidad}` : m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}</strong></td>
                        <td>{m.referencia || '—'}</td>
                        <td>{m.nota || '—'}</td>
                        <td>{m.usuario_nombre || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <Paginacion meta={movimientos.meta} alCambiar={setPaginaMov} />
        </section>
      )}

      {modal?.tipo === 'equipo' && <FormularioEquipo equipo={modal.equipo} alCerrar={() => setModal(null)} alGuardar={recargarTodo} />}
      {modal?.tipo === 'movimiento' && <FormularioMovimiento equipo={modal.equipo} alCerrar={() => setModal(null)} alGuardar={recargarTodo} />}
    </>
  );
}
