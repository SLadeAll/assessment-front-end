import type {
  ListStatus,
  MoveShipmentInput,
  NewShipmentInput,
  Shipment,
  ShipmentEvent,
  ShipmentStats,
  ShipmentUpdateInput,
} from './shipments'

/** Backend desplegado (proyecto de Vercel "truckstatus", carpeta truckstatus/ de eld-backend). */
const DEPLOYED_API_URL = 'https://truckstatus.vercel.app'

/**
 * URL base del backend de truckstatus (sin /api). Vite la fija al compilar:
 * VITE_TRUCKSTATUS_API_URL si está definida (p. ej. http://localhost:3000 para
 * un backend local); si no, el backend desplegado, también en `vite dev`.
 */
export const TRUCKSTATUS_API_URL = (
  (import.meta.env.VITE_TRUCKSTATUS_API_URL as string | undefined) || DEPLOYED_API_URL
).replace(/\/+$/, '')

/** Error de la API con el mensaje del servidor ({ error }). */
export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${TRUCKSTATUS_API_URL}/api${path}`, {
      ...init,
      cache: 'no-store',
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    })
  } catch {
    throw new ApiError('No hay conexión con el servidor de seguimiento', 0)
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null
    throw new ApiError(body?.error ?? `Error ${response.status}`, response.status)
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const shipmentsApi = {
  /** Por omisión, los viajes abiertos (los del tablero). */
  list: (status: ListStatus = 'abiertos') => request<Shipment[]>(`/shipments?status=${status}`),
  stats: () => request<ShipmentStats>('/stats'),
  create: (input: NewShipmentInput) => request<Shipment>('/shipments', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, patch: ShipmentUpdateInput) =>
    request<Shipment>(`/shipments/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  events: (id: string) => request<ShipmentEvent[]>(`/shipments/${encodeURIComponent(id)}/events`),
  finish: (id: string) => request<Shipment>(`/shipments/${encodeURIComponent(id)}/finish`, { method: 'POST' }),
  move: (id: string, input: MoveShipmentInput) =>
    request<Shipment>(`/shipments/${encodeURIComponent(id)}/move`, { method: 'POST', body: JSON.stringify(input) }),
}
