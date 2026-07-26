import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DashboardContext, useDashboardState } from './lib/useData';
import Navbar from './components/Navbar';
import DashboardPage from './pages/DashboardPage';
import SPKPage from './pages/SPKPage';

function LoadingScreen() {
  return (
    <div className="state-screen">
      <div className="state-panel">
        <div className="loading-mark" aria-hidden="true" />
        <p>Memuat data dashboard</p>
      </div>
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="state-screen">
      <div className="state-panel">
        <h1>Data belum tersedia</h1>
        <p>{message}</p>
      </div>
    </div>
  );
}

export default function App() {
  const state = useDashboardState();

  if (state.loading) {
    return <LoadingScreen />;
  }

  if (state.error) {
    return <ErrorScreen message={state.error} />;
  }

  return (
    <DashboardContext.Provider value={state}>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/spk" element={<SPKPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </DashboardContext.Provider>
  );
}
