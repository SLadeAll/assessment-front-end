import { useId, useState, type FormEvent } from 'react'
import { useShipments, type PendingIncident } from '../context/ShipmentsContext'
import { stageClass } from '../lib/shipments'
import Modal from './Modal'

export default function IncidentModal() {
  const { pendingIncident } = useShipments()
  if (!pendingIncident) return null
  // Keyed so form state resets for every new incident request.
  return <IncidentForm key={`${pendingIncident.shipment.id}-${pendingIncident.stage}`} pending={pendingIncident} />
}

function IncidentForm({ pending }: { pending: PendingIncident }) {
  const { confirmIncident, cancelIncident } = useShipments()
  const { shipment, stage } = pending
  const uid = useId()
  const [description, setDescription] = useState('')
  const [touched, setTouched] = useState(false)
  const [correctedEta, setCorrectedEta] = useState(shipment.eta)

  const isEmpty = description.trim() === ''
  const showError = touched && isEmpty

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (isEmpty) {
      setTouched(true)
      return
    }
    confirmIncident(description.trim(), correctedEta)
  }

  return (
    <Modal titleId={`${uid}-title`} onClose={cancelIncident}>
      <form className={`ts-modal-form ${stageClass(stage)}`} onSubmit={onSubmit} noValidate>
        <header className="ts-modal-head">
          <p className="ts-eyebrow">
            {shipment.id} · {shipment.origin} → {shipment.destination}
          </p>
          <h2 id={`${uid}-title`} className="ts-modal-title">
            <span className="ts-label">Status</span> <span className="ts-modal-stage">“{stage}”</span>
          </h2>
        </header>

        <div className="ts-field">
          <label htmlFor={`${uid}-desc`}>Descripción del incidente</label>
          <textarea
            id={`${uid}-desc`}
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={showError}
            aria-describedby={showError ? `${uid}-err` : undefined}
            placeholder="¿Qué ocurrió? Ej. Cierre carretero en km 112, se espera reapertura en 2 h."
          />
          {showError && (
            <p id={`${uid}-err`} className="ts-field-error" role="alert">
              Describe el incidente para continuar.
            </p>
          )}
        </div>

        <div className="ts-field-row">
          <div className="ts-field">
            <label htmlFor={`${uid}-eta`}>ETA actual</label>
            <input id={`${uid}-eta`} type="text" value={shipment.eta} readOnly />
          </div>
          <div className="ts-field">
            <label htmlFor={`${uid}-new-eta`}>ETA corregida</label>
            <input
              id={`${uid}-new-eta`}
              type="time"
              value={correctedEta}
              onChange={(e) => setCorrectedEta(e.target.value)}
            />
          </div>
        </div>

        <footer className="ts-modal-actions">
          <button type="button" className="ts-btn ts-btn--ghost" onClick={cancelIncident}>
            Cancelar
          </button>
          <button type="submit" className="ts-btn ts-btn--primary" disabled={isEmpty}>
            Confirmar {stage.toLowerCase()}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
