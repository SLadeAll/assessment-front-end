import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { CARGO_TYPES, INCIDENT_STAGES, STAGES, type CargoType, type Stage } from '../lib/shipments'
import EtaPicker from './EtaPicker'
import Modal from './Modal'

// Incident stages need a description, so they are not offered as an initial stage.
const INITIAL_STAGES = STAGES.filter((s) => !INCIDENT_STAGES.includes(s))

export interface ShipmentFormValues {
  reference: string
  origin: string
  destination: string
  driver: string
  vehicle: string
  client: string
  eta: string
  arrivalDate: string
  stage: Stage
  alert: boolean
  cargoType: CargoType
  containers: string
}

type TextField = 'reference' | 'origin' | 'destination' | 'driver' | 'vehicle' | 'client' | 'eta' | 'arrivalDate' | 'containers'
const REQUIRED: TextField[] = ['reference', 'client', 'origin', 'destination', 'driver', 'vehicle', 'arrivalDate', 'eta']

interface ShipmentFormProps {
  initial: ShipmentFormValues
  eyebrow: string
  title: string
  submitLabel: ReactNode
  /** La etapa sólo se elige al crear; después cambia desde el tablero. */
  showStage: boolean
  onSubmit: (values: ShipmentFormValues) => void
  onClose: () => void
}

/** Formulario de viaje compartido por "Nuevo viaje" y "Editar viaje". */
export default function ShipmentForm({ initial, eyebrow, title, submitLabel, showStage, onSubmit, onClose }: ShipmentFormProps) {
  const uid = useId()
  const [focusContainers, setFocusContainers] = useState(false)
  const [form, setForm] = useState<ShipmentFormValues>(initial)
  const [touched, setTouched] = useState<Partial<Record<TextField, boolean>>>({})

  const required: TextField[] = form.cargoType === 'Contenedores' ? [...REQUIRED, 'containers'] : REQUIRED
  const missing = required.filter((k) => form[k].trim() === '')
  const set = <K extends keyof ShipmentFormValues>(key: K, value: ShipmentFormValues[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (missing.length > 0) {
      setTouched(Object.fromEntries(required.map((k) => [k, true])))
      return
    }
    onSubmit({
      ...form,
      reference: form.reference.trim(),
      origin: form.origin.trim(),
      destination: form.destination.trim(),
      driver: form.driver.trim(),
      vehicle: form.vehicle.trim(),
      client: form.client.trim(),
      containers: form.cargoType === 'Contenedores' ? form.containers.trim() : '',
    })
  }

  const field = (
    key: TextField,
    label: string,
    props: { type?: string; placeholder?: string; autoFocus?: boolean } = {},
  ) => {
    const id = `${uid}-${key}`
    const invalid = Boolean(touched[key]) && form[key].trim() === ''
    return (
      <div className="ts-field">
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          autoFocus={props.autoFocus}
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
    <Modal titleId={`${uid}-title`} onClose={onClose}>
      <form className="ts-modal-form" onSubmit={submit} noValidate>
        <header className="ts-modal-head">
          <p className="ts-eyebrow">{eyebrow}</p>
          <h2 id={`${uid}-title`} className="ts-modal-title">
            {title}
          </h2>
        </header>

        <fieldset className="ts-fieldset">
          <legend className="ts-label">Datos de la carga</legend>
          <div className="ts-field-row">
            {field('reference', 'Referencia de carga', { placeholder: 'REF-90400' })}
            {field('client', 'Cliente', { placeholder: 'Nombre del cliente' })}
          </div>
          <div className="ts-field-row">
            {field('origin', 'Origen', { placeholder: 'Monterrey, NL' })}
            {field('destination', 'Destino', { placeholder: 'Laredo, TX' })}
          </div>
          <div className="ts-field-row">
            <div className="ts-field">
              <label htmlFor={`${uid}-cargo`}>Tipo de Carga</label>
              <select
                id={`${uid}-cargo`}
                value={form.cargoType}
                onChange={(e) => {
                  const cargoType = e.target.value as CargoType
                  set('cargoType', cargoType)
                  // Al elegir contenedores, el cursor pasa directo a la caja de texto.
                  setFocusContainers(cargoType === 'Contenedores')
                }}
              >
                {CARGO_TYPES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {form.cargoType === 'Contenedores' &&
              field('containers', 'Contenedores', { placeholder: 'MSCU 482913-6, TGHU 771204-3', autoFocus: focusContainers })}
          </div>
        </fieldset>

        <fieldset className="ts-fieldset">
          <legend className="ts-label">Asignación y seguimiento</legend>
          <div className="ts-field-row">
            {field('driver', 'Conductor', { placeholder: 'Nombre y apellido' })}
            {field('vehicle', 'Vehículo', { placeholder: 'T-18 · 53 ft' })}
          </div>
          <div className="ts-field-row">
            {field('arrivalDate', 'Fecha de llegada', { type: 'date' })}
            <div className="ts-field">
              <label htmlFor={`${uid}-eta`}>ETA</label>
              <EtaPicker
                id={`${uid}-eta`}
                value={form.eta}
                onChange={(eta) => set('eta', eta)}
                onBlur={() => setTouched((t) => ({ ...t, eta: true }))}
                invalid={Boolean(touched.eta) && form.eta === ''}
                describedBy={touched.eta && form.eta === '' ? `${uid}-eta-err` : undefined}
              />
              {touched.eta && form.eta === '' && (
                <p id={`${uid}-eta-err`} className="ts-field-error">
                  Campo obligatorio.
                </p>
              )}
            </div>
          </div>
          {showStage && (
            <div className="ts-field-row">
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
          )}
        </fieldset>

        <label className="ts-check">
          <input type="checkbox" checked={form.alert} onChange={(e) => set('alert', e.target.checked)} />
          <span className="ts-check-box" aria-hidden="true" />
          <span>Marcar para seguimiento prioritario</span>
        </label>

        <footer className="ts-modal-actions">
          <button type="button" className="ts-btn ts-btn--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="ts-btn ts-btn--primary">
            {submitLabel}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
