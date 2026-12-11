// Fechas de operación en la zona horaria de la flota (CST, America/Mexico_City).
// Los días se manejan como claves "YYYY-MM-DD" y se calculan en UTC para no
// depender de la zona horaria del navegador.

export const OPERATION_TIME_ZONE = 'America/Mexico_City'

/** "2026-12-04": el día de esa fecha en la zona de operación. */
export const dateKey = (date: Date | string): string =>
  new Date(date).toLocaleDateString('en-CA', { timeZone: OPERATION_TIME_ZONE })

export const todayKey = (): string => dateKey(new Date())

const fromKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const toKey = (date: Date): string => date.toISOString().slice(0, 10)

export const addDays = (key: string, days: number): string => {
  const date = fromKey(key)
  date.setUTCDate(date.getUTCDate() + days)
  return toKey(date)
}

/** Mismo día de otro mes; si no existe (31 → febrero), el último día de ese mes. */
export const addMonths = (key: string, months: number): string => {
  const date = fromKey(key)
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
  date.setUTCDate(Math.min(day, lastDay))
  return toKey(date)
}

const part = (date: Date, options: Intl.DateTimeFormatOptions, timeZone: string) =>
  date.toLocaleDateString('es-MX', { ...options, timeZone }).replace('.', '')

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** "Jueves, 04 dic 2026". */
export const formatLongDate = (date: Date, timeZone = OPERATION_TIME_ZONE): string =>
  `${capitalize(part(date, { weekday: 'long' }, timeZone))}, ${part(date, { day: '2-digit' }, timeZone)} ${part(
    date,
    { month: 'short' },
    timeZone,
  )} ${part(date, { year: 'numeric' }, timeZone)}`

/** "04 dic 2026" a partir de una clave de día. */
export const formatKey = (key: string) => {
  const date = fromKey(key)
  return `${part(date, { day: '2-digit' }, 'UTC')} ${part(date, { month: 'short' }, 'UTC')} ${part(date, { year: 'numeric' }, 'UTC')}`
}

/** "04 dic" a partir de una clave de día (para tarjetas). */
export const formatShortKey = (key: string) => {
  const date = fromKey(key)
  return `${part(date, { day: '2-digit' }, 'UTC')} ${part(date, { month: 'short' }, 'UTC')}`
}

// Sin opción "Todos": el historial siempre se pide acotado a un periodo.
export const PERIODS = ['Mes', 'Semana', 'Día'] as const
export type Period = (typeof PERIODS)[number]

export interface DateRange {
  /** Claves "YYYY-MM-DD", ambas incluidas. */
  from: string
  to: string
  label: string
}

/** Rango del periodo que contiene el día `anchor`. Las semanas van de lunes a domingo. */
export const periodRange = (period: Period, anchor: string): DateRange => {
  if (period === 'Día') return { from: anchor, to: anchor, label: formatLongDate(fromKey(anchor), 'UTC') }

  if (period === 'Semana') {
    const weekday = fromKey(anchor).getUTCDay() // 0 = domingo
    const from = addDays(anchor, -((weekday + 6) % 7))
    const to = addDays(from, 6)
    return { from, to, label: `Semana del ${formatKey(from)} al ${formatKey(to)}` }
  }

  const first = `${anchor.slice(0, 7)}-01`
  const to = addDays(addMonths(first, 1), -1)
  const month = capitalize(part(fromKey(first), { month: 'long', year: 'numeric' }, 'UTC').replace(' de ', ' '))
  return { from: first, to, label: month }
}

/** Mueve el día de referencia un periodo hacia atrás (-1) o hacia adelante (1). */
export const shiftAnchor = (period: Period, anchor: string, direction: -1 | 1): string => {
  if (period === 'Mes') return addMonths(anchor, direction)
  if (period === 'Semana') return addDays(anchor, 7 * direction)
  return addDays(anchor, direction)
}
