import { useEffect, useState } from 'react'

/** Copia el texto al portapapeles y muestra "Copiado ✓" un momento. */
export default function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <button
      type="button"
      className="ts-card-action"
      aria-label={label}
      onClick={() => copyToClipboard(text).then(() => setCopied(true))}
    >
      <span aria-live="polite">{copied ? 'Copiado ✓' : 'Copy'}</span>
    </button>
  )
}

/** Clipboard API; en contextos sin HTTPS cae al método con textarea. */
async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    document.execCommand('copy')
    area.remove()
  }
}
