function normalizeAddressParts(addr = {}, displayName = '') {
  const streetParts = [
    addr.house_number,
    addr.road || addr.pedestrian || addr.residential,
    addr.neighbourhood || addr.suburb || addr.quarter,
    addr.postcode,
  ].filter(Boolean)

  const district =
    addr.state_district ||
    addr.county ||
    addr.city ||
    addr.town ||
    addr.region ||
    ''

  const village =
    addr.village ||
    addr.hamlet ||
    addr.town ||
    addr.suburb ||
    addr.neighbourhood ||
    addr.city_district ||
    (addr.county && addr.county !== addr.state_district ? addr.county : '') ||
    addr.city ||
    addr.locality ||
    ''

  const state = addr.state || addr.region || ''

  const address =
    displayName ||
    streetParts.join(', ') ||
    [village, district, state].filter(Boolean).join(', ')

  return {
    address: address.trim(),
    village: village.trim() || district.trim() || state.trim(),
    district: district.trim() || village.trim() || state.trim(),
    state: state.trim() || district.trim(),
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function fetchNominatim(latitude, longitude) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    latitude,
  )}&lon=${encodeURIComponent(longitude)}&addressdetails=1&accept-language=en`

  const response = await fetchWithTimeout(url, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error(`Nominatim HTTP ${response.status}`)
  }
  const data = await response.json()
  if (!data || data.error) {
    throw new Error(data?.error || 'Address not found for coordinates')
  }
  const normalized = normalizeAddressParts(data.address || {}, data.display_name || '')
  if (!normalized.address || !normalized.state) {
    throw new Error('Incomplete address returned by Nominatim')
  }
  return normalized
}

async function fetchBigDataCloud(latitude, longitude) {
  const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
    latitude,
  )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`

  const response = await fetchWithTimeout(url)
  if (!response.ok) {
    throw new Error(`BigDataCloud HTTP ${response.status}`)
  }
  const data = await response.json()
  const locality = data.locality || data.city || ''
  const adminList = Array.isArray(data.localityInfo?.administrative)
    ? data.localityInfo.administrative
    : []
  const districtObj = adminList.find((item) => item.adminLevel === 5 || item.adminLevel === 6)
  const district = (districtObj?.name || data.city || locality).replace(/\s+district$/i, '')
  const state = data.principalSubdivision || ''
  const address = [locality, district, state, data.countryName].filter(Boolean).join(', ')

  if (!address || !state) {
    throw new Error('Incomplete address returned by fallback geocoder')
  }

  return {
    address,
    village: locality || district || state,
    district: district || locality || state,
    state,
  }
}

export async function reverseGeocode(latitude, longitude) {
  try {
    return await fetchNominatim(latitude, longitude)
  } catch {
    return await fetchBigDataCloud(latitude, longitude)
  }
}
