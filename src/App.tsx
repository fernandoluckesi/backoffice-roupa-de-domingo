import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { RequireAuth } from "./components/RequireAuth";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { OrdersPage } from "./pages/OrdersPage";
import { OrderDetailPage } from "./pages/OrderDetailPage";
import { ProductionPage } from "./pages/ProductionPage";
import { LabelsPage } from "./pages/labels/LabelsPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { AnalyticsLayout } from "./pages/analytics/AnalyticsLayout";
import { OverviewPage } from "./pages/analytics/OverviewPage";
import { RealtimePage } from "./pages/analytics/RealtimePage";
import { AcquisitionPage } from "./pages/analytics/AcquisitionPage";
import { EngagementPage } from "./pages/analytics/EngagementPage";
import { PathsPage } from "./pages/analytics/PathsPage";
import { MonetizationPage } from "./pages/analytics/MonetizationPage";
import { UsersPage } from "./pages/analytics/UsersPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        {/* Etiquetas: layout so de impressao, sem menu lateral */}
        <Route path="/labels" element={<LabelsPage />} />
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:number" element={<OrderDetailPage />} />
          <Route path="/production" element={<ProductionPage />} />
          {/* Análise de acessos no formato do Google Analytics (dados coletados pela própria loja) */}
          <Route path="/analytics" element={<AnalyticsLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="realtime" element={<RealtimePage />} />
            <Route path="acquisition" element={<AcquisitionPage />} />
            <Route path="engagement" element={<EngagementPage />} />
            <Route path="paths" element={<PathsPage />} />
            <Route path="monetization" element={<MonetizationPage />} />
            <Route path="users" element={<UsersPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
