import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import ChatRoom from './pages/ChatRoom';
import Login from './pages/Login';
import AuthSuccess from './pages/AuthSuccess';
import { ThemeProvider } from './context/ThemeContext';
import NotFoundPage from './pages/NotFoundPage';
import React, { useEffect, useRef } from 'react'; // Import useRef and useEffect

function App() {
  const appContainerRef = useRef(null); // Create a ref for the main container

  useEffect(() => {
    const appContainer = appContainerRef.current;
    if (!appContainer) return;

    if (window.visualViewport) {
      const handleVisualViewportResize = () => {
        // Set the main container's height to the exact visible height
        appContainer.style.height = `${window.visualViewport.height}px`;
        appContainer.style.overflow = 'hidden'; // Prevent scrolling on the main container itself
      };

      // Add the event listener
      window.visualViewport.addEventListener('resize', handleVisualViewportResize);

      // Call it once on mount to set the initial correct height
      handleVisualViewportResize();

      // Cleanup function to remove the event listener when the component unmounts
      return () => {
        if (window.visualViewport) {
          window.visualViewport.removeEventListener('resize', handleVisualViewportResize);
        }
      };
    }
  }, []); // Empty dependency array means this runs once on mount and cleans up on unmount

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          {/* Apply the ref here and ensure it's a flex container */}
          <div
            ref={appContainerRef} // Attach the ref
            className="flex flex-col bg-gray-50 dark:bg-gray-950" // Add flex-col here
          // Remove max-h-dvh here, as JS will manage height
          // We set height via style, so Tailwind's h-dvh/max-h-dvh would be overridden or potentially conflict
          >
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
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
