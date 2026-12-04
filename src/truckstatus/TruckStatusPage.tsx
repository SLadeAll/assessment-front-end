import { ShipmentsProvider } from './context/ShipmentsContext'
import Topbar from './components/Topbar'
import PageHeading from './components/PageHeading'
import Overview from './components/Overview'
import BoardTools from './components/BoardTools'
import Board from './components/Board'
import BoardFooter from './components/BoardFooter'
import NewShipmentModal from './components/NewShipmentModal'
import IncidentModal from './components/IncidentModal'
import EditShipmentModal from './components/EditShipmentModal'
import FinishModal from './components/FinishModal'
import ErrorToast from './components/ErrorToast'
import './truckstatus.css'

export default function TruckStatusPage() {
  return (
    <ShipmentsProvider>
      <div className="ts-app" lang="es">
        <div className="ts-shell">
          <Topbar />
          <main>
            <PageHeading />
            <Overview />
            <BoardTools />
            <Board />
          </main>
          <BoardFooter />
        </div>
        <NewShipmentModal />
        <EditShipmentModal />
        <FinishModal />
        <IncidentModal />
        <ErrorToast />
      </div>
    </ShipmentsProvider>
  )
}
