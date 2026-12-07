/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { shipmentsApi } from '../lib/api'
import {
  applyMove,
  formatClock,
  isIncidentStage,
  isMoving,
  matchesFilter,
  matchesQuery,
  type Filter,
  type MoveShipmentInput,
  type NewShipmentInput,
  type Shipment,
  type ShipmentUpdateInput,
  type Stage,
} from '../lib/shipments'

export interface PendingIncident {
  shipment: Shipment
  stage: Stage
}

interface ShipmentsContextValue {
  shipments: Shipment[]
  visibleShipments: Shipment[]
  filter: Filter
  query: string
  lastUpdated: string
  draggingId: string | null
  pendingIncident: PendingIncident | null
  isNewShipmentOpen: boolean
  /** Viaje abierto en el formulario de edición. */
  editingShipment: Shipment | null
  /** Viaje que espera confirmación para finalizarse. */
  finishingShipment: Shipment | null
  error: string | null
  /** Ids de las tarjetas contraídas. */
  collapsedIds: ReadonlySet<string>
  toggleCollapsed: (id: string) => void
  /** Contrae (true) o expande (false) todas las tarjetas visibles. */
  setAllCollapsed: (collapsed: boolean) => void
  stats: { active: number; moving: number; alerts: number }
  setFilter: (filter: Filter) => void
  setQuery: (query: string) => void
  refresh: () => void
  setDraggingId: (id: string | null) => void
  moveShipment: (id: string, stage: Stage) => void
  confirmIncident: (description: string, correctedEta: string) => void
  cancelIncident: () => void
  openNewShipment: () => void
  closeNewShipment: () => void
  addShipment: (input: NewShipmentInput) => void
  openEditShipment: (id: string) => void
  closeEditShipment: () => void
  /** Guarda cambios de campos (no de etapa) con actualización optimista. */
  updateShipment: (id: string, patch: ShipmentUpdateInput) => void
  requestFinish: (id: string) => void
  cancelFinish: () => void
  /** Saca el viaje del tablero y lo pasa al historial; si el servidor falla, vuelve a su lugar. */
  confirmFinish: () => void
  dismissError: () => void
}

const ShipmentsContext = createContext<ShipmentsContextValue | null>(null)

/** Prefijo de los viajes creados localmente que el servidor aún no confirma. */
const TEMP_ID_PREFIX = 'Nuevo-'

const COLLAPSED_KEY = 'truckstatus:collapsed'

const readCollapsed = (): Set<string> => {
  try {
    const saved = JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]')
    return new Set(Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [])
  } catch {
    return new Set()
  }
}

const messageOf = (reason: unknown) => (reason instanceof Error ? reason.message : 'Ocurrió un error inesperado')

export function ShipmentsProvider({ children }: { children: ReactNode }) {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [filter, setFilter] = useState<Filter>('Todos')
  const [query, setQuery] = useState('')
  const [lastUpdated, setLastUpdated] = useState('--:--')
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [pendingIncident, setPendingIncident] = useState<PendingIncident | null>(null)
  const [isNewShipmentOpen, setNewShipmentOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [finishingId, setFinishingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const tempCounter = useRef(0)
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(readCollapsed)

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsedIds]))
    } catch {
      // Sin localStorage (modo privado): el estado sólo dura la sesión.
    }
  }, [collapsedIds])

  const toggleCollapsed = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  /** Trae viajes y estadísticas del servidor. */
  const load = useCallback(
    () =>
      Promise.all([shipmentsApi.list(), shipmentsApi.stats()]).then(([list, stats]) => {
        setShipments(list)
        setLastUpdated(formatClock(stats.lastUpdated))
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

  const replace = useCallback(
    (id: string, next: Shipment) => setShipments((prev) => prev.map((s) => (s.id === id ? next : s))),
    [],
  )

  /** Aplica el cambio al instante y lo confirma con el servidor; si falla, lo revierte. */
  const commitMove = useCallback(
    (target: Shipment, input: MoveShipmentInput) => {
      const result = applyMove(target, input)
      if (result === null) return
      if ('error' in result) {
        setError(result.error)
        return
      }

      replace(target.id, result)
      shipmentsApi.move(target.id, input).then(
        (saved) => replace(target.id, saved),
        (reason) => {
          replace(target.id, target)
          setError(messageOf(reason))
        },
      )
    },
    [replace],
  )

  const moveShipment = useCallback(
    (id: string, stage: Stage) => {
      const shipment = shipments.find((s) => s.id === id)
      if (!shipment || shipment.stage === stage) return
      if (shipment.id.startsWith(TEMP_ID_PREFIX)) {
        setError('Espera a que el viaje termine de guardarse para moverlo')
        return
      }
      if (isIncidentStage(stage)) {
        setPendingIncident({ shipment, stage })
        return
      }
      commitMove(shipment, { stage })
    },
    [shipments, commitMove],
  )

  const confirmIncident = useCallback(
    (description: string, correctedEta: string) => {
      if (!pendingIncident) return
      const { shipment: snapshot, stage } = pendingIncident
      const target = shipments.find((s) => s.id === snapshot.id) ?? snapshot
      setPendingIncident(null)
      commitMove(target, { stage, description, correctedEta })
    },
    [pendingIncident, shipments, commitMove],
  )

  const addShipment = useCallback((input: NewShipmentInput) => {
    tempCounter.current += 1
    const tempId = `${TEMP_ID_PREFIX}${tempCounter.current}`
    const now = new Date().toISOString()
    const optimistic: Shipment = {
      ...input,
      id: tempId,
      alert: input.alert ?? false,
      incident: null,
      client: input.client,
      containers: input.cargoType === 'Contenedores' ? (input.containers ?? null) : null,
      lastLocation: input.lastLocation ?? null,
      finishedAt: null,
      createdAt: now,
      updatedAt: now,
    }

    setShipments((prev) => [optimistic, ...prev])
    setNewShipmentOpen(false)
    shipmentsApi.create(input).then(
      (saved) => setShipments((prev) => prev.map((s) => (s.id === tempId ? saved : s))),
      (reason) => {
        setShipments((prev) => prev.filter((s) => s.id !== tempId))
        setError(messageOf(reason))
      },
    )
  }, [])

  const openEditShipment = useCallback((id: string) => {
    if (id.startsWith(TEMP_ID_PREFIX)) {
      setError('Espera a que el viaje termine de guardarse para editarlo')
      return
    }
    setEditingId(id)
  }, [])

  const updateShipment = useCallback(
    (id: string, patch: ShipmentUpdateInput) => {
      const target = shipments.find((s) => s.id === id)
      if (!target) return
      if (id.startsWith(TEMP_ID_PREFIX)) {
        setError('Espera a que el viaje termine de guardarse para editarlo')
        return
      }
      const optimistic: Shipment = { ...target, ...patch, alert: patch.alert ?? target.alert }
      if (optimistic.cargoType === 'Carga suelta') optimistic.containers = null

      replace(id, optimistic)
      shipmentsApi.update(id, patch).then(
        (saved) => replace(id, saved),
        (reason) => {
          replace(id, target)
          setError(messageOf(reason))
        },
      )
    },
    [shipments, replace],
  )

  const requestFinish = useCallback((id: string) => {
    if (id.startsWith(TEMP_ID_PREFIX)) {
      setError('Espera a que el viaje termine de guardarse para finalizarlo')
      return
    }
    setFinishingId(id)
  }, [])

  const confirmFinish = useCallback(() => {
    const id = finishingId
    setFinishingId(null)
    const index = shipments.findIndex((s) => s.id === id)
    if (!id || index === -1) return
    const target = shipments[index]

    setShipments((prev) => prev.filter((s) => s.id !== id))
    shipmentsApi.finish(id).catch((reason) => {
      setShipments((prev) => {
        if (prev.some((s) => s.id === id)) return prev
        const next = [...prev]
        next.splice(Math.min(index, next.length), 0, target)
        return next
      })
      setError(messageOf(reason))
    })
  }, [finishingId, shipments])

  const refresh = useCallback(() => {
    load().catch((reason) => setError(messageOf(reason)))
  }, [load])

  const visibleShipments = useMemo(
    () => shipments.filter((s) => matchesFilter(s, filter) && matchesQuery(s, query)),
    [shipments, filter, query],
  )

  const stats = useMemo(
    () => ({
      active: shipments.filter((s) => s.stage !== 'Resguardado').length,
      moving: shipments.filter(isMoving).length,
      alerts: shipments.filter((s) => s.alert).length,
    }),
    [shipments],
  )

  const editingShipment = useMemo(() => shipments.find((s) => s.id === editingId) ?? null, [shipments, editingId])
  const finishingShipment = useMemo(() => shipments.find((s) => s.id === finishingId) ?? null, [shipments, finishingId])

  const setAllCollapsed = useCallback(
    (collapsed: boolean) => setCollapsedIds(collapsed ? new Set(visibleShipments.map((s) => s.id)) : new Set()),
    [visibleShipments],
  )

  const value = useMemo<ShipmentsContextValue>(
    () => ({
      shipments,
      visibleShipments,
      filter,
      query,
      lastUpdated,
      draggingId,
      pendingIncident,
      isNewShipmentOpen,
      editingShipment,
      finishingShipment,
      error,
      collapsedIds,
      toggleCollapsed,
      setAllCollapsed,
      stats,
      setFilter,
      setQuery,
      refresh,
      setDraggingId,
      moveShipment,
      confirmIncident,
      cancelIncident: () => setPendingIncident(null),
      openNewShipment: () => setNewShipmentOpen(true),
      closeNewShipment: () => setNewShipmentOpen(false),
      addShipment,
      openEditShipment,
      closeEditShipment: () => setEditingId(null),
      updateShipment,
      requestFinish,
      cancelFinish: () => setFinishingId(null),
      confirmFinish,
      dismissError: () => setError(null),
    }),
    [shipments, visibleShipments, filter, query, lastUpdated, draggingId, pendingIncident, isNewShipmentOpen, editingShipment, finishingShipment, error, collapsedIds, toggleCollapsed, setAllCollapsed, stats, refresh, moveShipment, confirmIncident, addShipment, openEditShipment, updateShipment, requestFinish, confirmFinish],
  )

  return <ShipmentsContext.Provider value={value}>{children}</ShipmentsContext.Provider>
}

export function useShipments(): ShipmentsContextValue {
  const ctx = useContext(ShipmentsContext)
  if (!ctx) throw new Error('useShipments must be used inside <ShipmentsProvider>')
  return ctx
}
