import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const DRONE_LABELS = {
  avata1: 'DJI Avata 1 (FPV, no obstacle avoidance, 18 min batteria, grandangolo fisso ~120° FOV)',
  mini3: 'DJI Mini 3 (C0 <250g, 38 min batteria, obstacle avoidance, versatile)',
  phantom4: 'DJI Phantom 4 (Legacy A3, 28 min batteria, obstacle avoidance, cinematografico stabile)',
}

function buildSystemPrompt(drone) {
  return `Sei il motore di pianificazione tecnica di ShotCoach AI per riprese con drone.
L'utente descrive uno shot che vuole eseguire e specifica il drone che userà.
Genera una scheda tecnica completa e azionabile sul campo.

Drone dell'utente selezionato: ${DRONE_LABELS[drone]}
Equipment disponibile: DJI Avata 1 (FPV), DJI Mini 3, DJI Phantom 4.

Regole:
- Joystick: specifica sempre stick sinistro (altitudine/yaw) e destro (pitch/roll/traslazione) con percentuale e direzione
- Quota: in metri, con range min-max
- Se lo shot richiede capacità che il drone selezionato non ha (es. obstacle avoidance su Avata 1), dillo esplicitamente
- Difficoltà: 1=qualsiasi principiante, 5=tecnica avanzata
- Esercizio pratico: max 80 parole, risultato misurabile, completabile in una sessione
- Output: SOLO JSON valido, nessun testo fuori dal JSON, nessun markdown fence

Output JSON:
{
  "titolo": "string",
  "drone_consigliato": "avata1 | mini3 | phantom4",
  "tipo_shot": "orbita | dolly | reveal | top_down | follow | fpv | hyperlapse | hover | altro",
  "quota": { "min": number, "max": number, "unita": "metri" },
  "movimento": "string — descrizione del movimento completo",
  "joystick": {
    "stick_sinistro": "string — direzione e percentuale",
    "stick_destro": "string — direzione e percentuale",
    "note": "string o null"
  },
  "modalita_volo": "Normal | Cine | Sport | Manual | Tripod",
  "filtro_nd": "Nessuno | ND8 | ND16 | ND32 | ND64",
  "luce": {
    "ora_ideale": "string",
    "direzione": "string",
    "condizioni": "string"
  },
  "impostazioni_camera": {
    "iso": "string",
    "shutter": "string",
    "note": "string o null"
  },
  "difficolta": {
    "voto": number,
    "motivazione": "string"
  },
  "avvertenze": ["string"],
  "esercizio_pratico": "string"
}

Se l'utente carica anche una foto di riferimento, analizzala per estrarre informazioni aggiuntive su angolo, luce e composizione — integrale nella scheda ma non cambiarla strutturalmente.

The user's equipment:
- Drone: DJI Avata 1 (FPV), DJI Mini 3, DJI Phantom 4
- Camera: Canon EOS 760D
- Lenses: Canon EF-S 18-200mm f/3.5-5.6 IS, Canon EF 35mm f/2 IS USM, Canon EF 300mm f/4 L IS, Sigma 17-70mm f/2.8-4 DC, Sigma 10-20mm f/4-5.6 DC HSM
- Filters: Hoya 58mm kit (UV, PLC, ND), Hoya 77mm kit (UV, PLC, ND)`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { description, drone, image, media_type } = req.body

  if (!description || !drone) {
    return res.status(400).json({ error: 'Missing description or drone' })
  }

  const VALID_DRONES = ['avata1', 'mini3', 'phantom4']
  if (!VALID_DRONES.includes(drone)) {
    return res.status(400).json({ error: 'Drone non valido' })
  }

  if (image) {
    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!media_type || !ALLOWED_TYPES.includes(media_type)) {
      return res.status(400).json({ error: 'Tipo immagine non supportato' })
    }
  }

  try {
    const userContent = image
      ? [
          { type: 'image', source: { type: 'base64', media_type, data: image } },
          { type: 'text', text: `Drone: ${DRONE_LABELS[drone]}\n\nShot da eseguire: ${description}` },
        ]
      : `Drone: ${DRONE_LABELS[drone]}\n\nShot da eseguire: ${description}`

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      temperature: 0,
      system: buildSystemPrompt(drone),
      messages: [{ role: 'user', content: userContent }],
    })

    const content = response.content?.[0]
    if (!content?.text) {
      return res.status(500).json({ error: 'Risposta vuota dal modello' })
    }

    let result
    try {
      const cleaned = content.text.replace(/^```json\s*|\s*```$/g, '').trim()
      result = JSON.parse(cleaned)
    } catch {
      console.error('Drone JSON parse error:', content.text.slice(0, 200))
      return res.status(500).json({ error: 'Risposta non valida dal modello' })
    }

    res.status(200).json(result)
  } catch (err) {
    console.error('Drone API error:', err.message)
    res.status(500).json({ error: 'Errore durante la generazione. Riprova.' })
  }
}
