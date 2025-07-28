import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import ChatRoom from './pages/ChatRoom'
import Login from './pages/Login'
import AuthSuccess from './pages/AuthSuccess'
import { ThemeProvider } from './context/ThemeContext'
import NotFoundPage from './pages/NotFoundPage'

function App() {
  return (
    <ThemeProvider>

      <AuthProvider>
        <BrowserRouter>
          <div className="bg-gray-50 dark:bg-gray-950 min-h-dvh">
            <Routes>
              {/* ✅ Landing page as root */}
              <Route path="/" element={<LandingPage />} />

              <div className='fixed top-0 left-0 bottom-0 right-0'>
              {/* ✅ Auth pages */}
              <Route path="/auth/success" element={<AuthSuccess />} />
              <Route path="/login" element={<Login />} />

              {/* ✅ Virtual chat route - no room ID (default after login) */}
              <Route
                path="/chat"
                element={
                  <ProtectedRoute>
                    <ChatRoom />
                  </ProtectedRoute>
                }
              />

              {/* ✅ Specific room routes (for shared links) */}
              <Route
                path="/chat/:roomId"
                element={
                  <ProtectedRoute>
                    <ChatRoom />
                  </ProtectedRoute>
                }
              />
              <Route
                path="*"
                element={<NotFoundPage />} />
              </div>
            </Routes>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App