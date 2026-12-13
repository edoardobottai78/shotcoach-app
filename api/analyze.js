import Anthropic from '@anthropic-ai/sdk'

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '4.5mb',
    },
  },
}

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `Sei un coach fotografico esperto. Analizza la foto e rispondi SOLO con un oggetto JSON valido, senza testo aggiuntivo, senza backtick, senza markdown.

Struttura JSON richiesta:
{
  "soggetto": "string — descrizione breve scena",
  "categoria": "paesaggio | ritratto | architettura | macro | street | dettaglio-close-up | altro",
  "voti": {
    "composizione": { "voto": 1-10, "giudizio": "string specifico sulla foto" },
    "tecnica": { "voto": 1-10, "giudizio": "string specifico sulla foto" },
    "luce": { "voto": 1-10, "giudizio": "string specifico sulla foto" },
    "impatto_visivo": { "voto": 1-10, "giudizio": "string specifico sulla foto" }
  },
  "punti_di_forza": ["string", "string", "string"],
  "aree_di_miglioramento": [
    { "problema": "string", "soluzione": "string azionabile" },
    { "problema": "string", "soluzione": "string azionabile" },
    { "problema": "string", "soluzione": "string azionabile" }
  ],
  "tip_scatto": {
    "apertura": "string", "iso": "string", "velocita": "string", "focale": "string",
    "composizione": "string"
  },
  "tip_postproduzione": {
    "lightroom": "string — istruzioni specifiche Lightroom",
    "photoshop": "string — istruzioni specifiche Photoshop"
  },
  "stile_riferimento": "string — fotografo citato con contesto"
}

The user's equipment:
- Drone: DJI Avata 1 (FPV), DJI Mini 3, DJI Phantom 4
- Camera: Canon EOS 760D
- Lenses: Canon EF-S 18-200mm f/3.5-5.6 IS, Canon EF 35mm f/2 IS USM, Canon EF 300mm f/4 L IS, Sigma 17-70mm f/2.8-4 DC, Sigma 10-20mm f/4-5.6 DC HSM
- Filters: Hoya 58mm kit (UV, PLC, ND), Hoya 77mm kit (UV, PLC, ND)`

const SCOUTING_PROMPT = `Sei un coach fotografico. L'utente ti manda una foto iPhone di una location che vuole fotografare con la sua macchina digitale (mirrorless/reflex). Analizza la scena e rispondi SOLO con un oggetto JSON valido, senza testo aggiuntivo, senza backtick, senza markdown.

{
  "soggetto": "string — descrizione breve della scena",
  "categoria": "paesaggio | ritratto | architettura | macro | street | dettaglio-close-up | altro",
  "potenziale_scena": 1-10,
  "lettura_luce": "string — analisi della luce attuale nella foto iPhone",
  "momento_ideale": "string — quando tornare per la luce migliore",
  "composizione_consigliata": ["string", "string", "string"],
  "impostazioni_consigliate": {
    "apertura": "string",
    "velocita": "string",
    "iso": "string",
    "focale": "string"
  },
  "attrezzatura_utile": ["string", "string"],
  "insidie_da_evitare": ["string", "string", "string"]
}

The user's equipment:
- Drone: DJI Avata 1 (FPV), DJI Mini 3, DJI Phantom 4
- Camera: Canon EOS 760D
- Lenses: Canon EF-S 18-200mm f/3.5-5.6 IS, Canon EF 35mm f/2 IS USM, Canon EF 300mm f/4 L IS, Sigma 17-70mm f/2.8-4 DC, Sigma 10-20mm f/4-5.6 DC HSM
- Filters: Hoya 58mm kit (UV, PLC, ND), Hoya 77mm kit (UV, PLC, ND)`

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { image, media_type, mode } = req.body
  if (!image || !media_type) {
    return res.status(400).json({ error: 'Missing image or media_type' })
  }

  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (!ALLOWED_TYPES.includes(media_type)) {
    return res.status(400).json({ error: 'Tipo immagine non supportato' })
  }

  const isScouting = mode === 'scouting'

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      temperature: 0,
      system: isScouting ? SCOUTING_PROMPT : SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type, data: image }
          },
          {
            type: 'text',
            text: isScouting
              ? 'Analizza questa location e rispondi con il JSON richiesto.'
              : 'Analizza questa foto e rispondi con il JSON richiesto.',
          }
        ]
      }]
    })

    const content = response.content?.[0]
    if (!content || !content.text) {
      return res.status(500).json({ error: 'Empty response from model' })
    }

    let result
    try {
      const cleaned = content.text.replace(/^```json\s*|\s*```$/g, '').trim()
      result = JSON.parse(cleaned)
    } catch {
      console.error('JSON parse error. Raw text:', content.text.slice(0, 200))
      return res.status(500).json({ error: 'Model returned invalid JSON' })
    }

    res.status(200).json(result)
  } catch (err) {
    console.error('API error:', err.message)
    res.status(500).json({ error: 'Errore durante l\'analisi. Riprova.' })
  }
}
