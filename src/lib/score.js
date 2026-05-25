export function calcVotoGlobale({ composizione, tecnica, luce, impatto_visivo }) {
  const raw = composizione * 0.30 + tecnica * 0.25 + luce * 0.25 + impatto_visivo * 0.20
  return +raw.toFixed(1)
}

export function scoreColor(voto) {
  if (voto >= 8) return '#2E5A4E'
  if (voto >= 6) return '#B8860B'
  return '#C0392B'
}
