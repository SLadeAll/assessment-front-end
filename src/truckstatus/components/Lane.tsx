import { useRef, useState } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import { STAGES, padCount, stageClass, type Shipment, type Stage } from '../lib/shipments'
import ShipmentCard from './ShipmentCard'

interface LaneProps {
  stage: Stage
  index: number
  shipments: Shipment[]
}

export default function Lane({ stage, index, shipments }: LaneProps) {
  const { draggingId, moveShipment, setDraggingId } = useShipments()
  const [isOver, setIsOver] = useState(false)
  const depth = useRef(0)
  const headingId = `ts-lane-${index}`

  const classes = ['ts-lane', stageClass(stage), draggingId && 'is-drop-target', isOver && 'is-over']
    .filter(Boolean)
    .join(' ')

  return (
    <section
      className={classes}
      aria-labelledby={headingId}
      onDragEnter={(e) => {
        e.preventDefault()
        depth.current += 1
        setIsOver(true)
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current === 0) setIsOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        depth.current = 0
        setIsOver(false)
        const id = e.dataTransfer.getData('text/plain') || draggingId
        setDraggingId(null)
        if (id) moveShipment(id, stage)
      }}
    >
      <header className="ts-lane-head">
        <span className="ts-lane-index">{padCount(index + 1)}</span>
        <h2 id={headingId} className="ts-lane-title">
          {stage}
        </h2>
        <span className="ts-lane-count" aria-label={`${shipments.length} viajes`}>
          {padCount(shipments.length)}
        </span>
      </header>
      <div className="ts-lane-progress" aria-hidden="true">
        <span style={{ width: `${((index + 1) / STAGES.length) * 100}%` }} />
      </div>
      <div className="ts-lane-body">
        {shipments.length === 0 ? (
          <div className="ts-lane-empty">
            <p>Suelta un viaje aquí</p>
            <p>o déjalo vacío por ahora</p>
          </div>
        ) : (
          shipments.map((s) => <ShipmentCard key={s.id} shipment={s} />)
        )}
      </div>
    </section>
  )
}
