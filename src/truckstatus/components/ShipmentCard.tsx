import { useId, useRef } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import { STAGES, initials, stageClass, type Shipment, type Stage } from '../lib/shipments'

export default function ShipmentCard({ shipment }: { shipment: Shipment }) {
  const { draggingId, setDraggingId, moveShipment } = useShipments()
  const selectId = useId()
  const selectRef = useRef<HTMLSelectElement>(null)
  const { id, reference, origin, destination, driver, vehicle, eta, stage, alert, incident } = shipment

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
      draggable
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
    </article>
  )
}
