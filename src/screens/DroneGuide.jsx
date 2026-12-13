import { useState } from 'react'

// ── Category metadata ──────────────────────────────────────────
const CATEGORY_LABELS = {
  base:       'Base',
  paesaggio:  'Paesaggio',
  soggetto:   'Soggetto',
  cinematico: 'Cinematico',
  fpv:        'FPV',
}

const CATEGORY_COLORS = {
  base:       { bg: 'rgba(46,160,67,0.14)',   text: '#3fb950' },
  paesaggio:  { bg: 'rgba(56,139,253,0.14)',  text: '#58a6ff' },
  soggetto:   { bg: 'rgba(255,163,72,0.14)',  text: '#d4a72c' },
  cinematico: { bg: 'rgba(130,80,255,0.14)',  text: '#a371f7' },
  fpv:        { bg: 'rgba(248,81,73,0.14)',   text: '#f47067' },
}

// ── Movements data ─────────────────────────────────────────────
// Sticks Mode 2:
//   left.y  = throttle  (+1 = salita,    -1 = discesa)
//   left.x  = yaw       (+1 = dx/CW,     -1 = sx/CCW)
//   right.y = pitch     (+1 = avanti,    -1 = indietro)
//   right.x = roll      (+1 = dx,        -1 = sx)

const MOVEMENTS = [
  // ── BASE ─────────────────────────────────────────────────
  {
    id: 'push-in',
    name: 'Push-in',
    category: 'base',
    summary: 'Vola dritto verso il soggetto con pitch costante',
    sticks: { left: { x: 0, y: 0 }, right: { x: 0, y: 1 } },
    steps: [
      'Posizionati dietro o di fronte al soggetto a media altezza',
      'Spingi il pitch (stick destro su) in modo costante e uniforme',
      'Mantieni l\'altezza stabile con micro-correzioni sul gas',
      'Rilascia gli stick dolcemente prima di arrivare al soggetto',
    ],
    whenToUse: 'Per avvicinarsi a un soggetto o a una location con intenzione. Efficace come apertura di scena o introduzione di un luogo.',
    tips: 'Velocità costante. Evita accelerazioni o decelerazioni brusche che rovinano la fluidità.',
  },
  {
    id: 'pull-out',
    name: 'Pull-out',
    category: 'base',
    summary: 'Allontanati arretrando per contestualizzare il soggetto',
    sticks: { left: { x: 0, y: 0 }, right: { x: 0, y: -1 } },
    steps: [
      'Parti vicino al soggetto con camera puntata su di esso',
      'Spingi il pitch indietro (stick destro giù) in modo fluido',
      'Mantieni il soggetto centrato nell\'inquadratura',
      'Continua finché il paesaggio circostante è completamente visibile',
    ],
    whenToUse: 'Finale di scena. Perfetto per contestualizzare il soggetto nel paesaggio e chiudere la sequenza.',
    tips: 'Funziona bene combinato con una leggera salita per un effetto più cinematico.',
  },
  {
    id: 'salita',
    name: 'Salita verticale',
    category: 'base',
    summary: 'Sali in quota con il drone fermo in posizione',
    sticks: { left: { x: 0, y: 1 }, right: { x: 0, y: 0 } },
    steps: [
      'Posiziona il drone sopra il soggetto o punto di interesse',
      'Spingi il gas (stick sinistro su) lentamente e in modo costante',
      'Mantieni il drone fermo orizzontalmente — zero pitch e roll',
      'Fermati alla quota desiderata rilasciando gradualmente',
    ],
    whenToUse: 'Rivela progressivamente una location o paesaggio. Ottimo come shot di ambientazione all\'inizio della sequenza.',
    tips: 'Abbassa il gimbal mentre sali per mantenere il soggetto in campo mentre la scena si allarga.',
  },
  {
    id: 'discesa',
    name: 'Discesa verticale',
    category: 'base',
    summary: 'Scendi mantenendo la posizione orizzontale fissa',
    sticks: { left: { x: 0, y: -1 }, right: { x: 0, y: 0 } },
    steps: [
      'Parti da alta quota con il drone fermo',
      'Abbassa il gas (stick sinistro giù) lentamente',
      'Tieni fermo il drone orizzontalmente — zero altri assi',
      'Fermati vicino al soggetto o alla location',
    ],
    whenToUse: 'Per chiudere su un soggetto dall\'alto. Funziona benissimo con camera in nadir (90° verso il basso).',
    tips: 'Attenzione agli ostacoli non visibili durante la discesa. Verifica il percorso prima.',
  },
  {
    id: 'tracking-laterale',
    name: 'Tracking laterale',
    category: 'base',
    summary: 'Vola lateralmente seguendo un soggetto in movimento',
    sticks: { left: { x: 0, y: 0 }, right: { x: 1, y: 0 } },
    steps: [
      'Affianca il soggetto alla stessa quota e velocità',
      'Spingi il roll (stick destro a destra) in modo costante',
      'Punta la camera verso il soggetto con il gimbal in yaw',
      'Mantieni distanza laterale costante per tutta la ripresa',
    ],
    whenToUse: 'Seguire soggetti in movimento — persone, auto, animali. Ottimo per mostrare il paesaggio sullo sfondo.',
    tips: 'Sperimenta angoli da 45° o 90° rispetto alla direzione di movimento per più dinamismo.',
  },

  // ── PAESAGGIO ────────────────────────────────────────────
  {
    id: 'reveal',
    name: 'Reveal',
    category: 'paesaggio',
    summary: 'Rivela un paesaggio nascosto salendo e avanzando insieme',
    sticks: { left: { x: 0, y: 0.8 }, right: { x: 0, y: 0.8 } },
    steps: [
      'Parti basso, davanti a un elemento che copre il soggetto (collina, roccia, albero)',
      'Avanza (pitch su) e sali (gas su) simultaneamente in modo coordinato',
      'Il soggetto principale appare gradualmente da dietro l\'ostacolo',
      'Rallenta dolcemente una volta che il soggetto è completamente visibile',
    ],
    whenToUse: 'Per rivelare laghi, città, montagne con effetto sorpresa. Uno degli shot più efficaci e versatili per i droni.',
    tips: 'La velocità di salita e avanzamento devono essere proporzionate. Pianificale prima: il reveal deve essere fluido.',
  },
  {
    id: 'top-down',
    name: 'Top-down Descent',
    category: 'paesaggio',
    summary: 'Discesa verticale con camera in nadir (90° verso il basso)',
    sticks: { left: { x: 0, y: -1 }, right: { x: 0, y: 0 } },
    steps: [
      'Ruota il gimbal a 90° verso il basso (posizione nadir)',
      'Posizionati direttamente sopra il soggetto in quota',
      'Scendi lentamente (gas giù) mantenendo il drone fermo',
      'Il soggetto si ingrandisce progressivamente nell\'inquadratura',
    ],
    whenToUse: 'Pattern geometrici, strade, boschi, spiagge, architettura. Visione astratta e insolita del paesaggio.',
    tips: 'Usa la modalità lenta. Funziona meglio con texture visivamente interessanti viste dall\'alto.',
  },
  {
    id: 'panoramica-yaw',
    name: 'Panoramica Yaw',
    category: 'paesaggio',
    summary: 'Ruota il drone su sé stesso per catturare una panoramica',
    sticks: { left: { x: 1, y: 0 }, right: { x: 0, y: 0 } },
    steps: [
      'Posiziona il drone in alto su un punto panoramico',
      'Ruota lo yaw (stick sinistro a destra) lentamente e costantemente',
      'Mantieni il drone fermo in posizione — solo la rotazione',
      'Completa la rotazione di 180° o 360° a velocità costante',
    ],
    whenToUse: 'Paesaggi ampi, tramonti, oceani, montagne, città. Ottimo shot di ambientazione con grande presenza.',
    tips: 'Velocità lentissima per massima qualità. Evita il vento laterale durante la rotazione.',
  },
  {
    id: 'fly-and-pan',
    name: 'Fly & Pan',
    category: 'paesaggio',
    summary: 'Avanza mentre yawwi verso un soggetto laterale',
    sticks: { left: { x: 1, y: 0 }, right: { x: 0, y: 0.8 } },
    steps: [
      'Parti con il soggetto ai bordi dell\'inquadratura, non al centro',
      'Avanza con il pitch (stick destro su) a velocità costante',
      'Yawwa lentamente verso il soggetto (stick sinistro destra)',
      'Termina con il soggetto al centro quando hai finito di avanzare',
    ],
    whenToUse: 'Per collegare due punti di interesse nella stessa ripresa. Utile per sequenze di viaggio e transizioni.',
    tips: 'Calibra la velocità di yaw in proporzione a quella di avanzamento prima di registrare.',
  },

  // ── SOGGETTO ─────────────────────────────────────────────
  {
    id: 'orbita',
    name: 'Orbita',
    category: 'soggetto',
    summary: 'Ruota intorno al soggetto mantenendolo sempre al centro',
    sticks: { left: { x: 1, y: 0 }, right: { x: -1, y: 0 } },
    steps: [
      'Posizionati a distanza costante dal soggetto alla quota desiderata',
      'Yawwa a destra (stick sinistro destra) + roll a sinistra (stick destro sinistra) insieme',
      'Bilancia i due movimenti per mantenere il soggetto sempre centrato',
      'Mantieni velocità costante per tutta l\'orbita',
    ],
    whenToUse: 'Soggetti isolati — persone, monumenti, alberi, edifici. Uno degli shot più iconici del drone.',
    tips: 'Usa la funzione Point of Interest (POI) se disponibile. Se manuale, esercitati prima senza registrare.',
  },
  {
    id: 'dronie',
    name: 'Dronie',
    category: 'soggetto',
    summary: 'Pull-out con salita: il selfie cinematico del drone',
    sticks: { left: { x: 0, y: 0.8 }, right: { x: 0, y: -1 } },
    steps: [
      'Posizionati vicino al soggetto (1-2 m) con camera puntata su di esso',
      'Arretra il pitch (stick destro giù) + sali con il gas (stick sinistro su) insieme',
      'Bilancia i due movimenti per mantenere il soggetto sempre in campo',
      'Allontanati finché il paesaggio circostante è visibile',
    ],
    whenToUse: 'Selfie con paesaggio sullo sfondo. Perfetto per aprire una sequenza di viaggio con il soggetto protagonista.',
    tips: 'La proporzione gas/pitch determina l\'angolo di ascesa. Sperimenta finché il soggetto rimane centrato.',
  },
  {
    id: 'follow',
    name: 'Follow',
    category: 'soggetto',
    summary: 'Segui un soggetto in movimento da dietro a quota fissa',
    sticks: { left: { x: 0, y: 0 }, right: { x: 0, y: 1 } },
    steps: [
      'Posizionati dietro al soggetto alla stessa quota e velocità',
      'Mantieni il pitch (stick destro su) calibrato sulla sua velocità',
      'Correggi roll e yaw per mantenerti sempre alle sue spalle',
      'Mantieni distanza e altezza costanti per tutta la ripresa',
    ],
    whenToUse: 'Seguire persone che camminano, corrono, o veicoli in movimento. Classico per sequenze adventure e sport.',
    tips: 'Anticipa le curve del soggetto. Se lo perdi di vista, fermati e riposizionati prima di continuare.',
  },
  {
    id: 'jib-over',
    name: 'Jib Over',
    category: 'soggetto',
    summary: 'Vola sopra il soggetto abbassando lo sguardo mentre passi',
    sticks: { left: { x: 0, y: 0.6 }, right: { x: 0, y: 0.8 } },
    steps: [
      'Parti basso davanti al soggetto con camera orizzontale',
      'Avanza (pitch su) e sali (gas su) passando sopra il soggetto',
      'Abbassa gradualmente il gimbal mentre passi sopra di esso',
      'Termina con la camera rivolta indietro verso il soggetto lasciato alle spalle',
    ],
    whenToUse: 'Passare sopra una persona, un\'auto, un monumento. Effetto cinematico molto efficace e naturale.',
    tips: 'Pianifica l\'altezza di passaggio con almeno 5 metri di margine di sicurezza dal soggetto.',
  },

  // ── CINEMATICO ───────────────────────────────────────────
  {
    id: 'vortex',
    name: 'Vortex / Helix',
    category: 'cinematico',
    summary: 'Orbita intorno al soggetto salendo in quota contemporaneamente',
    sticks: { left: { x: 1, y: 0.8 }, right: { x: -1, y: 0 } },
    steps: [
      'Parti basso intorno al soggetto, già in orbita lenta',
      'Aggiungi gas (stick sinistro su) mentre orbiti — salita e rotazione insieme',
      'Mantieni il soggetto centrato con piccoli aggiustamenti del roll',
      'Termina in quota per una panoramica del paesaggio circostante',
    ],
    whenToUse: 'Finale epico di sequenza. Rivela progressivamente il contesto attorno al soggetto salendo.',
    tips: 'Inizia lento. La combinazione di 3 assi richiede pratica. Esercitati molto prima di registrare.',
  },
  {
    id: 'jib-down',
    name: 'Jib Down',
    category: 'cinematico',
    summary: 'Vola in avanti scendendo di quota: effetto di inseguimento',
    sticks: { left: { x: 0, y: -0.8 }, right: { x: 0, y: 0.8 } },
    steps: [
      'Parti in quota in posizione avanzata rispetto al soggetto',
      'Avanza (pitch su) + scendi (gas giù) coordinati e fluidi',
      'Abbassa il gimbal gradualmente per mantenere il soggetto in campo',
      'Termina basso e vicino al soggetto',
    ],
    whenToUse: 'Per chiudere su un soggetto con energia e dinamismo. Utile con soggetti in movimento o sport action.',
    tips: 'Attenzione agli ostacoli al suolo. Non scendere sotto 2 metri in zone non conosciute.',
  },
  {
    id: 'boomerang',
    name: 'Boomerang',
    category: 'cinematico',
    summary: 'Arco curvo che parte, si allontana e torna vicino al soggetto',
    sticks: { left: { x: 0.5, y: 0.3 }, right: { x: 0, y: 0.8 } },
    steps: [
      'Posizionati di lato al soggetto — non davanti',
      'Avanza + yawwa verso il soggetto mentre passi davanti',
      'Continua a yawware + arretra + sali per completare l\'arco',
      'Termina dall\'altro lato del soggetto con visuale frontale',
    ],
    whenToUse: 'Paesaggi con soggetto centrale. Shot elaborato e molto cinematico per sequenze di viaggio.',
    tips: 'Richiede pianificazione. Traccia mentalmente il percorso prima del decollo per eseguirlo con sicurezza.',
  },
  {
    id: 'fly-through',
    name: 'Fly-through',
    category: 'cinematico',
    summary: 'Passa attraverso un varco con traiettoria precisa',
    sticks: { left: { x: 0, y: 0 }, right: { x: 0, y: 1 } },
    steps: [
      'Identifica il varco (arco, porta, rami, rocce) e allineati centralmente',
      'Avanza (pitch su) a velocità costante mantenendo la quota fissa',
      'Correzioni minime sugli altri assi per mantenere la traiettoria dritta',
      'Nessuna correzione brusca: il fly-through richiede linearità assoluta',
    ],
    whenToUse: 'Archi, porte, finestre, foreste, grotte. Uno degli shot più impressionanti ma tecnicamente difficili.',
    tips: 'Prima vola il percorso senza registrare per verificare quota e posizione corrette.',
  },

  // ── FPV ──────────────────────────────────────────────────
  {
    id: 'fpv-dive',
    name: 'FPV Dive',
    category: 'fpv',
    summary: 'Tuffo verticale verso il basso ad alta velocità',
    sticks: { left: { x: 0, y: -0.7 }, right: { x: 0, y: 1 } },
    steps: [
      'Parti in quota con DJI Avata in modalità Sport o Normal',
      'Spingi il pitch avanti (stick destro su) mentre abbassi il gas',
      'Il drone scende velocemente puntando verso il basso',
      'Recupera con gas pieno + pitch neutro prima di toccare terra',
    ],
    whenToUse: 'Effetti drammatici, action shot, apertura adrenalinica di sequenza. Solo in spazi completamente aperti.',
    tips: 'Mantieni sempre una quota di sicurezza per il recupero. Con Avata usa Normal se sei alle prime armi.',
  },
  {
    id: 'low-pass',
    name: 'Low Pass',
    category: 'fpv',
    summary: 'Volo radente veloce sopra una superficie o specchio d\'acqua',
    sticks: { left: { x: 0, y: 0.3 }, right: { x: 0, y: 1 } },
    steps: [
      'Scendi alla quota desiderata (50-100 cm dalla superficie)',
      'Avanza (pitch su) a velocità elevata mantenendo la quota',
      'Micro-correzioni costanti sul gas per evitare di toccare il suolo',
      'Risali gradualmente dopo aver superato il punto di interesse',
    ],
    whenToUse: 'Passare sopra prati, specchi d\'acqua, neve, spiagge. Effetto visivo d\'impatto enorme.',
    tips: 'Non volare a quote rasenti su terreni sconosciuti. Verifica sempre il percorso prima del low pass.',
  },
  {
    id: 'fpv-proximity',
    name: 'FPV Proximity',
    category: 'fpv',
    summary: 'Vola in prossimità di ostacoli sfiorando le superfici',
    sticks: { left: { x: 0, y: 0 }, right: { x: 0, y: 1 } },
    steps: [
      'Pianifica il percorso identificando ogni ostacolo da sfiorare',
      'Vola a velocità moderata e costante — né troppo lento né troppo veloce',
      'Mantieni distanza costante dalle superfici (muri, alberi, rocce)',
      'Usa il visore FPV per valutare meglio le distanze in tempo reale',
    ],
    whenToUse: 'Percorsi attraverso ambienti complessi — foreste, canyon, architettura urbana. Richiede esperienza.',
    tips: 'L\'Avata 1 ha propeller guards: approfittane nelle prime sessioni di proximity flying.',
  },
]

// ── Stick SVG Diagram ──────────────────────────────────────────
function StickDiagram({ left, right }) {
  const W = 180, H = 90
  const r = 30, dotR = 6
  const lx = 44, rx = 136, cy = 38

  function renderStick(cx, pos) {
    const ex = cx + pos.x * r * 0.65
    const ey = cy - pos.y * r * 0.65
    const moving = pos.x !== 0 || pos.y !== 0
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border)" strokeWidth={1.5} />
        <line x1={cx - r + 5} y1={cy} x2={cx + r - 5} y2={cy}
          stroke="var(--border)" strokeWidth={0.5} strokeDasharray="3 3" />
        <line x1={cx} y1={cy - r + 5} x2={cx} y2={cy + r - 5}
          stroke="var(--border)" strokeWidth={0.5} strokeDasharray="3 3" />
        {moving && (
          <line x1={cx} y1={cy} x2={ex} y2={ey}
            stroke="var(--primary)" strokeWidth={2.5} strokeLinecap="round" />
        )}
        <circle cx={ex} cy={ey} r={dotR}
          fill={moving ? 'var(--primary)' : 'var(--border)'} />
      </g>
    )
  }

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}
      style={{ display: 'block', margin: '0 auto' }}>
      {renderStick(lx, left)}
      {renderStick(rx, right)}
      <text x={lx} y={H - 4} textAnchor="middle" fontSize={8}
        fill="var(--muted)" fontFamily="var(--font-ui)" letterSpacing={0.5}>
        GAS · YAW
      </text>
      <text x={rx} y={H - 4} textAnchor="middle" fontSize={8}
        fill="var(--muted)" fontFamily="var(--font-ui)" letterSpacing={0.5}>
        PITCH · ROLL
      </text>
    </svg>
  )
}

// ── Movement Card ──────────────────────────────────────────────
function MovementCard({ movement: m, isExpanded, onToggle }) {
  const c = CATEGORY_COLORS[m.category]
  return (
    <div style={{
      background: 'var(--surface)',
      border: `1.5px solid ${isExpanded ? 'var(--primary)' : 'var(--border)'}`,
      borderRadius: 14,
      overflow: 'hidden',
      transition: 'border-color 0.15s',
    }}>
      <button onClick={onToggle} style={{
        width: '100%', background: 'none', border: 'none',
        padding: '16px 18px', textAlign: 'left', cursor: 'pointer',
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10,
      }}>
        <div style={{ flex: 1 }}>
          <span style={{
            display: 'inline-block', fontSize: 9, fontWeight: 700,
            letterSpacing: 1, textTransform: 'uppercase', padding: '2px 8px',
            borderRadius: 20, background: c.bg, color: c.text,
            fontFamily: 'var(--font-ui)', marginBottom: 7,
          }}>
            {CATEGORY_LABELS[m.category]}
          </span>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, color: 'var(--text)', marginBottom: 3 }}>
            {m.name}
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 13, lineHeight: 1.45 }}>
            {m.summary}
          </div>
        </div>
        <span style={{ color: 'var(--muted)', fontSize: 11, marginTop: 2, flexShrink: 0 }}>
          {isExpanded ? '▲' : '▼'}
        </span>
      </button>

      {isExpanded && (
        <div style={{ padding: '0 18px 20px', borderTop: '1px solid var(--border)' }}>
          {/* Diagram */}
          <div style={{ padding: '18px 0 14px', borderBottom: '1px solid var(--border)', marginBottom: 16 }}>
            <div style={{
              fontSize: 10, fontWeight: 700, letterSpacing: 1.5,
              textTransform: 'uppercase', color: 'var(--muted)',
              fontFamily: 'var(--font-ui)', textAlign: 'center', marginBottom: 12,
            }}>
              Stick Mode 2
            </div>
            <StickDiagram left={m.sticks.left} right={m.sticks.right} />
          </div>

          {/* Steps */}
          <div style={{ marginBottom: 16 }}>
            <div style={sectionLabelStyle}>Come eseguirlo</div>
            {m.steps.map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8, alignItems: 'flex-start' }}>
                <span style={{
                  flexShrink: 0, width: 20, height: 20, borderRadius: '50%',
                  background: 'var(--primary)', color: '#fff',
                  fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-ui)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {i + 1}
                </span>
                <span style={{ color: 'var(--text)', fontSize: 13, lineHeight: 1.5 }}>
                  {step}
                </span>
              </div>
            ))}
          </div>

          {/* When to use */}
          <div style={{ marginBottom: 14 }}>
            <div style={sectionLabelStyle}>Quando usarlo</div>
            <p style={{ color: 'var(--text)', fontSize: 13, lineHeight: 1.5, margin: 0 }}>
              {m.whenToUse}
            </p>
          </div>

          {/* Tip */}
          <div style={{
            background: 'rgba(46,90,78,0.09)', borderRadius: 10, padding: '12px 14px',
          }}>
            <div style={{
              fontSize: 10, fontWeight: 700, letterSpacing: 1.5,
              textTransform: 'uppercase', color: 'var(--primary)',
              fontFamily: 'var(--font-ui)', marginBottom: 5,
            }}>
              💡 Tip
            </div>
            <p style={{ color: 'var(--text)', fontSize: 13, lineHeight: 1.5, margin: 0 }}>
              {m.tips}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main screen ────────────────────────────────────────────────
const FILTERS = ['all', 'base', 'paesaggio', 'soggetto', 'cinematico', 'fpv']

export default function DroneGuide({ nav }) {
  const [category, setCategory] = useState('all')
  const [expanded, setExpanded] = useState(null)

  const filtered = category === 'all'
    ? MOVEMENTS
    : MOVEMENTS.filter(m => m.category === category)

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '40px 24px 80px' }}>
      <button onClick={() => nav.go('home')} style={backBtnStyle}>← Indietro</button>

      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, margin: '16px 0 4px', fontWeight: 400 }}>
        Tecniche Ripresa Drone
      </h2>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 24, lineHeight: 1.5 }}>
        {MOVEMENTS.length} movimenti cinematografici con diagramma joystick Mode 2
      </p>

      {/* Category filter chips */}
      <div style={{
        display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6,
        marginBottom: 20, scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch',
      }}>
        {FILTERS.map(cat => {
          const active = cat === category
          const catColor = cat !== 'all' ? CATEGORY_COLORS[cat] : null
          const count = cat === 'all' ? MOVEMENTS.length : MOVEMENTS.filter(m => m.category === cat).length
          return (
            <button
              key={cat}
              onClick={() => { setCategory(cat); setExpanded(null) }}
              style={{
                flexShrink: 0, padding: '6px 14px', borderRadius: 20,
                fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-ui)',
                cursor: 'pointer', transition: 'all 0.15s',
                background: active ? (catColor ? catColor.bg : 'var(--primary)') : 'var(--surface)',
                color: active ? (catColor ? catColor.text : '#fff') : 'var(--muted)',
                border: `1.5px solid ${active ? (catColor ? catColor.text : 'var(--primary)') : 'var(--border)'}`,
              }}
            >
              {cat === 'all' ? 'Tutti' : CATEGORY_LABELS[cat]} ({count})
            </button>
          )
        })}
      </div>

      {/* Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filtered.map(m => (
          <MovementCard
            key={m.id}
            movement={m}
            isExpanded={expanded === m.id}
            onToggle={() => setExpanded(prev => prev === m.id ? null : m.id)}
          />
        ))}
      </div>
    </div>
  )
}

const backBtnStyle = {
  background: 'none', border: 'none', color: 'var(--muted)',
  cursor: 'pointer', fontSize: 14, padding: '4px 0',
}
const sectionLabelStyle = {
  fontSize: 10, fontWeight: 700, letterSpacing: 1.5,
  textTransform: 'uppercase', color: 'var(--muted)',
  fontFamily: 'var(--font-ui)', marginBottom: 10,
}
