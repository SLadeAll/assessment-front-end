import { useEffect, useId, useRef, useState } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import {
  STAGES,
  cargoLabel,
  initials,
  isActive,
  shipmentCopyText,
  stageClass,
  type Shipment,
  type Stage,
} from '../lib/shipments'

export default function ShipmentCard({ shipment }: { shipment: Shipment }) {
  const { draggingId, setDraggingId, moveShipment, openEditShipment, updateShipment } = useShipments()
  const selectId = useId()
  const selectRef = useRef<HTMLSelectElement>(null)
  // Mientras se escribe en la tarjeta no se puede arrastrar (si no, el texto no se selecciona).
  const [isTyping, setTyping] = useState(false)
  const { id, reference, origin, destination, driver, vehicle, client, eta, stage, alert, incident, cargoType, lastLocation } = shipment

  const classes = [
    'ts-card',
    alert && 'has-alert',
    incident && 'has-incident',
    draggingId === id && 'is-dragging',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article
      className={classes}
      draggable={!isTyping}
      aria-label={`${id}, ${origin} a ${destination}`}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', id)
        e.dataTransfer.effectAllowed = 'move'
        setDraggingId(id)
      }}
      onDragEnd={() => setDraggingId(null)}
    >
      <div className="ts-card-head">
        <span className="ts-card-id">{id}</span>
        {alert ? (
          <span className="ts-tag ts-tag--coral">Atención</span>
        ) : (
          <button
            type="button"
            className="ts-more-btn"
            aria-label={`Cambiar etapa de ${id}`}
            onClick={() => selectRef.current?.focus()}
          >
            ···
          </button>
        )}
      </div>

      <div className="ts-route">
        <span className="ts-route-line" aria-hidden="true" />
        <p className="ts-route-stop">
          <span className="ts-route-dot" aria-hidden="true" />
          {origin}
        </p>
        <p className="ts-route-stop">
          <span className="ts-route-dot ts-route-dot--end" aria-hidden="true" />
          <span className="ts-visually-hidden">hacia </span>
          {destination}
        </p>
      </div>

      <p className="ts-card-ref">
        <span className="ts-label">Carga</span> {reference}
      </p>
      {client && (
        <p className="ts-card-ref ts-card-cargo">
          <span className="ts-label">Cliente</span> {client}
        </p>
      )}
      <p className="ts-card-ref ts-card-cargo">
        <span className="ts-label">{cargoType === 'Contenedores' ? 'Contenedores' : 'Tipo'}</span> {cargoLabel(shipment)}
      </p>

      {incident && (
        <div className={`ts-incident ${stageClass(incident.stage)}`}>
          <p className="ts-incident-stage">{incident.stage}</p>
          <p className="ts-incident-text">{incident.description}</p>
        </div>
      )}

      <div className="ts-card-driver">
        <span className="ts-avatar" aria-hidden="true">
          {initials(driver)}
        </span>
        <span>{driver}</span>
      </div>

      <div className="ts-card-meta">
        <span>{vehicle}</span>
        <span className="ts-eta">
          <span className="ts-label">ETA</span>{' '}
          {incident && incident.previousEta !== eta && (
            <>
              <s aria-label={`ETA anterior ${incident.previousEta}`}>{incident.previousEta}</s>{' '}
            </>
          )}
          <b>{eta}</b>
        </span>
      </div>

      <div className="ts-card-status">
        <label className="ts-label" htmlFor={selectId}>
          Status
        </label>
        <select
          id={selectId}
          ref={selectRef}
          value={stage}
          onChange={(e) => moveShipment(id, e.target.value as Stage)}
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {isActive(shipment) && (
        <LastLocationField
          // Si el valor guardado cambia (servidor o reversión), el borrador se reinicia.
          key={lastLocation ?? ''}
          shipmentId={id}
          value={lastLocation ?? ''}
          onTyping={setTyping}
          onSave={(next) => updateShipment(id, { lastLocation: next || null })}
        />
      )}

      <div className="ts-card-actions">
        <button type="button" className="ts-card-action" onClick={() => openEditShipment(id)} aria-label={`Editar ${id}`}>
          Editar
        </button>
        <CopyButton text={shipmentCopyText(shipment)} label={`Copiar datos de ${id}`} />
      </div>
    </article>
  )
}

interface LastLocationFieldProps {
  shipmentId: string
  value: string
  onTyping: (typing: boolean) => void
  onSave: (value: string) => void
}

/** Caja "Last location": se guarda al salir del campo o con Enter; Escape descarta. */
function LastLocationField({ shipmentId, value, onTyping, onSave }: LastLocationFieldProps) {
  const inputId = useId()
  const [draft, setDraft] = useState(value)
  const skipSave = useRef(false)

  const commit = () => {
    onTyping(false)
    if (skipSave.current) {
      skipSave.current = false
      return
    }
    const next = draft.trim()
    if (next !== value) onSave(next)
  }

  return (
    <div className="ts-card-location">
      <label className="ts-label" htmlFor={inputId}>
        Last location
      </label>
      <input
        id={inputId}
        type="text"
        value={draft}
        maxLength={200}
        placeholder="Ej. Km 85, caseta Palmillas"
        aria-label={`Last location de ${shipmentId}`}
        onFocus={() => onTyping(true)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            skipSave.current = true
            setDraft(value)
            e.currentTarget.blur()
          }
        }}
      />
    </div>
  )
}

function CopyButton({ text, label }: { text: string; label: string }) {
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
