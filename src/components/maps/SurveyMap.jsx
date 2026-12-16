import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import {
  formatCoords,
  formatDateTime,
  formatRelativeTime,
  getGoogleMapsUrl,
} from '../../utils/formatters'

function createPinIcon(color, label) {
  return L.divIcon({
    className: 'custom-leaflet-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};color:#fff;font-size:12px;font-weight:700;border:2.5px solid #fff;box-shadow:0 4px 10px rgba(15,23,42,0.28);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  })
}

const farmerIcon = createPinIcon('#059669', 'F')
const officerIcon = createPinIcon('#4f46e5', 'O')

function FitBounds({ points }) {
  const map = useMap()

  useEffect(() => {
    if (!points.length) return
    if (points.length === 1) {
      map.setView(points[0], 13, { animate: true })
      return
    }
    const bounds = L.latLngBounds(points)
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 })
  }, [map, points])

  return null
}

export function SurveyMap({
  surveys = [],
  officers = [],
  showSurveys = true,
  showOfficers = true,
  heightClass = 'h-[480px]',
}) {
  const activePoints = useMemo(() => {
    const pts = []
    if (showSurveys) {
      surveys.forEach((s) => {
        if (s.latitude != null && s.longitude != null) pts.push([s.latitude, s.longitude])
      })
    }
    if (showOfficers) {
      officers.forEach((o) => {
        if (o.last_latitude != null && o.last_longitude != null) {
          pts.push([o.last_latitude, o.last_longitude])
        }
      })
    }
    return pts
  }, [surveys, officers, showSurveys, showOfficers])

  const defaultCenter = activePoints[0] || [20.5937, 78.9629]

  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${heightClass}`}>
      <MapContainer center={defaultCenter} zoom={5} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={activePoints} />

        {showSurveys &&
          surveys.map((survey) => (
            <Marker
              key={`survey-${survey.id}`}
              position={[survey.latitude, survey.longitude]}
              icon={farmerIcon}
            >
              <Popup>
                <div className="min-w-[210px] space-y-1 text-xs text-slate-700">
                  <p className="text-sm font-bold text-emerald-700">{survey.farmer_name}</p>
                  <p>
                    <span className="font-semibold">Mobile:</span> {survey.mobile_number}
                  </p>
                  <p>
                    <span className="font-semibold">Location:</span> {survey.village},{' '}
                    {survey.district}, {survey.state}
                  </p>
                  {survey.crop_or_category && (
                    <p>
                      <span className="font-semibold">Crop/Type:</span> {survey.crop_or_category}
                    </p>
                  )}
                  <p>
                    <span className="font-semibold">Officer:</span> {survey.officer_name}
                  </p>
                  <p>
                    <span className="font-semibold">GPS:</span>{' '}
                    {formatCoords(survey.latitude, survey.longitude)}
                  </p>
                  <p className="text-[11px] text-slate-500">{formatDateTime(survey.surveyed_at)}</p>
                  <a
                    href={getGoogleMapsUrl(survey.latitude, survey.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block font-semibold text-sky-600 hover:underline"
                  >
                    Open in Google Maps &rarr;
                  </a>
                </div>
              </Popup>
            </Marker>
          ))}

        {showOfficers &&
          officers
            .filter((o) => o.last_latitude != null && o.last_longitude != null)
            .map((officer) => (
              <Marker
                key={`officer-${officer.id}`}
                position={[officer.last_latitude, officer.last_longitude]}
                icon={officerIcon}
              >
                <Popup>
                  <div className="min-w-[200px] space-y-1 text-xs text-slate-700">
                    <p className="text-sm font-bold text-indigo-700">Officer: {officer.full_name}</p>
                    <p>
                      <span className="font-semibold">Phone:</span> {officer.phone}
                    </p>
                    {officer.assigned_region && (
                      <p>
                        <span className="font-semibold">Region:</span> {officer.assigned_region}
                      </p>
                    )}
                    <p>
                      <span className="font-semibold">Surveys:</span> {officer.survey_count}
                    </p>
                    <p>
                      <span className="font-semibold">Last Seen:</span>{' '}
                      {formatRelativeTime(officer.last_location_at)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatCoords(officer.last_latitude, officer.last_longitude)}
                    </p>
                  </div>
                </Popup>
              </Marker>
            ))}
      </MapContainer>
    </div>
  )
}
