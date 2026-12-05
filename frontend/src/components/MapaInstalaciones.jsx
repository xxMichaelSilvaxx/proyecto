/**
 * Mapa de Guayaquil con las instalaciones (Leaflet + OpenStreetMap).
 * El color del marcador indica la situación:
 *   verde = sin novedades, ámbar = órdenes abiertas, rojo = equipos en falla.
 */
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { TIPOS_SISTEMA } from '../utils/formato';

const CENTRO_GUAYAQUIL = [-2.17, -79.92];

function colorMarcador(i) {
  if (Number(i.equipos_en_falla) > 0) return '#dc2626';
  if (Number(i.ordenes_abiertas) > 0) return '#d97706';
  if (i.estado !== 'activa') return '#64748b';
  return '#0d9488';
}

export default function MapaInstalaciones({ instalaciones, alto = 420 }) {
  const conCoordenadas = instalaciones.filter((i) => i.latitud && i.longitud);
  return (
    <div className="mapa" style={{ height: alto }}>
      <MapContainer center={CENTRO_GUAYAQUIL} zoom={12} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {conCoordenadas.map((i) => (
          <CircleMarker
            key={i.id}
            center={[Number(i.latitud), Number(i.longitud)]}
            radius={10}
            pathOptions={{ color: '#fff', weight: 2, fillColor: colorMarcador(i), fillOpacity: 0.95 }}
          >
            <Popup>
              <strong>{i.nombre}</strong><br />
              {i.cliente_nombre}<br />
              {TIPOS_SISTEMA[i.tipo_sistema]} · {i.sector}<br />
              {Number(i.ordenes_abiertas) > 0 && <>{i.ordenes_abiertas} orden(es) abierta(s)<br /></>}
              {Number(i.equipos_en_falla) > 0 && <>{i.equipos_en_falla} equipo(s) en falla<br /></>}
              <Link to={`/instalaciones/${i.id}`}>Ver ficha</Link>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      <div className="mapa-leyenda">
        <span><i style={{ background: '#0d9488' }} /> Sin novedades</span>
        <span><i style={{ background: '#d97706' }} /> Órdenes abiertas</span>
        <span><i style={{ background: '#dc2626' }} /> Equipos en falla</span>
      </div>
    </div>
  );
}
