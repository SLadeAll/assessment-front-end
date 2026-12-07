import { useShipments } from '../context/ShipmentsContext'
import { todayKey } from '../lib/dates'
import ShipmentForm, { type ShipmentFormValues } from './ShipmentForm'

/** Formulario vacío; la fecha de llegada parte de hoy. */
const empty = (): ShipmentFormValues => ({
  reference: '',
  origin: '',
  destination: '',
  driver: '',
  vehicle: '',
  client: '',
  eta: '',
  arrivalDate: todayKey(),
  stage: 'Sin salida',
  alert: false,
  cargoType: 'Carga suelta',
  containers: '',
})

export default function NewShipmentModal() {
  const { isNewShipmentOpen, addShipment, closeNewShipment } = useShipments()
  if (!isNewShipmentOpen) return null

  return (
    <ShipmentForm
      initial={empty()}
      eyebrow="Nuevo viaje"
      title="Registrar nuevo viaje"
      submitLabel={
        <>
          <span aria-hidden="true">+</span> Agregar viaje
        </>
      }
      showStage
      onClose={closeNewShipment}
      onSubmit={({ containers, ...values }) =>
        addShipment({ ...values, containers: values.cargoType === 'Contenedores' ? containers : null })
      }
    />
  )
}
