import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `Sei un coach fotografico esperto. L'utente descrive una scena che vuole fotografare. Rispondi SOLO con un oggetto JSON valido, senza testo aggiuntivo, senza backtick, senza markdown.

Struttura JSON richiesta:
{
  "soggetto": "string",
  "categoria": "paesaggio | ritratto | architettura | macro | street | dettaglio-close-up | altro",
  "difficolta_scena": 1-5,
  "impostazioni": {
    "apertura": "string con spiegazione",
    "velocita": "string con spiegazione",
    "iso": "string con spiegazione",
    "focale": "string con spiegazione"
  },
  "composizione": ["string", "string", "string", "string"],
  "luce": ["string", "string", "string", "string"],
  "errori_da_evitare": ["string", "string", "string", "string"],
  "momento_ideale": "string",
  "drill_pre_scatto": "string"
}

Se tipo_fotocamera è "smartphone", adatta le impostazioni di conseguenza (niente apertura manuale, focus sul computational photography, modalità ritratto, ecc.).

The user's equipment:
- Drone: DJI Avata 1 (FPV), DJI Mini 3, DJI Phantom 4
- Camera: Canon EOS 760D
- Lenses: Canon EF-S 18-200mm f/3.5-5.6 IS, Canon EF 35mm f/2 IS USM, Canon EF 300mm f/4 L IS, Sigma 17-70mm f/2.8-4 DC, Sigma 10-20mm f/4-5.6 DC HSM
- Filters: Hoya 58mm kit (UV, PLC, ND), Hoya 77mm kit (UV, PLC, ND)`

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { descrizione, tipo_fotocamera } = req.body
  if (!descrizione || !tipo_fotocamera) {
    return res.status(400).json({ error: 'Missing descrizione or tipo_fotocamera' })
  }

  const ALLOWED_TYPES = ['mirrorless', 'smartphone']
  if (!ALLOWED_TYPES.includes(tipo_fotocamera)) {
    return res.status(400).json({ error: 'tipo_fotocamera non valido' })
  }

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `Tipo fotocamera: ${tipo_fotocamera}\n\nScena da fotografare: ${descrizione}`,
      }]
    })

    const content = response.content?.[0]
    if (!content || !content.text) {
      return res.status(500).json({ error: 'Risposta vuota dal modello' })
    }

    let result
    try {
      const cleaned = content.text.replace(/^```json\s*|\s*```$/g, '').trim()
      result = JSON.parse(cleaned)
    } catch {
      console.error('JSON parse error. Raw text:', content.text.slice(0, 200))
      return res.status(500).json({ error: 'Risposta non valida dal modello' })
    }

    res.status(200).json(result)
  } catch (err) {
    console.error('API error:', err.message)
    res.status(500).json({ error: 'Errore durante la pianificazione. Riprova.' })
  }
}
