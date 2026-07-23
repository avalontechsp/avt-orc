import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AppLayout } from './components/Layout/Layout';
import { ToastContainer } from './components/Toast/ToastContainer';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { ClientsPage } from './pages/Clients/ClientsPage';
import { QuotesPage } from './pages/Quotes/QuotesPage';
import { QuoteEditorPage } from './pages/Quotes/QuoteEditorPage';
import { ServiceOrdersPage } from './pages/ServiceOrders/ServiceOrdersPage';
import { ServiceOrderEditorPage } from './pages/ServiceOrders/ServiceOrderEditorPage';
import { CashFlowPage } from './pages/CashFlow/CashFlowPage';
import { setPref, getPref } from './lib/prefs';

function RoutePersister() {
  const location = useLocation();
  useEffect(() => {
    const path = location.pathname;
    if (path !== '/' && !path.startsWith('/orcamentos/novo') && !path.startsWith('/ordens/novo')) {
      setPref('lastRoute', path);
    }
  }, [location.pathname]);
  return null;
}

function LastRouteRedirect() {
  const last = getPref<string | null>('lastRoute', null);
  if (last && last !== '/') return <Navigate to={last} replace />;
  return <DashboardPage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <RoutePersister />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LastRouteRedirect />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/orcamentos" element={<QuotesPage />} />
          <Route path="/orcamentos/novo" element={<QuoteEditorPage />} />
          <Route path="/orcamentos/:id" element={<QuoteEditorPage />} />
          <Route path="/ordens" element={<ServiceOrdersPage />} />
          <Route path="/ordens/novo" element={<ServiceOrderEditorPage />} />
          <Route path="/ordens/:id" element={<ServiceOrderEditorPage />} />
          <Route path="/clientes" element={<ClientsPage />} />
          <Route path="/fluxo-caixa" element={<CashFlowPage />} />
        </Route>
      </Routes>
      <ToastContainer />
    </BrowserRouter>
  );
}
