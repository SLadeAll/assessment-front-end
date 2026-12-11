import { Fragment, useEffect, useState } from 'react'
import Topbar from './components/Topbar'
import CopyButton from './components/CopyButton'
import { shipmentsApi } from './lib/api'
import { PERIODS, formatKey, periodRange, shiftAnchor, todayKey, type Period } from './lib/dates'
import {
  cargoLabel,
  formatDateTime,
  shipmentCopyText,
  stageClass,
  type HistoryPage,
  type Shipment,
  type ShipmentEvent,
} from './lib/shipments'
import './truckstatus.css'

const messageOf = (reason: unknown) => (reason instanceof Error ? reason.message : 'Ocurrió un error inesperado')

/** Espera tras la última tecla antes de buscar en el servidor. */
const SEARCH_DELAY_MS = 300

const EXPORT_LABEL: Record<Period, string> = { Mes: 'Exportar mes', Semana: 'Exportar semana', Día: 'Exportar día' }

/** Descarga el blob con ese nombre de archivo. */
function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type EventsState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; events: ShipmentEvent[] }

/** Resultado de una petición, ligado a los filtros con que se pidió. */
type Result = { key: string; page: HistoryPage } | { key: string; error: string }

/**
 * Viajes finalizados desde el tablero, del último finalizado al primero, con su historial de etapas.
 * El servidor filtra por periodo y búsqueda y devuelve una página de 10 con el total.
 */
export default function TripHistoryPage() {
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState<Period>('Mes')
  const [anchor, setAnchor] = useState(todayKey)
  const [page, setPage] = useState(1)
  const [reloads, setReloads] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [lastPage, setLastPage] = useState<HistoryPage | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [events, setEvents] = useState<Record<string, EventsState>>({})
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const range = periodRange(period, anchor)
  const { from, to } = range
  const requestKey = JSON.stringify([from, to, search, page, reloads])

  // La búsqueda se manda al servidor cuando se deja de escribir.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch((prev) => {
        const next = query.trim()
        if (next !== prev) {
          setPage(1)
          setOpenId(null)
        }
        return next
      })
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let active = true
    shipmentsApi.history({ from, to, q: search, page }).then(
      (data) => {
        if (!active) return
        // Si la página quedó fuera de rango (p. ej. tras actualizar), se va a la última.
        if (data.totalPages > 0 && page > data.totalPages) {
          setPage(data.totalPages)
          return
        }
        setResult({ key: requestKey, page: data })
        setLastPage(data)
      },
      (reason) => {
        if (active) setResult({ key: requestKey, error: `No se pudieron cargar los viajes: ${messageOf(reason)}` })
      },
    )
    return () => {
      active = false
    }
  }, [requestKey, from, to, search, page])

  const loading = result?.key !== requestKey
  const error = !loading && result && 'error' in result ? result.error : null
  // Mientras llega la página nueva se sigue mostrando la anterior.
  const data = !loading && result && 'page' in result ? result.page : lastPage
  const trips = data?.items ?? []

  const resetTo = (nextPage: number) => {
    setOpenId(null)
    setPage(nextPage)
  }
  const changePeriod = (next: Period) => {
    setPeriod(next)
    resetTo(1)
  }
  const changeAnchor = (next: string) => {
    setAnchor(next)
    resetTo(1)
  }

  /** CSV con todos los viajes del periodo (y la búsqueda), no sólo la página visible. */
  const exportPeriod = () => {
    setExporting(true)
    setExportError(null)
    shipmentsApi
      .exportHistory({ from, to, q: search })
      .then((blob) => download(blob, from === to ? `viajes_${from}.csv` : `viajes_${from}_a_${to}.csv`))
      .catch((reason) => setExportError(`No se pudo exportar: ${messageOf(reason)}`))
      .finally(() => setExporting(false))
  }

  const refresh = () => {
    setOpenId(null)
    setEvents({})
    setReloads((n) => n + 1)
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

  const firstShown = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0
  const lastShown = data ? firstShown + data.items.length - (data.items.length ? 1 : 0) : 0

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
            <p className="ts-visible-count ts-history-total" aria-live="polite">
              Total: <b>{data ? data.total : '—'}</b> {data?.total === 1 ? 'viaje' : 'viajes'} · {range.label}
            </p>
          </section>

          <section className="ts-tools ts-period-tools" aria-label="Filtrar por fecha de finalización">
            <div className="ts-segmented" role="group" aria-label="Periodo">
              {PERIODS.map((p) => (
                <button key={p} type="button" className="ts-segment" aria-pressed={period === p} onClick={() => changePeriod(p)}>
                  {p}
                </button>
              ))}
            </div>
            <div className="ts-period">
              <button
                type="button"
                className="ts-card-action ts-period-step"
                aria-label="Periodo anterior"
                onClick={() => changeAnchor(shiftAnchor(period, anchor, -1))}
              >
                ‹
              </button>
              <label className="ts-period-date">
                <span className="ts-visually-hidden">Fecha del periodo</span>
                <input type="date" value={anchor} required onChange={(e) => e.target.value && changeAnchor(e.target.value)} />
              </label>
              <button
                type="button"
                className="ts-card-action ts-period-step"
                aria-label="Periodo siguiente"
                onClick={() => changeAnchor(shiftAnchor(period, anchor, 1))}
              >
                ›
              </button>
              <button type="button" className="ts-card-action ts-period-today" onClick={() => changeAnchor(todayKey())}>
                Hoy
              </button>
              <p className="ts-period-label">{range.label}</p>
            </div>
            <button
              type="button"
              className="ts-btn ts-btn--ghost ts-export"
              onClick={exportPeriod}
              disabled={exporting || !data || data.total === 0}
              title={`Descargar en CSV (Excel) los viajes de ${range.label}`}
            >
              <span aria-hidden="true">⤓</span> {exporting ? 'Exportando…' : EXPORT_LABEL[period]}
            </button>
          </section>

          {exportError && (
            <p className="ts-history-message ts-history-message--error" role="alert">
              {exportError}
            </p>
          )}

          {error && (
            <p className="ts-history-message ts-history-message--error" role="alert">
              {error}
            </p>
          )}

          {!data && loading && <p className="ts-history-message">Cargando historial…</p>}

          {data && !loading && trips.length === 0 && !error && (
            <p className="ts-history-message">
              Ningún viaje finalizado en “{range.label}”{search ? ' que coincida con la búsqueda' : ''}. Usa “Finalizar” en
              una tarjeta del tablero para pasarla aquí.
            </p>
          )}

          {trips.length > 0 && (
            <div className={`ts-history-wrap${loading ? ' is-loading' : ''}`} aria-busy={loading}>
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
                    <th scope="col">Llegada (ETA)</th>
                    <th scope="col">Etapa final</th>
                    <th scope="col">Finalizado</th>
                    <th scope="col">
                      <span className="ts-visually-hidden">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map((trip) => {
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
                          <td className="ts-history-date">
                            {trip.arrivalDate ? `${formatKey(trip.arrivalDate)} · ${trip.eta}` : trip.eta}
                          </td>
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
                            <td colSpan={11}>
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

          {data && data.totalPages > 1 && (
            <nav className="ts-pagination" aria-label="Páginas del historial">
              <button
                type="button"
                className="ts-card-action"
                disabled={page <= 1 || loading}
                onClick={() => resetTo(page - 1)}
              >
                ‹ Anterior
              </button>
              <p>
                Página <b>{data.page}</b> de <b>{data.totalPages}</b>
                <span className="ts-pagination-range">
                  {' '}
                  · {firstShown}–{lastShown} de {data.total}
                </span>
              </p>
              <button
                type="button"
                className="ts-card-action"
                disabled={page >= data.totalPages || loading}
                onClick={() => resetTo(page + 1)}
              >
                Siguiente ›
              </button>
            </nav>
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
