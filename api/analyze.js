import Anthropic from '@anthropic-ai/sdk'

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
}`

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { image, media_type } = req.body
  if (!image || !media_type) {
    return res.status(400).json({ error: 'Missing image or media_type' })
  }

  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (!ALLOWED_TYPES.includes(media_type)) {
    return res.status(400).json({ error: 'Tipo immagine non supportato' })
  }

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type, data: image }
          },
          {
            type: 'text',
            text: 'Analizza questa foto e rispondi con il JSON richiesto.'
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
