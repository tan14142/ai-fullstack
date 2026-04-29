import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { LoginPage } from "./pages/login-page"
import { RegisterPage } from "./pages/register-page"
import { CampaignsPage } from "./pages/campaigns-page"
import { CreateCampaignPage } from "./pages/create-campaign-page"
import { CampaignDetailPage } from "./pages/campaign-detail-page"
import { AppLayout } from "./components/app-layout"
import { useAuthStore } from "./stores/auth-store"
import { type PropsWithChildren } from "react"

const queryClient = new QueryClient()

function ProtectedRoute({ children }: PropsWithChildren) {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated())

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

function PublicOnlyRoute({ children }: PropsWithChildren) {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated())

  if (isAuthenticated) {
    return <Navigate to="/campaigns" replace />
  }

  return <>{children}</>
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />

          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />

          <Route
            path="/campaigns"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <CampaignsPage />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/campaigns/new"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <CreateCampaignPage />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/campaigns/:id"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <CampaignDetailPage />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/campaigns" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
