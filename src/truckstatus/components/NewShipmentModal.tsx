import { useId, useState, type FormEvent } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import { INCIDENT_STAGES, STAGES, type NewShipmentInput, type Stage } from '../lib/shipments'

import Modal from './Modal'

// Incident stages need a description, so they are not offered as an initial stage.
const INITIAL_STAGES = STAGES.filter((s) => !INCIDENT_STAGES.includes(s))

const EMPTY: NewShipmentInput = {
  reference: '',
  origin: '',
  destination: '',
  driver: '',
  vehicle: '',
  eta: '',
  stage: 'Sin salida',
  alert: false,
}

type TextField = 'reference' | 'origin' | 'destination' | 'driver' | 'vehicle' | 'eta'
const REQUIRED: TextField[] = ['reference', 'origin', 'destination', 'driver', 'vehicle', 'eta']

export default function NewShipmentModal() {
  const { isNewShipmentOpen } = useShipments()
  return isNewShipmentOpen ? <NewShipmentForm /> : null
}

function NewShipmentForm() {
  const { addShipment, closeNewShipment } = useShipments()
  const uid = useId()
  const [form, setForm] = useState<NewShipmentInput>(EMPTY)
  const [touched, setTouched] = useState<Partial<Record<TextField, boolean>>>({})

  const missing = REQUIRED.filter((k) => form[k].trim() === '')
  const set = <K extends keyof NewShipmentInput>(key: K, value: NewShipmentInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (missing.length > 0) {
      setTouched(Object.fromEntries(REQUIRED.map((k) => [k, true])))
      return
    }
    addShipment({
      ...form,
      reference: form.reference.trim(),
      origin: form.origin.trim(),
      destination: form.destination.trim(),
      driver: form.driver.trim(),
      vehicle: form.vehicle.trim(),
    })
  }

  const field = (key: TextField, label: string, props: { type?: string; placeholder?: string } = {}) => {
    const id = `${uid}-${key}`
    const invalid = Boolean(touched[key]) && form[key].trim() === ''
    return (
      <div className="ts-field">
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          type={props.type ?? 'text'}
          placeholder={props.placeholder}
          value={form[key]}
          required
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-err` : undefined}
          onChange={(e) => set(key, e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, [key]: true }))}
        />
        {invalid && (
          <p id={`${id}-err`} className="ts-field-error">
            Campo obligatorio.
          </p>
        )}
      </div>
    )
  }

  return (
    <Modal titleId={`${uid}-title`} onClose={closeNewShipment}>
      <form className="ts-modal-form" onSubmit={onSubmit} noValidate>
        <header className="ts-modal-head">
          <p className="ts-eyebrow">Nuevo viaje</p>
          <h2 id={`${uid}-title`} className="ts-modal-title">
            Registrar nuevo viaje
          </h2>
        </header>

        <fieldset className="ts-fieldset">
          <legend className="ts-label">Datos de la carga</legend>
          {field('reference', 'Referencia de carga', { placeholder: 'REF-90400' })}
          <div className="ts-field-row">
            {field('origin', 'Origen', { placeholder: 'Monterrey, NL' })}
            {field('destination', 'Destino', { placeholder: 'Laredo, TX' })}
          </div>
        </fieldset>

        <fieldset className="ts-fieldset">
          <legend className="ts-label">Asignación y seguimiento</legend>
          <div className="ts-field-row">
            {field('driver', 'Conductor', { placeholder: 'Nombre y apellido' })}
            {field('vehicle', 'Vehículo', { placeholder: 'T-18 · 53 ft' })}
          </div>
          <div className="ts-field-row">
            {field('eta', 'ETA', { type: 'time' })}
            <div className="ts-field">
              <label htmlFor={`${uid}-stage`}>Etapa inicial</label>
              <select id={`${uid}-stage`} value={form.stage} onChange={(e) => set('stage', e.target.value as Stage)}>
                {INITIAL_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        <label className="ts-check">
          <input type="checkbox" checked={Boolean(form.alert)} onChange={(e) => set('alert', e.target.checked)} />
          <span className="ts-check-box" aria-hidden="true" />
          <span>Marcar para seguimiento prioritario</span>
        </label>

        <footer className="ts-modal-actions">
          <button type="button" className="ts-btn ts-btn--ghost" onClick={closeNewShipment}>
            Cancelar
          </button>
          <button type="submit" className="ts-btn ts-btn--primary">
            <span aria-hidden="true">+</span> Agregar viaje
          </button>
        </footer>
      </form>
    </Modal>
  )
}
