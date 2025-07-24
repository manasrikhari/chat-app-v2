import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';
import LoadingAnimation from '../components/ChatRoom/LoadingAnimation';
import { useTheme } from '../context/ThemeContext';



export default function AuthSuccess() {
    const { isDarkMode } = useTheme();
    const navigate = useNavigate();
    const { login } = useAuth();

    useEffect(() => {
        fetch(`${API_BASE_URL}/auth/verify`, {
            credentials: 'include',
        })
            .then(res => {
                if (!res.ok) throw new Error('Not authenticated');
                return res.json();
            })
            .then(({ user }) => {
                login(user);

                // Check for intended destination
                const intended = localStorage.getItem('intendedDestination');

                console.log('🔗 AuthSuccess redirect check:', { intended });

                if (intended?.startsWith('/chat/')) {
                    console.log('📍 Redirecting to intended destination:', intended);
                    localStorage.removeItem('intendedDestination');
                    navigate(intended, { replace: true });
                } else {
                    console.log('🏠 Redirecting to default chat');
                    navigate('/chat', { replace: true });
                }
            })
            .catch(() => {
                navigate('/login');
            });
    }, [login, navigate]);

    return (
        <div className="flex items-center justify-center min-h-screen">
            <LoadingAnimation mainText={"Finalising authorisation"} isDarkMode={isDarkMode}/>
        </div>
    );
}