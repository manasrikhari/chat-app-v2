import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import {
    MessageCircleDashed,
    ArrowRight,
    Moon,
    Sun,
} from 'lucide-react';
import AnimatedHeroText from '../components/LandingPage/SplitIntroSection';

const LandingPage = () => {
    const [visible, setVisible] = useState(false);    
    const { isDarkMode, toggleTheme } = useTheme();
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();


    const animatedHeroRef = useRef(null);
    const [showNavbar, setShowNavbar] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), 300);
        return () => clearTimeout(timer);
    }, []);


    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                // Show navbar when the hero section is completely out of view
                setShowNavbar(!entry.isIntersecting);
            },
            {
                threshold: 0.2, // Trigger as soon as any part leaves viewport
                rootMargin: '-1px 0px 0px 0px' // Slight offset for precise triggering
            }
        );

        if (animatedHeroRef.current) {
            observer.observe(animatedHeroRef.current);
        }

        return () => {
            if (animatedHeroRef.current) {
                observer.unobserve(animatedHeroRef.current);
            }
        };
    }, []);


    // useEffect(() => {
    //     if (isAuthenticated) {
    //         navigate('/chat');
    //     }
    // }, [isAuthenticated, navigate]);

    const ctaSectionRef = useRef(null);
    const handleMouseMove = (e) => {
        if (ctaSectionRef.current) {
            const rect = ctaSectionRef.current.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;

            ctaSectionRef.current.style.setProperty('--mouse-x', `${x}%`);
            ctaSectionRef.current.style.setProperty('--mouse-y', `${y}%`);
        }
    };

    // Much lighter CSS-only dot grid
    const DotGrid = () => {
        return (
            <div
                className="absolute inset-0 opacity-30 pointer-events-none"
                style={{
                    backgroundImage: `radial-gradient(circle, ${isDarkMode ? '#6b7280' : '#91969e'} 1px, transparent 1px)`,
                    backgroundSize: '10px 10px',
                    transition: 'all 0.3s ease'
                }}
            />
        );
    };

    return (
        <div className={`lowercase min-h-dvh  transition-colors duration-300 ${isDarkMode
            ? 'bg-[#0a0a0a] text-white'
            : 'bg-gray-50 text-gray-900'
            }`}
            style={{ fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, sans-serif' }}>
            {/* Navigation */}

            <AnimatePresence>
                {showNavbar && (
                    <motion.nav
                        initial={{ y: -30, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -100, opacity: 0 }}
                        transition={{
                            duration: 0.6,
                            ease: [0.25, 0.46, 0.45, 0.94] // Custom easing for smoothness
                        }}
                        className={`hidden md:block sticky top-4 z-50 select-none backdrop-blur-xl border border-dashed border-gray-600 lg:max-w-[45%] md:max-w-[60%] mx-auto transition-colors ${isDarkMode
                            ? 'bg-[#0a0a0a]/80 border-gray-800'
                            : 'bg-gray-50/80 border-gray-200'
                            }`}>
                        <div className="mx-auto px-2 max-w-7xl">
                            <div className="flex justify-between items-center h-12">
                                {/* Logo */}
                                <div
                                    className="flex items-center space-x-2 cursor-pointer"
                                    title='collab'
                                    onClick={() => navigate('/')}

                                >
                                    <MessageCircleDashed size={32} className={isDarkMode ? 'text-white' : 'text-gray-900'} />
                                </div>

                                {/* Desktop Navigation */}
                                <div className="hidden md:flex items-center space-x-8">
                                    <Link
                                        to={`${isAuthenticated ? "chat" : "login"}`}
                                        className={`px-4 py-2  text-sm font-medium transition-colors active:scale-95 focus:outline-dotted focus:ring-2  focus:offset-4 ${isDarkMode
                                            ? 'bg-white text-black hover:bg-gray-100 focus:ring-black focus:outline-white'
                                            : 'bg-black text-white hover:bg-gray-800 focus:ring-black focus:outline-white'
                                            }`}
                                    >
                                        {isAuthenticated ? <span>New chat</span> : <span>Get started</span>}
                                    </Link>
                                </div>


                            </div>
                        </div>

                    </motion.nav>
                )}</AnimatePresence>

            <nav >
                <div className='md:hidden block ml-4 pt-6 cursor-pointer' title='collab' onClick={() => navigate('/')}><MessageCircleDashed size={36} /></div>
                <div className={`fixed top-6 right-4 z-50 mx-auto backdrop-blur-md `}>
                    <button
                        onClick={toggleTheme}
                        className={`p-2 transition-colors ${isDarkMode
                            ? 'hover:bg-white hover:text-black text-gray-100'
                            : 'hover:bg-black hover:text-gray-100 text-gray-600'
                            }`}
                    >
                        {isDarkMode ? <Sun size={21} /> : <Moon size={21} />}
                    </button>
                </div>
            </nav>

            <div className='relative'>

                <section
                    ref={animatedHeroRef}
                    className="min-h-dvh flex flex-col items-center justify-center relative"
                >
                    <AnimatedHeroText isDarkMode={isDarkMode} isVisible={visible} />
                    <motion.div
                        className="absolute bottom-20 left-1/2 transform -translate-x-1/2"
                        animate={{ y: [-6, 2, 0] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    >
                        <div className={`w-6 h-10 border-2 rounded-full flex justify-center ${isDarkMode ? 'border-gray-600' : 'border-gray-400'
                            }`}>
                            <motion.div
                                className={`w-1 h-3 rounded-full mt-2 ${isDarkMode ? 'bg-gray-600' : 'bg-gray-400'
                                    }`}
                                animate={{ y: [0, 12, 0] }}
                                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                            />
                        </div>
                    </motion.div>
                </section>
                <motion.div
                    initial={{ opacity: 0, y: -100 }}
                    animate={{
                        opacity: showNavbar ? 1 : 0,
                        y: showNavbar ? 0 : 20
                    }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="relative z-10"
                >
                    {/* Hero Section */}
                    <section className="relative flex items-center pb-6 min-h-dvh overflow-hidden">
                        <motion.div className="mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32 max-w-7xl"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.8, ease: "easeOut" }} >
                            <div className="text-center">
                                <motion.h1
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.6 }}
                                    className={`sm:text-7xl text-6xl font-bold tracking-tight mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                        }`}
                                >
                                    Meet{' '}
                                    <span className={`${isDarkMode
                                        ? 'bg-gradient-to-r from-green-400 to-blue-800'
                                        : 'bg-gradient-to-r from-green-500 to-blue-500'
                                        } bg-clip-text text-transparent`}>
                                        collab
                                    </span>
                                </motion.h1>
                                <motion.p
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.6, delay: 0.1 }}
                                    className={`text-lg md:text-xl max-w-3xl mx-auto mb-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                        }`}
                                >
                                    Brainstorming ideas? Solving problems? Need a fresh perspective? Don’t do it alone <br /> — team up with your friends on Collab.
                                    <br />
                                    (app is under maintenance rn {":>"})


                                </motion.p>

                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.6, delay: 0.2 }}
                                    className="flex sm:flex-row flex-col justify-center items-center gap-4 select-none"
                                >
                                    <Link
                                        to={`${isAuthenticated ? "chat" : "login"}`}
                                        className={`px-8 py-3 text-base font-medium transition-all duration-200 transform active:scale-95 focus:outline-dotted focus:ring-2  focus:offset-4 ${isDarkMode ? 'bg-white text-black hover:bg-gray-100  focus:ring-black focus:outline-white' : 'bg-black text-white hover:bg-gray-800  focus:ring-white  focus:outline-black'}`}
                                    >
                                        {isAuthenticated ? <span>Start a new chat</span> : <span>Start collaborating</span>}
                                        <ArrowRight size={16} className="inline ml-2" />
                                    </Link>
                                </motion.div>
                            </div>
                        </motion.div>


                    </section>


                    <section
                        ref={ctaSectionRef}
                        className={`h-[600px] flex items-center justify-center group relative py-20 overflow-hidden ${isDarkMode ? 'bg-gray-900/10' : 'bg-gray-50'}`}
                        onMouseMove={handleMouseMove}
                    >
                        {/* Lightweight Dot Grid Background */}
                        <DotGrid />

                        {/* Hover effect overlay */}
                        <div
                            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                            style={{
                                background: `radial-gradient(circle at var(--mouse-x, 25%) var(--mouse-y, 25%), ${isDarkMode ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.08)'} 0%, transparent 50%)`,
                            }}
                        />
                        {/* Interactive Overlay */}
                        <div
                            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                            style={{
                                background: `radial-gradient(circle 100px at var(--mouse-x, 50%) var(--mouse-y, 50%), ${isDarkMode ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.05)'} 0%, transparent 70%)`,
                            }}
                        />
                        {/* Content */}
                        <div className="z-10 relative mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl text-center">
                            <motion.h2
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6 }}
                                viewport={{ once: true }}
                                className={`text-3xl md:text-4xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                    }`}
                            >
                                Ready to start collaborating?
                            </motion.h2>
                            <motion.p
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6, delay: 0.1 }}
                                viewport={{ once: true }}
                                className={`text-lg mb-8 max-w-2xl mx-auto ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                    }`}
                            >
                                Join collab today and experience the power of collaborative problem-solving with your friends.
                            </motion.p>
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6, delay: 0.2 }}
                                viewport={{ once: true }}
                            >
                                <Link
                                    to={`${isAuthenticated ? "chat" : "login"}`}
                                    className={`inline-flex items-center select-none px-8 py-3 text-base font-medium transition-all duration-200 transform shadow-lg  hover:shadow-xl active:scale-95 focus:outline-dotted  focus:ring-2 focus:offset-4 ${isDarkMode
                                        ? 'bg-white text-black hover:bg-gray-100 focus:ring-black focus:outline-white'
                                        : 'bg-black text-white hover:bg-gray-800 focus:ring-white focus:outline-black'
                                        }`}
                                >
                                    {isAuthenticated ? <span>Chat now</span> : <span>Get started for free</span>}
                                    <ArrowRight size={16} className="ml-2" />
                                </Link>
                            </motion.div>
                        </div>
                    </section>


                    {/* Footer */}
                    <footer className={`py-12 border-t ${isDarkMode ? 'border-gray-800' : 'border-gray-200'
                        }`}>
                        <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                            <div className="flex md:flex-row flex-col justify-between items-center">
                                <div className="flex justify-center items-center space-x-2 mb-4 md:mb-0 select-none">
                                    <MessageCircleDashed size={64} className={isDarkMode ? 'text-white' : 'text-gray-900'} />
                                    <span className="space-x-2 font-bold text-5xl">collab</span>
                                    {/* make color theme similar to above collab */}
                                </div>
                                <div className={` text-center text-sm ${isDarkMode ? 'border-gray-800 text-gray-400' : 'border-gray-200 text-gray-500'
                                    }`}>
                                    <p>&copy; 2025 collab Built for students, by Manas Rikhari.</p>
                                </div>
                            </div>
                        </div>
                    </footer>
                </motion.div>
            </div>
        </div>
    );
};

export default LandingPage;