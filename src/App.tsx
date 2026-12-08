import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import { ToastProvider } from "./context/ToastContext";
import Login from "./pages/Login";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import DebtManagement from "./pages/DebtManagement";
import ExpenseManagement from "./pages/ExpenseManagement";
import AssetManagement from "./pages/AssetManagement";
import LiabilityManagement from "./pages/LiabilityManagement";

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { currentUser, loading } = useAuth();
  if (loading)
    return (
      <div className="app-loading">
        <span className="spinner-lg" />
      </div>
    );
  return currentUser ? <>{children}</> : <Navigate to="/login" replace />;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, loading } = useAuth();
  if (loading)
    return (
      <div className="app-loading">
        <span className="spinner-lg" />
      </div>
    );
  return !currentUser ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin } = useAuth();
  return isAdmin() ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

const AppRoutes: React.FC = () => (
  <Routes>
    <Route
      path="/login"
      element={
        <PublicRoute>
          <Login />
        </PublicRoute>
      }
    />
    <Route
      path="/"
      element={
        <PrivateRoute>
          <Layout />
        </PrivateRoute>
      }
    >
      <Route index element={<Navigate to="/dashboard" replace />} />
      <Route path="dashboard" element={<Dashboard />} />
      <Route path="debts" element={<DebtManagement />} />
      <Route path="expenses" element={<ExpenseManagement />} />
      <Route
        path="assets"
        element={
          <AdminRoute>
            <AssetManagement />
          </AdminRoute>
        }
      />
      <Route
        path="liabilities"
        element={
          <AdminRoute>
            <LiabilityManagement />
          </AdminRoute>
        }
      />
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

const App: React.FC = () => (
  <BrowserRouter>
    <AuthProvider>
      <DataProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </DataProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
