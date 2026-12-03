import { useShipments } from '../context/ShipmentsContext'
import { padCount } from '../lib/shipments'

export default function Overview() {
  const { stats, lastUpdated, refresh } = useShipments()
  return (
    <section className="ts-overview" aria-label="Resumen de operación">
      <div className="ts-stat">
        <p className="ts-label">Viajes activos</p>
        <p className="ts-stat-value">{padCount(stats.active)}</p>
        <p className="ts-stat-note">
          <span className="ts-dot ts-dot--green" aria-hidden="true" />
          En operación
        </p>
      </div>
      <div className="ts-stat">
        <p className="ts-label">En movimiento</p>
        <p className="ts-stat-value">{padCount(stats.moving)}</p>
        <p className="ts-stat-note">Carretera</p>
      </div>
      <div className="ts-stat">
        <p className="ts-label">Alertas abiertas</p>
        <p className="ts-stat-value ts-stat-value--coral">{padCount(stats.alerts)}</p>
        <p className="ts-stat-note">Requieren atención</p>
      </div>
      <div className="ts-stat">
        <p className="ts-label">Última actualización</p>
        <p className="ts-stat-value" aria-live="polite">
          {lastUpdated}
        </p>
        <button type="button" className="ts-link-btn" onClick={refresh}>
          <span aria-hidden="true">↻</span> Actualizar
        </button>
      </div>
    </section>
  )
}
