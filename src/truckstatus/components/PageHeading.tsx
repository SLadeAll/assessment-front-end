import { useShipments } from '../context/ShipmentsContext'

export default function PageHeading() {
  const { openNewShipment } = useShipments()
  return (
    <section className="ts-heading">
      <div>
        <p className="ts-eyebrow">— Control de flota · Martes, 20 oct 2026</p>
        <h1 className="ts-title">Seguimiento de viajes</h1>
        <p className="ts-subtitle">Visibilidad de carga, de origen a resguardo.</p>
      </div>
      <button type="button" className="ts-btn ts-btn--primary" onClick={openNewShipment}>
        <span aria-hidden="true">+</span> Nuevo viaje
      </button>
    </section>
  )
}
