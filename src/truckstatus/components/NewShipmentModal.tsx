import { useShipments } from '../context/ShipmentsContext'
import ShipmentForm, { type ShipmentFormValues } from './ShipmentForm'

const EMPTY: ShipmentFormValues = {
  reference: '',
  origin: '',
  destination: '',
  driver: '',
  vehicle: '',
  client: '',
  eta: '',
  stage: 'Sin salida',
  alert: false,
  cargoType: 'Carga suelta',
  containers: '',
}

export default function NewShipmentModal() {
  const { isNewShipmentOpen, addShipment, closeNewShipment } = useShipments()
  if (!isNewShipmentOpen) return null

  return (
    <ShipmentForm
      initial={EMPTY}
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
        addShipment({ ...values, client: values.client || null, containers: values.cargoType === 'Contenedores' ? containers : null })
      }
    />
  )
}
