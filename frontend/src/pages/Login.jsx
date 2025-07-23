import { useState, useEffect } from 'react';
import { useNavigate, Link, replace } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, MessageCircleDashed, Moon, Sun } from 'lucide-react';
import { API_BASE_URL } from '../config/api';

const Login = () => {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const navigate = useNavigate();
    const { login, isAuthenticated } = useAuth();

    // Load theme from localStorage
    useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            setIsDarkMode(savedTheme === 'dark');
        }
    }, []);

    // Apply theme to document
    useEffect(() => {
        document.documentElement.classList.toggle('dark', isDarkMode);
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    }, [isDarkMode]);

    const toggleTheme = () => {
        setIsDarkMode(prev => !prev);
    };

    useEffect(() => {
        if (isAuthenticated) {
            const intended = localStorage.getItem('intendedDestination');
            
            if (intended?.startsWith('/chat/')) {
                navigate(intended, { replace: true });
                localStorage.removeItem('intendedDestination');
            } else {
                navigate('/chat', { replace: true });
            }
        }
    }, [isAuthenticated, navigate]);

    return (
        <div className={`min-h-screen flex items-center justify-center transition-colors duration-300 ${isDarkMode ? 'bg-gray-900/50' : 'bg-gray-50'
            }`} style={{ fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, sans-serif' }}>
            {localStorage.getItem('intendedDestination') && (
                <div className="top-0 right-0 left-0 z-50 fixed bg-blue-600 py-2 text-white text-sm text-center">
                    🔗 You're about to join a shared conversation! Sign in to continue.
                </div>
            )}

            {/* Theme toggle button */}
            <button
                onClick={toggleTheme}
                className={`fixed top-4 right-4 z-50 p-3  transition-colors ${isDarkMode
                    ? ' hover:bg-gray-50 hover:text-gray-600 text-gray-300'
                    : ' hover:bg-gray-900 hover:text-gray-300 text-gray-600 '
                    }`}
            >
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <div className="px-6 w-full max-w-md">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className={`${isDarkMode ? 'bg-black' : 'bg-white'
                        }  shadow-xl p-8`}
                >
                    {/* Logo */}
                    <div className="mb-8 text-center">
                        <div className={`w-16 h-16 mx-auto mb-4  flex items-center justify-center ${isDarkMode ? 'bg-gray-900/50' : 'bg-gray-100'
                            }`}>
                            <MessageCircleDashed size={32} className={isDarkMode ? 'text-white' : 'text-gray-900'} />
                        </div>
                        <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            collab
                        </h1>
                    </div>

                    {/* Form header */}
                    <div className="mb-8 text-center">
                        <h2 className={`text-2xl  font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                            Welcome back
                        </h2>
                        <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            Sign in to continue your conversations
                        </p>
                    </div>

                    {/* Error message */}
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`mb-6 p-4 text-sm ${isDarkMode
                                ? 'bg-red-900/20 border border-red-800 text-red-400'
                                : 'bg-red-50 border border-red-200 text-red-600'
                                }`}
                        >
                            {error}
                        </motion.div>
                    )}

                    {/* Submit button */}
                    <motion.button
                        onClick={() => window.location.href = `${API_BASE_URL}/auth/google`}
                        whileTap={{ scale: 0.95 }}
                        type="submit"
                        disabled={isLoading}
                        className={`w-full flex items-center justify-center px-4 py-3  font-semibold transition-all duration-200 shadow-lg active:scale-95 focus:outline-dotted focus:ring-2  focus:offset-4 hover:shadow-xl ${isDarkMode
                            ? 'bg-white text-black hover:bg-gray-100 focus:ring-black focus:outline-white'
                            : 'bg-black text-white hover:bg-gray-800 focus:ring-white  focus:outline-black'
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        {isLoading ? (
                            <div className="border-2 border-current border-t-transparent rounded-full w-5 h-5 animate-spin"></div>
                        ) : (
                            <>
                                <svg
                                    className='mr-3 w-7 h-7'
                                    fill="none" aria-hidden="true" focusable="false" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">    <path fill="#4285F4" d="M30.363 16.337c0-.987-.088-1.925-.238-2.837H16v5.637h8.087c-.362 1.85-1.424 3.413-3 4.476v3.75h4.826c2.825-2.613 4.45-6.463 4.45-11.026"></path>    <path fill="#34A853" d="M16 31c4.05 0 7.438-1.35 9.913-3.637l-4.826-3.75c-1.35.9-3.062 1.45-5.087 1.45-3.912 0-7.225-2.638-8.413-6.2H2.612v3.862C5.075 27.625 10.137 31 16 31"></path>    <path fill="#FBBC05" d="M7.588 18.863A8.7 8.7 0 0 1 7.112 16c0-1 .175-1.963.476-2.863V9.275H2.612a14.83 14.83 0 0 0 0 13.45z"></path>    <path fill="#EA4335" d="M16 6.938c2.212 0 4.188.762 5.75 2.25l4.275-4.276C23.438 2.487 20.05 1 16 1 10.137 1 5.075 4.375 2.612 9.275l4.975 3.862c1.188-3.562 4.5-6.2 8.413-6.2Z"></path>
                                </svg>
                                <span>sign in with google</span>
                            </>
                        )}
                    </motion.button>



                    {/* Back to home */}
                    <div className="mt-6 text-center">
                        <Link
                            to="/"
                            className={`text-sm transition-colors ${isDarkMode
                                ? 'text-gray-500 hover:text-gray-400'
                                : 'text-gray-500 hover:text-gray-600'
                                }`}
                        >
                            ← Back to home
                        </Link>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default Login;