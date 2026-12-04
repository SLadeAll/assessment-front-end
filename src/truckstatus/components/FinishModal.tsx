import { useId } from 'react'
import { useShipments } from '../context/ShipmentsContext'
import Modal from './Modal'

/** Confirma antes de finalizar: el viaje sale del tablero y ya no se puede mover ni editar. */
export default function FinishModal() {
  const { finishingShipment: shipment, confirmFinish, cancelFinish } = useShipments()
  const uid = useId()
  if (!shipment) return null

  return (
    <Modal titleId={`${uid}-title`} onClose={cancelFinish}>
      <div className="ts-modal-form">
        <header className="ts-modal-head">
          <p className="ts-eyebrow">
            {shipment.id} · {shipment.origin} → {shipment.destination}
          </p>
          <h2 id={`${uid}-title`} className="ts-modal-title">
            ¿Finalizar este viaje?
          </h2>
        </header>
        <p className="ts-modal-text">
          El viaje sale del tablero y queda en <b>Historial de Viajes</b> con toda su información. Ya no se podrá mover
          ni editar.
        </p>
        <footer className="ts-modal-actions">
          <button type="button" className="ts-btn ts-btn--ghost" onClick={cancelFinish}>
            Cancelar
          </button>
          <button type="button" className="ts-btn ts-btn--primary" onClick={confirmFinish} data-autofocus>
            Finalizar viaje
          </button>
        </footer>
      </div>
    </Modal>
  )
}
