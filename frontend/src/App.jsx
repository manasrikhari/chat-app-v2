import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import LandingPage from './pages/LandingPage'
import ChatRoom from './pages/ChatRoom'
import Login from './pages/Login'
import AuthSuccess from './pages/AuthSuccess'
import { ThemeProvider } from './context/ThemeContext'
import NotFoundPage from './pages/NotFoundPage'

// ✅ Add Geist font
const fontStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap');
`;

// Inject font
if (typeof document !== 'undefined') {
  const fontElement = document.createElement('style');
  fontElement.textContent = fontStyle;
  document.head.appendChild(fontElement);
}


function App() {
  return (
    <ThemeProvider>

      <AuthProvider>
        <BrowserRouter>
          <div className="font-geist bg-gray-50 dark:bg-gray-950">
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