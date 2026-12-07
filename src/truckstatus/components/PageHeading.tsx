import { useEffect, useState } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import { formatLongDate } from '../lib/dates'

/** Fecha de hoy en la zona de operación; se renueva sola al cambiar el día. */
function useToday() {
  const [label, setLabel] = useState(() => formatLongDate(new Date()))
  useEffect(() => {
    const timer = setInterval(() => setLabel(formatLongDate(new Date())), 60_000)
    return () => clearInterval(timer)
  }, [])
  return label
}

export default function PageHeading() {
  const { openNewShipment } = useShipments()
  const today = useToday()
  return (
    <section className="ts-heading">
      <div>
        <p className="ts-eyebrow">— Control de flota · {today}</p>
        <h1 className="ts-title">Seguimiento de viajes</h1>
        <p className="ts-subtitle">Visibilidad de carga, de origen a resguardo.</p>
      </div>
      <button type="button" className="ts-btn ts-btn--primary" onClick={openNewShipment}>
        <span aria-hidden="true">+</span> Nuevo viaje
      </button>
    </section>
  )
}
