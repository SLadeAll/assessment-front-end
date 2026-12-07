const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = ['00', '30']

interface EtaPickerProps {
  /** Id del selector de hora: el <label htmlFor> del campo apunta aquí. */
  id: string
  /** "HH:MM" o "" mientras no se elige. */
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  invalid?: boolean
  describedBy?: string
}

/** ETA en bloques de media hora: hora 00–23 y minutos 00 o 30. */
export default function EtaPicker({ id, value, onChange, onBlur, invalid, describedBy }: EtaPickerProps) {
  const [hour = '', minute = ''] = value ? value.split(':') : []
  // Una ETA guardada antes de este selector (p. ej. 09:40) se muestra tal cual hasta que se cambie.
  const minutes = minute && !MINUTES.includes(minute) ? [...MINUTES, minute].sort() : MINUTES

  return (
    <div className="ts-eta-picker">
      <select
        id={id}
        aria-label="Hora"
        value={hour}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value ? `${e.target.value}:${minute || '00'}` : '')}
        onBlur={onBlur}
      >
        {!hour && <option value="">HH</option>}
        {HOURS.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span aria-hidden="true">:</span>
      <select
        aria-label="Minutos"
        value={minute}
        disabled={!hour}
        aria-invalid={invalid}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}
        onBlur={onBlur}
      >
        {!minute && <option value="">MM</option>}
        {minutes.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </div>
  )
}
