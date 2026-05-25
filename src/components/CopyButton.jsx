import { useState } from 'react'

export default function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      // Clipboard API unavailable or permission denied — silently ignore
    })
  }

  return (
    <button
      onClick={handleCopy}
      style={{
        background: copied ? 'rgba(46,90,78,0.12)' : 'var(--bg)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '5px 10px',
        fontSize: 12,
        cursor: 'pointer',
        color: copied ? 'var(--primary)' : 'var(--text)',
        fontFamily: 'var(--font-ui)',
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
    >
      {copied ? '✓ Copiato' : 'Copia per Claude'}
    </button>
  )
}
