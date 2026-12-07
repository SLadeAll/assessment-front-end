import { useId, useRef, useState } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import CopyButton from './CopyButton'
import { formatShortKey } from '../lib/dates'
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
  const { draggingId, setDraggingId, moveShipment, openEditShipment, updateShipment, requestFinish, collapsedIds, toggleCollapsed } =
    useShipments()
  const selectId = useId()
  // Mientras se escribe en la tarjeta no se puede arrastrar (si no, el texto no se selecciona).
  const [isTyping, setTyping] = useState(false)
  const { id, reference, origin, destination, driver, vehicle, client, eta, arrivalDate, stage, alert, incident, cargoType, lastLocation } =
    shipment
  const collapsed = collapsedIds.has(id)

  const classes = [
    'ts-card',
    alert && 'has-alert',
    incident && 'has-incident',
    draggingId === id && 'is-dragging',
    collapsed && 'is-collapsed',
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
        <button
          type="button"
          className="ts-collapse-btn"
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Expandir ${id}` : `Contraer ${id}`}
          onClick={() => toggleCollapsed(id)}
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
        {/* Contraída sólo muestra referencia, vehículo y ETA. */}
        <span className="ts-card-id">{collapsed ? reference : id}</span>
        {alert && <span className="ts-tag ts-tag--coral">Atención</span>}
      </div>

      {collapsed ? (
        <div className="ts-card-meta ts-card-meta--compact">
          <span>{vehicle}</span>
          <Eta eta={eta} arrivalDate={arrivalDate} previousEta={incident?.previousEta} />
        </div>
      ) : (
        <>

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
        <Eta eta={eta} arrivalDate={arrivalDate} previousEta={incident?.previousEta} />
      </div>

      <div className="ts-card-status">
        <label className="ts-label" htmlFor={selectId}>
          Status
        </label>
        <select
          id={selectId}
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
        <button
          type="button"
          className="ts-card-action ts-card-action--finish"
          onClick={() => requestFinish(id)}
          aria-label={`Finalizar ${id}`}
        >
          Finalizar
        </button>
      </div>
        </>
      )}
    </article>
  )
}

/** "ETA 04 dic 14:30"; con incidente, la hora anterior tachada. */
function Eta({ eta, arrivalDate, previousEta }: { eta: string; arrivalDate: string | null; previousEta?: string }) {
  return (
    <span className="ts-eta">
      <span className="ts-label">ETA</span> {arrivalDate && <span className="ts-eta-date">{formatShortKey(arrivalDate)} </span>}
      {previousEta && previousEta !== eta && (
        <>
          <s aria-label={`ETA anterior ${previousEta}`}>{previousEta}</s>{' '}
        </>
      )}
      <b>{eta}</b>
    </span>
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
