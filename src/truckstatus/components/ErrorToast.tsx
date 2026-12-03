import { useShipments } from '../context/ShipmentsContext'

export default function ErrorToast() {
  const { error, dismissError } = useShipments()
  if (!error) return null

  return (
    <div className="ts-toast" role="alert">
      <p>{error}</p>
      <button type="button" className="ts-toast-close" onClick={dismissError} aria-label="Cerrar aviso">
        ×
      </button>
    </div>
  )
}
