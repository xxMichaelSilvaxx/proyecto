/**
 * Mapa pequeño para ubicar una instalación: al hacer clic se
 * toman la latitud y la longitud del punto seleccionado.
 */
import { MapContainer, TileLayer, CircleMarker, useMapEvents } from 'react-leaflet';

function CapturarClic({ alElegir }) {
  useMapEvents({ click: (e) => alElegir(e.latlng.lat.toFixed(7), e.latlng.lng.toFixed(7)) });
  return null;
}

export default function SelectorUbicacion({ latitud, longitud, alElegir }) {
  const punto = latitud && longitud ? [Number(latitud), Number(longitud)] : null;
  return (
    <div className="mapa" style={{ height: 220 }}>
      <MapContainer center={punto || [-2.17, -79.92]} zoom={punto ? 15 : 12} style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <CapturarClic alElegir={alElegir} />
        {punto && <CircleMarker center={punto} radius={9} pathOptions={{ color: '#fff', weight: 2, fillColor: '#0d9488', fillOpacity: 1 }} />}
      </MapContainer>
    </div>
  );
}
