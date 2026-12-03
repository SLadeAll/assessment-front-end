import { useMemo } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import { STAGES, type Shipment, type Stage } from '../lib/shipments'
import Lane from './Lane'

export default function Board() {
  const { visibleShipments, draggingId } = useShipments()

  const byStage = useMemo(() => {
    const map = new Map<Stage, Shipment[]>(STAGES.map((s) => [s, []]))
    for (const s of visibleShipments) map.get(s.stage)?.push(s)
    return map
  }, [visibleShipments])

  return (
    <div className={`ts-board${draggingId ? ' is-drag-active' : ''}`} aria-label="Tablero de viajes por etapa">
      {STAGES.map((stage, i) => (
        <Lane key={stage} stage={stage} index={i} shipments={byStage.get(stage) ?? []} />
      ))}
    </div>
  )
}
