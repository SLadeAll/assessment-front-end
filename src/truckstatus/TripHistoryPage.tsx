import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import Topbar from './components/Topbar'
import CopyButton from './components/CopyButton'
import { shipmentsApi } from './lib/api'
import {
  cargoLabel,
  formatDateTime,
  matchesQuery,
  shipmentCopyText,
  stageClass,
  type Shipment,
  type ShipmentEvent,
} from './lib/shipments'
import './truckstatus.css'

const messageOf = (reason: unknown) => (reason instanceof Error ? reason.message : 'Ocurrió un error inesperado')

type EventsState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; events: ShipmentEvent[] }

/** Viajes finalizados desde el tablero, del último finalizado al primero, con su historial de etapas. */
export default function TripHistoryPage() {
  const [trips, setTrips] = useState<Shipment[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [events, setEvents] = useState<Record<string, EventsState>>({})

  const load = useCallback(
    () =>
      shipmentsApi.list('finalizados').then((list) => {
        setTrips(list)
        setEvents({})
        setError(null)
      }),
    [],
  )

  useEffect(() => {
    let active = true
    load().catch((reason) => {
      if (active) setError(`No se pudieron cargar los viajes: ${messageOf(reason)}`)
    })
    return () => {
      active = false
    }
  }, [load])

  const refresh = () => {
    setOpenId(null)
    load().catch((reason) => setError(`No se pudieron cargar los viajes: ${messageOf(reason)}`))
  }

  const toggle = (id: string) => {
    const next = openId === id ? null : id
    setOpenId(next)
    if (!next || events[next]?.status === 'ready' || events[next]?.status === 'loading') return
    setEvents((prev) => ({ ...prev, [next]: { status: 'loading' } }))
    shipmentsApi.events(next).then(
      (list) => setEvents((prev) => ({ ...prev, [next]: { status: 'ready', events: list } })),
      (reason) => setEvents((prev) => ({ ...prev, [next]: { status: 'error', message: messageOf(reason) } })),
    )
  }

  const visible = useMemo(() => (trips ?? []).filter((t) => matchesQuery(t, query)), [trips, query])

  return (
    <div className="ts-app" lang="es">
      <div className="ts-shell">
        <Topbar />
        <main>
          <section className="ts-heading">
            <div>
              <p className="ts-eyebrow">— Control de flota</p>
              <h1 className="ts-title">Historial de viajes</h1>
              <p className="ts-subtitle">Viajes finalizados desde el tablero, con toda su información.</p>
            </div>
            <button type="button" className="ts-btn ts-btn--ghost" onClick={refresh}>
              <span aria-hidden="true">↻</span> Actualizar
            </button>
          </section>

          <section className="ts-tools" aria-label="Buscar en el historial">
            <label className="ts-search">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span className="ts-visually-hidden">Buscar viaje, cliente, ruta o conductor</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar viaje, cliente, ruta o conductor"
              />
            </label>
            <p className="ts-visible-count" aria-live="polite">
              {visible.length} {visible.length === 1 ? 'viaje' : 'viajes'}
            </p>
          </section>

          {error && (
            <p className="ts-history-message ts-history-message--error" role="alert">
              {error}
            </p>
          )}

          {trips === null && !error && <p className="ts-history-message">Cargando historial…</p>}

          {trips !== null && visible.length === 0 && (
            <p className="ts-history-message">
              {trips.length === 0
                ? 'Todavía no hay viajes finalizados. Usa “Finalizar” en una tarjeta del tablero para pasarla aquí.'
                : 'Ningún viaje coincide con la búsqueda.'}
            </p>
          )}

          {visible.length > 0 && (
            <div className="ts-history-wrap">
              <table className="ts-history">
                <thead>
                  <tr>
                    <th scope="col">Viaje</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Referencia</th>
                    <th scope="col">Ruta</th>
                    <th scope="col">Conductor</th>
                    <th scope="col">Eco</th>
                    <th scope="col">Carga</th>
                    <th scope="col">Etapa final</th>
                    <th scope="col">Finalizado</th>
                    <th scope="col">
                      <span className="ts-visually-hidden">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((trip) => {
                    const isOpen = openId === trip.id
                    const detailId = `ts-history-${trip.id}`
                    return (
                      <Fragment key={trip.id}>
                        <tr className={isOpen ? 'is-open' : undefined}>
                          <th scope="row" className="ts-history-id">
                            {trip.id}
                          </th>
                          <td>{trip.client ?? '—'}</td>
                          <td>{trip.reference}</td>
                          <td>
                            {trip.origin} <span aria-hidden="true">→</span>
                            <span className="ts-visually-hidden"> a </span> {trip.destination}
                          </td>
                          <td>{trip.driver}</td>
                          <td>{trip.vehicle}</td>
                          <td>{cargoLabel(trip)}</td>
                          <td>
                            <span className={`ts-history-stage ${stageClass(trip.stage)}`}>{trip.stage}</span>
                          </td>
                          <td className="ts-history-date">{formatDateTime(trip.finishedAt ?? trip.updatedAt)}</td>
                          <td className="ts-history-actions">
                            <button
                              type="button"
                              className="ts-card-action"
                              aria-expanded={isOpen}
                              aria-controls={detailId}
                              onClick={() => toggle(trip.id)}
                            >
                              {isOpen ? 'Ocultar' : 'Historial'}
                            </button>
                            <CopyButton text={shipmentCopyText(trip)} label={`Copiar datos de ${trip.id}`} />
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="ts-history-detail" id={detailId}>
                            <td colSpan={10}>
                              <TripTimeline trip={trip} state={events[trip.id]} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

function TripTimeline({ trip, state }: { trip: Shipment; state: EventsState | undefined }) {
  if (!state || state.status === 'loading') return <p className="ts-history-message">Cargando movimientos…</p>
  if (state.status === 'error') {
    return <p className="ts-history-message ts-history-message--error">No se pudo cargar el historial: {state.message}</p>
  }

  return (
    <div className="ts-timeline">
      <p className="ts-label">
        Creado el {formatDateTime(trip.createdAt)}
        {trip.finishedAt && ` · Finalizado el ${formatDateTime(trip.finishedAt)}`}
        {trip.lastLocation && ` · Última ubicación: ${trip.lastLocation}`}
      </p>
      {trip.incident && (
        <p className="ts-timeline-note">
          Incidente abierto al finalizar ({trip.incident.stage}): {trip.incident.description}
        </p>
      )}
      {state.events.length === 0 ? (
        <p className="ts-history-message">Sin cambios de etapa registrados.</p>
      ) : (
        <ol>
          {state.events.map((event) => (
            <li key={event.id} className={stageClass(event.toStage)}>
              <span className="ts-timeline-date">{formatDateTime(event.createdAt)}</span>
              <span>
                {event.fromStage} <span aria-hidden="true">→</span>
                <span className="ts-visually-hidden"> a </span> <b>{event.toStage}</b>
                {event.previousEta !== event.newEta && (
                  <span className="ts-timeline-eta">
                    {' '}
                    · ETA {event.previousEta} → {event.newEta}
                  </span>
                )}
              </span>
              {event.description && <span className="ts-timeline-note">{event.description}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
