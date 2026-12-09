import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './index.css'
import { AuthProvider } from './auth/AuthProvider'
import { RedirectIfLoggedIn, RequireAuth } from './auth/RequireAuth'
import Layout from './components/Layout'
import MyUseCases from './pages/MyUseCases'
import UseCaseForm from './pages/UseCaseForm'
import Login from './pages/Login'
import SignUp from './pages/SignUp'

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
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
)
