import { useEffect, useRef } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import { FILTERS } from '../lib/shipments'

export default function BoardTools() {
  const { filter, setFilter, query, setQuery, visibleShipments, collapsedIds, setAllCollapsed } = useShipments()
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const count = visibleShipments.length
  const allCollapsed = count > 0 && visibleShipments.every((s) => collapsedIds.has(s.id))
  return (
    <section className="ts-tools" aria-label="Filtros del tablero">
      <div className="ts-segmented" role="group" aria-label="Filtrar viajes">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="ts-segment" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === 'Con alerta' && <span className="ts-dot ts-dot--coral" aria-hidden="true" />}
            {f}
          </button>
        ))}
      </div>
      <label className="ts-search">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="ts-visually-hidden">Buscar viaje, ruta o conductor</span>
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar viaje, ruta o conductor"
        />
        <kbd aria-hidden="true">⌘K</kbd>
      </label>
      <button type="button" className="ts-btn ts-btn--ghost ts-btn--sm" onClick={() => setAllCollapsed(!allCollapsed)} disabled={count === 0}>
        {allCollapsed ? 'Expandir todas' : 'Contraer todas'}
      </button>
      <p className="ts-visible-count" aria-live="polite">
        {count} {count === 1 ? 'viaje visible' : 'viajes visibles'}
      </p>
    </section>
  )
}
