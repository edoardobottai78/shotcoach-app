function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}

function osmCategory(tags) {
  const { tourism, natural, historic, leisure } = tags
  if (tourism === 'viewpoint' || natural === 'peak' || natural === 'cliff') return 'panoramico'
  if (natural === 'waterfall' || natural === 'beach' || leisure === 'park' || leisure === 'nature_reserve' || natural === 'wood' || natural === 'forest') return 'natura'
  if (historic) return 'storico'
  if (tourism === 'artwork' || tags.amenity === 'arts_centre') return 'arte'
  return 'attrazione'
}

function osmName(tags) {
  if (tags.name) return tags.name
  if (tags.tourism === 'viewpoint') return 'Punto panoramico'
  if (tags.natural === 'peak') return 'Cima'
  if (tags.natural === 'waterfall') return 'Cascata'
  if (tags.leisure === 'park') return 'Parco'
  return 'Spot'
}

function googleCategory(types) {
  if (types.some(t => ['park', 'national_park', 'beach', 'campground', 'marina', 'natural_feature'].includes(t))) return 'natura'
  if (types.some(t => ['museum', 'church', 'place_of_worship', 'historical_landmark', 'castle', 'ruins', 'monument'].includes(t))) return 'storico'
  if (types.some(t => ['art_gallery', 'sculpture'].includes(t))) return 'arte'
  return 'attrazione'
}

async function fetchOSM(lat, lon, radius) {
  const r = radius
  const query = `
[out:json][timeout:20];
(
  node["tourism"="viewpoint"](around:${r},${lat},${lon});
  node["natural"="peak"](around:${r},${lat},${lon});
  node["natural"="waterfall"]["name"](around:${r},${lat},${lon});
  node["natural"="beach"]["name"](around:${r},${lat},${lon});
  node["tourism"="attraction"]["name"](around:${r},${lat},${lon});
  node["tourism"="artwork"]["name"](around:${r},${lat},${lon});
  node["historic"="castle"]["name"](around:${r},${lat},${lon});
  node["historic"="ruins"]["name"](around:${r},${lat},${lon});
  node["historic"="monument"]["name"](around:${r},${lat},${lon});
  node["historic"="archaeological_site"]["name"](around:${r},${lat},${lon});
  way["leisure"="park"]["name"](around:${r},${lat},${lon});
  way["leisure"="nature_reserve"]["name"](around:${r},${lat},${lon});
);
out center 60;
`.trim()

  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(22000),
  })
  if (!res.ok) throw new Error(`OSM HTTP ${res.status}`)
  const data = await res.json()

  return data.elements.map(el => {
    const sLat = el.type === 'way' ? el.center?.lat : el.lat
    const sLon = el.type === 'way' ? el.center?.lon : el.lon
    if (!sLat || !sLon) return null
    return {
      id: `osm-${el.id}`,
      name: osmName(el.tags),
      lat: sLat,
      lon: sLon,
      category: osmCategory(el.tags),
      distance: haversine(lat, lon, sLat, sLon),
      sources: ['osm'],
    }
  }).filter(Boolean)
}

async function fetchGoogle(lat, lon, radius) {
  const key = process.env.GOOGLE_PLACES_API_KEY
  if (!key) return { spots: [], error: 'no_key' }

  const url = new URL('https://maps.googleapis.com/maps/api/place/nearbysearch/json')
  url.searchParams.set('location', `${lat},${lon}`)
  url.searchParams.set('radius', radius)
  url.searchParams.set('type', 'tourist_attraction')
  url.searchParams.set('key', key)

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) })
  if (!res.ok) return { spots: [], error: `HTTP ${res.status}` }

  const data = await res.json()
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    return { spots: [], error: data.status }
  }

  const spots = (data.results || []).map(p => ({
    id: `google-${p.place_id}`,
    name: p.name,
    lat: p.geometry.location.lat,
    lon: p.geometry.location.lng,
    category: googleCategory(p.types),
    distance: haversine(lat, lon, p.geometry.location.lat, p.geometry.location.lng),
    sources: ['google'],
    rating: p.rating || null,
  }))

  return { spots, error: null }
}

function deduplicate(spots) {
  const seen = new Set()
  return spots.filter(s => {
    const key = `${s.lat.toFixed(4)},${s.lon.toFixed(4)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { lat, lon, radius = 8000 } = req.body
  if (!lat || !lon) return res.status(400).json({ error: 'lat/lon required' })

  const [osmResult, googleResult] = await Promise.allSettled([
    fetchOSM(lat, lon, radius),
    fetchGoogle(lat, lon, radius),
  ])

  const osmSpots = osmResult.status === 'fulfilled' ? osmResult.value : []
  const googleData = googleResult.status === 'fulfilled' ? googleResult.value : { spots: [], error: 'failed' }
  const googleSpots = googleData.spots || []

  const all = deduplicate([...osmSpots, ...googleSpots]).sort((a, b) => a.distance - b.distance)

  return res.status(200).json({ spots: all.slice(0, 40) })
}
