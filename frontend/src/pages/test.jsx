import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { MessageCircleDashed, ArrowRight, Moon, Sun } from 'lucide-react';
import AnimatedHeroText from '../components/LandingPage/SplitIntroSection';

const LandingPage = () => {
    const { isDarkMode, toggleTheme } = useTheme();
    const { isAuthenticated } = useNavigate();

    const animatedHeroRef = useRef(null);
    const ctaSectionRef = useRef(null);

    const [showNavbar, setShowNavbar] = useState(false); // ✅ Renamed for clarity

    // ✅ Claude.ai-style scroll trigger
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                // Show navbar when the hero section is completely out of view
                setShowNavbar(!entry.isIntersecting);
            },
            {
                threshold: 0, // Trigger as soon as any part leaves viewport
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

    // Redirect if authenticated
    // useEffect(() => {
    //     if (isAuthenticated) {
    //         navigate('/chat');
    //     }
    // }, [isAuthenticated, navigate]);

    const handleMouseMove = (e) => {
        if (ctaSectionRef.current) {
            const rect = ctaSectionRef.current.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            ctaSectionRef.current.style.setProperty('--mouse-x', `${x}%`);
            ctaSectionRef.current.style.setProperty('--mouse-y', `${y}%`);
        }
    };

    return (
        <div className={`${isDarkMode ? 'dark bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'} font-sans`}>

            {/* ✅ Claude.ai-style Navbar - Only appears after scrolling */}
            <AnimatePresence>
                {showNavbar && (
                    <motion.nav
                        initial={{ y: -100, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -100, opacity: 0 }}
                        transition={{
                            duration: 0.4,
                            ease: [0.25, 0.46, 0.45, 0.94] // Custom easing for smoothness
                        }}
                        className={`fixed top-0 left-0 w-full z-50 py-4 px-6 flex justify-between items-center transition-colors duration-300 ${isDarkMode
                                ? 'bg-gray-900/95 backdrop-blur-md border-b border-gray-700/50'
                                : 'bg-white/95 backdrop-blur-md border-b border-gray-200/50'
                            } shadow-sm`}
                    >
                        <Link to="/" className="flex items-center gap-2 text-2xl font-bold text-purple-600 dark:text-purple-400">
                            <MessageCircleDashed size={28} />
                            <span className="hidden sm:block">collab</span>
                        </Link>

                        <div className="flex items-center gap-4">
                            <button
                                onClick={toggleTheme}
                                className="p-2.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
                                aria-label="Toggle theme"
                            >
                                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                            </button>
                            <Link
                                to="/login"
                                className="px-6 py-2.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white font-semibold transition-all duration-200 shadow-md hover:shadow-lg"
                            >
                                Sign In
                                <ArrowRight size={16} className="inline-block ml-2" />
                            </Link>
                        </div>
                    </motion.nav>
                )}
            </AnimatePresence>

            {/* ✅ Main Content Container */}
            <div className="relative">

                {/* Section 1: Hero/Login Section (Claude.ai equivalent) */}
                <section
                    ref={animatedHeroRef}
                    className="min-h-screen flex items-center justify-center relative"
                >
                    <AnimatedHeroText isDarkMode={isDarkMode} />

                    {/* ✅ Optional: Add a subtle scroll indicator at bottom */}
                    <motion.div
                        className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
                        animate={{ y: [0, 8, 0] }}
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

                {/* Section 2: Main Content (appears after scroll) */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{
                        opacity: showNavbar ? 1 : 0,
                        y: showNavbar ? 0 : 20
                    }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="relative z-10"
                >
                    {/* Meet Collab Section */}
                    <section className={`min-h-screen flex flex-col items-center justify-center text-center px-4 py-20 ${showNavbar ? 'pt-32' : 'pt-20'
                        }`}>
                        <motion.h1
                            className="text-4xl md:text-6xl lg:text-7xl font-bold leading-tight mb-6"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: showNavbar ? 1 : 0, y: showNavbar ? 0 : 30 }}
                            transition={{ duration: 0.8, delay: 0.3 }}
                        >
                            Meet Your AI-Powered{' '}
                            <span className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                                Collab
                            </span>{' '}
                            Partner
                        </motion.h1>

                        <motion.p
                            className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl leading-relaxed"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: showNavbar ? 1 : 0, y: showNavbar ? 0 : 30 }}
                            transition={{ duration: 0.8, delay: 0.5 }}
                        >
                            Experience seamless AI collaboration in group conversations.
                            Smart, contextual, and designed for modern teams.
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: showNavbar ? 1 : 0, y: showNavbar ? 0 : 30 }}
                            transition={{ duration: 0.8, delay: 0.7 }}
                        >
                            <Link
                                to="/login"
                                className="inline-flex items-center px-8 py-4 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 text-white text-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-all duration-300 shadow-xl hover:shadow-2xl transform hover:-translate-y-1"
                            >
                                Get Started
                                <ArrowRight size={20} className="ml-2" />
                            </Link>
                        </motion.div>
                    </section>

                    {/* Additional sections */}
                    <section className="min-h-screen py-20 px-4 flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                        <div className="text-center max-w-4xl">
                            <h2 className="text-4xl font-bold text-gray-800 dark:text-gray-100 mb-6">
                                Why Choose Collab?
                            </h2>
                            <p className="text-xl text-gray-600 dark:text-gray-300">
                                Advanced AI integration that understands context, maintains conversation flow,
                                and enhances team productivity.
                            </p>
                        </div>
                    </section>

                    {/* CTA Section */}
                    <section
                        ref={ctaSectionRef}
                        onMouseMove={handleMouseMove}
                        className="relative min-h-[60vh] flex items-center justify-center overflow-hidden bg-gray-900"
                        style={{
                            '--mouse-x': '50%',
                            '--mouse-y': '50%',
                            background: 'radial-gradient(600px at var(--mouse-x) var(--mouse-y), rgba(147, 51, 234, 0.15) 0%, transparent 80%)'
                        }}
                    >
                        <div className="text-center z-10">
                            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
                                Ready to Transform Your Conversations?
                            </h2>
                            <Link
                                to="/login"
                                className="inline-flex items-center px-8 py-4 rounded-full bg-white text-gray-900 font-semibold hover:bg-gray-100 transition-colors duration-300 shadow-xl"
                            >
                                Start Collaborating
                                <ArrowRight size={20} className="ml-2" />
                            </Link>
                        </div>
                    </section>
                </motion.div>
            </div>
        </div>
    );
};

export default LandingPage;
