import { useCallback, useEffect, useRef, useState } from 'react'

export function useGeolocation({ onLocationCaptured } = {}) {
  const [status, setStatus] = useState('idle') // idle | requesting | granted | denied | unavailable | error
  const [permissionState, setPermissionState] = useState('prompt') // prompt | granted | denied
  const [coords, setCoords] = useState(null)
  const [error, setError] = useState(null)

  const onLocationCapturedRef = useRef(onLocationCaptured)
  onLocationCapturedRef.current = onLocationCaptured

  const pendingPromiseRef = useRef(null)

  useEffect(() => {
    if (!navigator?.permissions?.query) return
    let mounted = true
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((result) => {
        if (!mounted) return
        setPermissionState(result.state)
        result.onchange = () => {
          setPermissionState(result.state)
        }
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  const requestLocation = useCallback(() => {
    if (pendingPromiseRef.current) {
      return pendingPromiseRef.current
    }

    const promise = new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        const msg = 'Geolocation is not supported by this browser.'
        setStatus('unavailable')
        setError(msg)
        pendingPromiseRef.current = null
        reject(new Error(msg))
        return
      }

      setStatus('requesting')
      setError(null)

      navigator.geolocation.getCurrentPosition(
        (position) => {
          pendingPromiseRef.current = null
          const captured = {
            latitude: Number(position.coords.latitude.toFixed(6)),
            longitude: Number(position.coords.longitude.toFixed(6)),
            accuracy: Math.round(position.coords.accuracy || 0),
            timestamp: new Date(position.timestamp).toISOString(),
          }
          setCoords(captured)
          setStatus('granted')
          setPermissionState('granted')
          if (onLocationCapturedRef.current) {
            onLocationCapturedRef.current(captured)
          }
          resolve(captured)
        },
        (geoErr) => {
          pendingPromiseRef.current = null
          let message = 'Unable to retrieve your current location.'
          if (geoErr.code === geoErr.PERMISSION_DENIED) {
            setStatus('denied')
            setPermissionState('denied')
            message =
              'Location permission was denied. Please enable location access in your browser site settings and retry.'
          } else if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
            setStatus('error')
            message = 'GPS signal unavailable. Please move to an open area or check device location services.'
          } else if (geoErr.code === geoErr.TIMEOUT) {
            setStatus('error')
            message = 'Location request timed out. Please try again.'
          } else {
            setStatus('error')
          }
          setError(message)
          reject(new Error(message))
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        },
      )
    })

    pendingPromiseRef.current = promise
    return promise
  }, [])

  return {
    status,
    permissionState,
    coords,
    error,
    requestLocation,
  }
}
