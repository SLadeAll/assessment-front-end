// Tipos y reglas compartidos con el backend (eld-backend, rama feat/truckstatus, src/lib/shipments.ts).
// Mantener en sincronía: el servidor es la fuente de verdad.

export const STAGES = [
  'Sin salida',
  'En puerto',
  'En camino',
  'Llegada a cliente',
  'En descarga',
  'Descargada',
  'En retorno',
  'Resguardado',
  'Retrasado',
  'Inhabilitado',
] as const

export type Stage = (typeof STAGES)[number]

export const INCIDENT_STAGES: readonly Stage[] = ['Retrasado', 'Inhabilitado']

export const FILTERS = ['Todos', 'Con alerta', 'En movimiento'] as const

/** GET /api/shipments?status=: tablero (abiertos), historial (finalizados) o ambos. */
export type ListStatus = 'abiertos' | 'finalizados' | 'todos'
export type Filter = (typeof FILTERS)[number]

/** Tipo de carga: "Contenedores" lleva el texto de contenedores; "Carga suelta" no. */
export const CARGO_TYPES = ['Contenedores', 'Carga suelta'] as const
export type CargoType = (typeof CARGO_TYPES)[number]

export interface Incident {
  stage: Stage
  description: string
  previousEta: string
}

export interface Shipment {
  id: string
  reference: string
  origin: string
  destination: string
  driver: string
  vehicle: string
  /** Cliente de la carga. Obligatorio en viajes nuevos; null sólo en viajes anteriores al campo. */
  client: string | null
  /** "HH:MM", 24 h. */
  eta: string
  /** Fecha de llegada "YYYY-MM-DD"; null sólo en viajes anteriores al campo. */
  arrivalDate: string | null
  stage: Stage
  alert: boolean
  incident: Incident | null
  cargoType: CargoType
  /** Contenedores (texto libre) si cargoType = "Contenedores"; null en carga suelta. */
  containers: string | null
  /** Última ubicación reportada; sólo se captura en viajes activos. */
  lastLocation: string | null
  /** ISO 8601: cuándo se finalizó (pasa al historial); null mientras sigue en el tablero. */
  finishedAt: string | null
  /** ISO 8601. */
  createdAt: string
  /** ISO 8601. */
  updatedAt: string
}

/** Cuerpo de POST /api/shipments. El servidor genera id, incident y timestamps. */
export interface NewShipmentInput {
  reference: string
  origin: string
  destination: string
  driver: string
  vehicle: string
  eta: string
  arrivalDate: string
  stage: Stage
  alert?: boolean
  client: string
  cargoType: CargoType
  /** Obligatorio si cargoType = "Contenedores". */
  containers?: string | null
  lastLocation?: string | null
}

/** Cuerpo de PATCH /api/shipments/:id. La etapa sólo cambia con /move. */
export type ShipmentUpdateInput = Partial<Omit<NewShipmentInput, 'stage'>>

/** Cuerpo de POST /api/shipments/:id/move. */
export interface MoveShipmentInput {
  stage: Stage
  description?: string
  correctedEta?: string
}

/** Un cambio de etapa (GET /api/shipments/:id/events). */
export interface ShipmentEvent {
  id: number
  shipmentId: string
  fromStage: Stage
  toStage: Stage
  /** Descripción del incidente; null en cambios normales. */
  description: string | null
  previousEta: string
  newEta: string
  /** ISO 8601. */
  createdAt: string
}

/** Viajes del historial por página. */
export const HISTORY_PAGE_SIZE = 10

/** Respuesta de GET /api/shipments/history. */
export interface HistoryPage {
  items: Shipment[]
  /** Viajes que cumplen el filtro, en todas las páginas. */
  total: number
  page: number
  pageSize: number
  /** 0 si no hay resultados. */
  totalPages: number
}

/** Parámetros de GET /api/shipments/history. `from` y `to` son días "YYYY-MM-DD", incluidos. */
export interface HistoryQuery {
  from: string
  to: string
  q?: string
  page?: number
  pageSize?: number
}

export interface ShipmentStats {
  activeCount: number
  movingCount: number
  alertCount: number
  /** ISO 8601: momento en que el servidor tomó la instantánea. */
  lastUpdated: string
}

export const ETA_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

export const stageIndex = (stage: Stage): number => STAGES.indexOf(stage)

export const stageClass = (stage: Stage): string => `stage-${stageIndex(stage) + 1}`

export const isIncidentStage = (stage: Stage): boolean => INCIDENT_STAGES.includes(stage)

export const isMoving = (s: Pick<Shipment, 'stage'>): boolean =>
  s.stage === 'En camino' || s.stage === 'En retorno'

/** Activo = todavía no está en resguardo. */
export const isActive = (s: Pick<Shipment, 'stage'>): boolean => s.stage !== 'Resguardado'

/** Lo que se muestra como carga: los contenedores, o "Carga Suelta". */
export const cargoLabel = (s: Pick<Shipment, 'cargoType' | 'containers'>): string =>
  s.cargoType === 'Contenedores' ? (s.containers ?? '') : 'Carga Suelta'

/** Texto que copia el botón "Copy" de la tarjeta. */
export const shipmentCopyText = (s: Shipment): string => {
  const location = s.lastLocation?.trim()
  return [
    `Eco: ${s.vehicle}`,
    `Referencia: ${s.reference}`,
    // Sin cliente capturado, la línea se omite.
    s.client?.trim() && `Cliente: ${s.client.trim()}`,
    // Contenedores sólo en carga contenerizada; en carga suelta la línea se omite.
    s.cargoType === 'Contenedores' && s.containers?.trim() && `Contenedores: ${s.containers.trim()}`,
    `Conductor: ${s.driver}`,
    `Destino: ${s.destination}`,
    `Estatus: ${location ? `${s.stage} - ${location}` : s.stage}`,
  ]
    .filter(Boolean)
    .join('\n')
}

export const padCount = (n: number): string => String(n).padStart(2, '0')

export const initials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

/** Hora "HH:MM" en la zona horaria de operación (CST). */
export const formatClock = (date: Date | string): string =>
  new Date(date).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/Mexico_City',
  })

/** Fecha y hora "04 dic 2026, 14:30" en la zona horaria de operación (CST). */
export const formatDateTime = (date: Date | string): string =>
  new Date(date).toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/Mexico_City',
  })

export const matchesQuery = (s: Shipment, query: string): boolean => {
  const q = query.trim().toLocaleLowerCase('es-MX')
  if (!q) return true
  return [s.id, s.reference, s.origin, s.destination, s.driver, s.client ?? ''].some((field) =>
    field.toLocaleLowerCase('es-MX').includes(q),
  )
}

export const matchesFilter = (s: Shipment, filter: Filter): boolean => {
  if (filter === 'Con alerta') return s.alert
  if (filter === 'En movimiento') return isMoving(s)
  return true
}

/**
 * Las mismas reglas de cambio de etapa que aplica el servidor, para la
 * actualización optimista. Devuelve el viaje actualizado, null si no hay cambio,
 * o un mensaje de error si la regla no se cumple.
 */
export const applyMove = (shipment: Shipment, input: MoveShipmentInput): Shipment | null | { error: string } => {
  const { stage } = input
  if (stage === shipment.stage) return null

  if (isIncidentStage(stage)) {
    const description = input.description?.trim() ?? ''
    const correctedEta = input.correctedEta?.trim() ?? ''
    if (!description) return { error: `Para mover el viaje a “${stage}” se requiere una descripción del evento.` }
    if (!ETA_PATTERN.test(correctedEta)) {
      return { error: `Para mover el viaje a “${stage}” se requiere una ETA corregida en formato HH:MM.` }
    }
    return { ...shipment, stage, eta: correctedEta, incident: { stage, description, previousEta: shipment.eta } }
  }

  return { ...shipment, stage, incident: null }
}
