import { Routes, Route, Navigate } from 'react-router-dom';
import { Shell } from './components/Layout/Shell';
import { DashboardPage } from './pages/Dashboard';
import { BuildLocalPage } from './pages/BuildLocal';
import { BuildRemotePage } from './pages/BuildRemote';
import { CredentialsPage } from './pages/Credentials';
import { HistoryPage } from './pages/History';

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<DashboardPage />} />
        <Route path="build-local" element={<BuildLocalPage />} />
        <Route path="build-remote" element={<BuildRemotePage />} />
        <Route path="credentials" element={<CredentialsPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
