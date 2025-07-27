import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import Home from './pages/Home'
import ChatRoom from './pages/ChatRoom'
import Login from './pages/Login'
import AuthSuccess from './pages/AuthSuccess'
import { ThemeProvider } from './context/ThemeContext'
import NotFoundPage from './pages/NotFoundPage'
import { useEffect } from 'react'

function App() {
  useEffect(() => {
    const setRealVh = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--real-vh', `${vh}px`);
    };

    setRealVh();
    window.addEventListener('resize', setRealVh);
    return () => window.removeEventListener('resize', setRealVh);
  }, []);
  return (
    <ThemeProvider>

      <AuthProvider>
        <BrowserRouter>
          <div className="bg-gray-50 dark:bg-gray-950 min-h-screen ">
            <Routes>
              {/* ✅ Landing page as root */}
              <Route path="/" element={<LandingPage />} />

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

              {/* ✅ Keep other routes for backward compatibility */}
              <Route
                path="/home"
                element={
                  <ProtectedRoute>
                    <Home />
                  </ProtectedRoute>
                }
              />
              <Route
                path="*"
                element={<NotFoundPage />} />
            </Routes>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App