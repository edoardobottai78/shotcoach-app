import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { city, lat, lon } = req.body
  if (!city && !lat) return res.status(400).json({ error: 'city or lat/lon required' })

  const location = city || `coordinate ${lat}, ${lon}`

  const prompt = `Sei un fotografo professionista che conosce perfettamente l'Italia.
Suggerisci i 5 migliori spot fotografici vicino a ${location}.
Includi una varietà: panoramici, storici, naturali, urbani, artistici.
Rispondi SOLO con un JSON array valido, senza testo aggiuntivo, senza backtick.

[
  {
    "nome": "Nome del posto",
    "categoria": "panoramico | natura | storico | arte | attrazione",
    "descrizione": "Descrizione breve del posto (1 frase)",
    "perche_fotografare": "Perché è interessante fotograficamente (1 frase)"
  }
]`

  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = message.content[0].text.trim()
    const json = JSON.parse(text.replace(/```json|```/g, '').trim())

    return res.status(200).json({ suggestions: json })
  } catch (e) {
    return res.status(500).json({ error: 'AI non disponibile' })
  }
}
