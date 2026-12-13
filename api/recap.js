import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM_PROMPT = `Sei un coach fotografico. Analizza queste sessioni di scatto e restituisci SOLO un oggetto JSON valido, senza testo aggiuntivo, senza backtick, senza markdown.

{
  "periodo": "string — descrizione del periodo analizzato (es. 'Ultime 5 sessioni')",
  "punto_di_forza_dominante": "string — elemento tecnico più consistente",
  "area_critica": "string — problema ricorrente più importante",
  "trend": "in miglioramento | stabile | da lavorare",
  "consiglio_focus": "string — un solo esercizio pratico su cui concentrarsi nelle prossime sessioni",
  "progressione_voti": "string — commento sul trend numerico dei voti"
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

  const { sessions } = req.body
  if (!sessions || !Array.isArray(sessions) || sessions.length === 0) {
    return res.status(400).json({ error: 'Missing sessions' })
  }

  const sessionSummary = sessions.map(s => ({
    soggetto: s.subject || s.result?.soggetto || 'Scatto',
    voto_globale: s.voto_globale,
    voti: s.result?.voti,
    aree_di_miglioramento: s.result?.aree_di_miglioramento,
  }))

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      temperature: 0,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `Sessioni da analizzare (dalla più vecchia alla più recente):\n${JSON.stringify(sessionSummary, null, 2)}`,
      }]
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
      console.error('Recap JSON parse error:', content.text.slice(0, 200))
      return res.status(500).json({ error: 'Risposta non valida dal modello' })
    }

    res.status(200).json(result)
  } catch (err) {
    console.error('Recap API error:', err.message)
    res.status(500).json({ error: 'Errore durante il recap. Riprova.' })
  }
}
