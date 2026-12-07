import { useShipments } from '../context/ShipmentsContext'
import ShipmentForm from './ShipmentForm'

export default function EditShipmentModal() {
  const { editingShipment: shipment, updateShipment, closeEditShipment } = useShipments()
  if (!shipment) return null

  return (
    <ShipmentForm
      // Keyed so the form resets when another trip is opened.
      key={shipment.id}
      initial={{
        reference: shipment.reference,
        origin: shipment.origin,
        destination: shipment.destination,
        driver: shipment.driver,
        vehicle: shipment.vehicle,
        client: shipment.client ?? '',
        eta: shipment.eta,
        arrivalDate: shipment.arrivalDate ?? '',
        stage: shipment.stage,
        alert: shipment.alert,
        cargoType: shipment.cargoType,
        containers: shipment.containers ?? '',
      }}
      eyebrow={`${shipment.id} · ${shipment.stage}`}
      title="Editar viaje"
      submitLabel="Guardar cambios"
      showStage={false}
      onClose={closeEditShipment}
      onSubmit={(values) => {
        // La etapa no viaja en PATCH: se cambia desde el tablero.
        updateShipment(shipment.id, {
          reference: values.reference,
          origin: values.origin,
          destination: values.destination,
          driver: values.driver,
          vehicle: values.vehicle,
          client: values.client,
          eta: values.eta,
          arrivalDate: values.arrivalDate,
          alert: values.alert,
          cargoType: values.cargoType,
          containers: values.cargoType === 'Contenedores' ? values.containers : null,
        })
        closeEditShipment()
      }}
    />
  )
}
