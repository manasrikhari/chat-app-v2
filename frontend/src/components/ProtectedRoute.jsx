import { useAuth } from '../context/AuthContext';
import { Navigate, useLocation } from 'react-router-dom';
import { useRef, useEffect } from 'react';
import LoadingAnimation from './ChatRoom/LoadingAnimation';
import { useTheme } from '../context/ThemeContext';

const ProtectedRoute = ({ children }) => {
    const { isDarkMode } = useTheme();
    const { isAuthenticated, isLoading } = useAuth();
    const location = useLocation();
    const wasAuthenticatedRef = useRef(isAuthenticated);

    console.log('🛡️ ProtectedRoute check:', { isAuthenticated, isLoading });

    // Track previous authentication state
    useEffect(() => {
        wasAuthenticatedRef.current = isAuthenticated;
    }, [isAuthenticated]);

    if (isLoading) {
        return (
            <div className="min-h-dvh flex items-center justify-center dark:bg-[#0a0a0a]/80">
                <LoadingAnimation isDarkMode={isDarkMode} />
            </div>
        );
    }

    if (!isAuthenticated) {
        // ✅ Only store intended destination if user wasn't previously authenticated
        // This prevents storing during logout scenarios
        if (location.pathname.startsWith('/chat/') && !wasAuthenticatedRef.current) {
            localStorage.setItem('intendedDestination', location.pathname);
            console.log('🔗 Stored intended destination for shared link:', location.pathname);
        } else if (wasAuthenticatedRef.current) {
            // User was authenticated but now isn't (logout scenario)
            // localStorage.removeItem('intendedDestination');
            console.log('🚪 Cleared intended destination after logout');
        }

        console.log('❌ Not authenticated, redirecting to login');
        return <Navigate to="/login" replace />;
    }

    console.log('✅ Authenticated, rendering protected content');
    return children;
};

export default ProtectedRoute;