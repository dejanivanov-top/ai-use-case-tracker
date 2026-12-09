import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import { AuthProvider } from './auth/AuthProvider'
import { RedirectIfLoggedIn, RequireAuth, RequireManager } from './auth/RequireAuth'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import MyUseCases from './pages/MyUseCases'
import Review from './pages/Review'
import SignUp from './pages/SignUp'
import UseCaseForm from './pages/UseCaseForm'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* Only for logged-out visitors */}
            <Route element={<RedirectIfLoggedIn />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />
            </Route>
            {/* Everything else needs a login */}
            <Route element={<RequireAuth />}>
              <Route path="/" element={<MyUseCases />} />
              <Route path="/use-cases/new" element={<UseCaseForm />} />
              <Route path="/use-cases/:id/edit" element={<UseCaseForm />} />
              {/* Managers only */}
              <Route element={<RequireManager />}>
                <Route path="/review" element={<Review />} />
                <Route path="/dashboard" element={<Dashboard />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
)
