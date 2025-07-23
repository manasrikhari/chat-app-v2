import { createContext, useContext, useState, useEffect } from 'react';
import { API_BASE_URL } from '../config/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);  // ← renamed to match ProtectedRoute

    // On mount, verify session via HttpOnly cookie
    useEffect(() => {
        fetch(`${API_BASE_URL}/auth/verify`, {
            credentials: 'include',
        })
            .then(res => res.ok ? res.json() : Promise.reject())
            .then(({ user }) => setUser(user))
            .catch(() => setUser(null))
            .finally(() => setIsLoading(false));  // ← use isLoading
    }, []);

    function login(userData) {
        setUser(userData);
    }

    function logout() {
        // Clear intended destination on logout
        // localStorage.removeItem('intendedDestination');

        // Hit logout endpoint to clear cookie
        fetch(`${API_BASE_URL}/auth/logout`, {
            method: 'POST',
            credentials: 'include',
        }).finally(() => setUser(null));
    }

    return (
        <AuthContext.Provider value={{
            user,
            login,
            logout,
            isAuthenticated: !!user,
            isLoading  // ← use isLoading consistently
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}