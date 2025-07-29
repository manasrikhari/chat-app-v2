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


    // Track previous authentication state
    useEffect(() => {
        wasAuthenticatedRef.current = isAuthenticated;
    }, [isAuthenticated]);

    if (isLoading) {
        return (
            <div className={`h-full flex items-center justify-center ${isDarkMode ? 'dark bg-[#0a0a0a]/80' : 'bg-gray-50'}`}>
                <LoadingAnimation isDarkMode={isDarkMode} />
            </div>
        );
    }

    if (!isAuthenticated) {
        // ✅ Only store intended destination if user wasn't previously authenticated
        // This prevents storing during logout scenarios
        if (location.pathname.startsWith('/chat/') && !wasAuthenticatedRef.current) {
            localStorage.setItem('intendedDestination', location.pathname);
        } else if (wasAuthenticatedRef.current) {
            // User was authenticated but now isn't (logout scenario)
            // localStorage.removeItem('intendedDestination');
        }

        return <Navigate to="/login" replace />;
    }

    return children;
};

export default ProtectedRoute;