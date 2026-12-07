import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import { STAGES, type Shipment, type Stage } from '../lib/shipments'
import Lane from './Lane'

export default function Board() {
  const { visibleShipments, draggingId } = useShipments()
  const boardRef = useRef<HTMLDivElement>(null)
  const [canScroll, setCanScroll] = useState({ left: false, right: false })

  const updateArrows = useCallback(() => {
    const board = boardRef.current
    if (!board) return
    const max = board.scrollWidth - board.clientWidth
    setCanScroll({ left: board.scrollLeft > 1, right: board.scrollLeft < max - 1 })
  }, [])

  useEffect(() => {
    const board = boardRef.current
    if (!board) return
    updateArrows()
    const observer = new ResizeObserver(updateArrows)
    observer.observe(board)
    return () => observer.disconnect()
  }, [updateArrows])

  /** Avanza una columna de etapa a la izquierda (-1) o a la derecha (1). */
  const scrollByLane = (direction: -1 | 1) => {
    const board = boardRef.current
    const lane = board?.querySelector<HTMLElement>('.ts-lane')
    if (!board || !lane) return
    const gap = parseFloat(getComputedStyle(board).columnGap) || 0
    board.scrollBy({ left: direction * (lane.offsetWidth + gap), behavior: 'smooth' })
  }

  const byStage = useMemo(() => {
    const map = new Map<Stage, Shipment[]>(STAGES.map((s) => [s, []]))
    for (const s of visibleShipments) map.get(s.stage)?.push(s)
    return map
  }, [visibleShipments])

  return (
    <div className="ts-board-frame">
      <button
        type="button"
        className="ts-board-arrow ts-board-arrow--left"
        aria-label="Ver etapas anteriores"
        disabled={!canScroll.left}
        onClick={() => scrollByLane(-1)}
      >
        ‹
      </button>
      <div
        ref={boardRef}
        className={`ts-board${draggingId ? ' is-drag-active' : ''}`}
        aria-label="Tablero de viajes por etapa"
        onScroll={updateArrows}
      >
        {STAGES.map((stage, i) => (
          <Lane key={stage} stage={stage} index={i} shipments={byStage.get(stage) ?? []} />
        ))}
      </div>
      <button
        type="button"
        className="ts-board-arrow ts-board-arrow--right"
        aria-label="Ver etapas siguientes"
        disabled={!canScroll.right}
        onClick={() => scrollByLane(1)}
      >
        ›
      </button>
    </div>
  )
}
