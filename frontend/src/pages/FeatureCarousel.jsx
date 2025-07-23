import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Bot, MessageSquare, BookOpen, Zap, Brain } from 'lucide-react';
const FeatureCarousel = () => {
    const [currentSlide, setCurrentSlide] = useState(0);

    const features = [
        {
            icon: <Users size={48} className="text-blue-400" />,
            title: "Study Together",
            description: "Collaborate with your study group in real-time. Share ideas, discuss concepts, and learn together.",
            screenshot: "/screenshots/group-chat.png",
            highlight: "Perfect for group projects"
        },
        {
            icon: <Bot size={48} className="text-green-400" />,
            title: "AI Assistant",
            description: "Get instant help from AI while discussing with your team. Ask questions, get explanations, solve problems.",
            screenshot: "/screenshots/ai-response.png",
            highlight: "Smart AI responses"
        },
        {
            icon: <Brain size={48} className="text-purple-400" />,
            title: "Smart Conversations",
            description: "Your chats automatically get meaningful names based on your discussions. No more 'New Chat' confusion.",
            screenshot: "/screenshots/smart-naming.png",
            highlight: "Auto-generated titles"
        },
        {
            icon: <BookOpen size={48} className="text-orange-400" />,
            title: "Research Made Easy",
            description: "Perfect for academic research, homework help, and exam preparation. Built specifically for students.",
            screenshot: "/screenshots/research-mode.png",
            highlight: "Academic focused"
        },
        {
            icon: <Zap size={48} className="text-yellow-400" />,
            title: "Real-time Sync",
            description: "See who's typing, get instant responses, and stay synchronized with your team members.",
            screenshot: "/screenshots/realtime-features.png",
            highlight: "Lightning fast"
        }
    ];

    // Auto-rotate slides
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % features.length);
        }, 5000); // 5 seconds per slide

        return () => clearInterval(timer);
    }, [features.length]);

    const currentFeature = features[currentSlide];

    return (
        <div className="w-full max-w-lg mx-auto">
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentSlide}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.6, ease: [0.4, 0.0, 0.2, 1] }}
                    className="text-center"
                >
                    {/* Feature Icon */}
                    <motion.div
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="mb-6 flex justify-center"
                    >
                        {currentFeature.icon}
                    </motion.div>

                    {/* Feature Title */}
                    <motion.h3
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                        className="text-3xl font-bold text-white mb-4"
                    >
                        {currentFeature.title}
                    </motion.h3>

                    {/* Feature Description */}
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5, delay: 0.4 }}
                        className="text-lg text-white/90 mb-6 leading-relaxed"
                    >
                        {currentFeature.description}
                    </motion.p>

                    {/* Highlight Badge */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.5 }}
                        className="inline-flex items-center px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm border border-white/20 text-white/90 text-sm font-medium mb-8"
                    >
                        ✨ {currentFeature.highlight}
                    </motion.div>

                    {/* Screenshot Mockup */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6, delay: 0.6 }}
                        className="relative"
                    >
                        <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/20 shadow-2xl">
                            <div className="bg-white rounded-xl shadow-2xl overflow-hidden">
                                {/* Browser-like header */}
                                <div className="bg-gray-100 px-4 py-2 flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                                    <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                                    <div className="ml-4 text-xs text-gray-500">collab.ai</div>
                                </div>

                                {/* Screenshot placeholder */}
                                <div className="h-48 bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
                                    <div className="text-center">
                                        <img src={currentFeature.screenshot} alt="" srcset="" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            </AnimatePresence>

            {/* Navigation Dots */}
            <div className="flex justify-center mt-8 space-x-2">
                {features.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => setCurrentSlide(index)}
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${index === currentSlide
                                ? 'bg-white w-6'
                                : 'bg-white/40 hover:bg-white/60'
                            }`}
                    />
                ))}
            </div>

            {/* Progress Bar */}
            <div className="mt-4 relative">
                <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-white rounded-full"
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 5, ease: "linear" }}
                        key={currentSlide}
                    />
                </div>
            </div>
        </div>
    );
};

export default FeatureCarousel;