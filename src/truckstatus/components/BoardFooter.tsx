import { useShipments } from '../context/ShipmentsContext'

export default function BoardFooter() {
  const { visibleShipments, shipments } = useShipments()
  return (
    <footer className="ts-footer">
      <span>
        <span aria-hidden="true">⠿</span> Arrastra un viaje para cambiarlo de etapa
      </span>
      <span>
        Mostrando {visibleShipments.length} de {shipments.length} viajes · Zona horaria CST
      </span>
    </footer>
  )
}
