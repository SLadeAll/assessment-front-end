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
export type Filter = (typeof FILTERS)[number]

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
  /** "HH:MM", 24 h. */
  eta: string
  stage: Stage
  alert: boolean
  incident: Incident | null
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
  stage: Stage
  alert?: boolean
}

/** Cuerpo de POST /api/shipments/:id/move. */
export interface MoveShipmentInput {
  stage: Stage
  description?: string
  correctedEta?: string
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

export const matchesQuery = (s: Shipment, query: string): boolean => {
  const q = query.trim().toLocaleLowerCase('es-MX')
  if (!q) return true
  return [s.id, s.reference, s.origin, s.destination, s.driver].some((field) =>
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
