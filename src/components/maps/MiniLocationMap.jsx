import { useEffect } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'

const pinIcon = L.divIcon({
  className: 'mini-gps-pin',
  html: '<div style="width:22px;height:22px;border-radius:9999px;background:#059669;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
})

function Recenter({ lat, lng }) {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lng], 15, { animate: true })
  }, [map, lat, lng])
  return null
}

export function MiniLocationMap({ latitude, longitude }) {
  if (latitude == null || longitude == null) return null

  return (
    <div className="h-48 overflow-hidden rounded-xl border border-slate-200">
      <MapContainer center={[latitude, longitude]} zoom={15} className="h-full w-full">
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter lat={latitude} lng={longitude} />
        <Marker position={[latitude, longitude]} icon={pinIcon} />
      </MapContainer>
    </div>
  )
}
