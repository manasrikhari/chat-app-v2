import { Sparkles, Share, MessageCircleDashed, Lightbulb } from 'lucide-react';
import { motion } from 'framer-motion';
import { memo, useState } from 'react';
import FeatureModal from './FeatureModal';


const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 17) return "Good afternoon";
    if (hour >= 17 && hour < 21) return "Good evening";
    return "What's on your mind";
};

const WelcomeScreen = memo(({ user, isDarkMode, onToggleAI, aiMode, onShareChat }) => {
        const [showFeatures, setShowFeatures] = useState(false);
    
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="lowercase flex flex-1 justify-center items-center p-4 md:p-8 overflow-y-auto scrollbar-thin"
        >
            <div className="mx-auto w-full max-w-2xl text-center">
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                    className="mb-6"
                >
                    <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-gray-800' : 'bg-gray-200'
                        }`}>
                        <MessageCircleDashed size={28} className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                            }`} />
                    </div>

                    <h1 className={`text-2xl md:text-3xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'
                        }`}>
                        {getGreeting()}, {user?.username?.split(' ')[0]}!
                    </h1>

                    <p className={`text-base md:text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                        Start chatting with your friends or enable {<span className='uppercase'>AI</span>} mode to chat with collab
                    </p>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.5 }}
                    className="flex flex-col mb-6 gap-4"
                >
                    <div className='flex gap-2 md:gap-6'>
                        {/* ✅ Share Card - Modified text for virtual room */}
                        <div
                            data-tour-id="welcome-share-button"
                            className={`p-4 md:p-8 select-none border transition-all duration-200 cursor-pointer ${isDarkMode
                                ? 'bg-gray-950 border-gray-800 hover:border-gray-700'
                                : 'bg-white border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-md'
                                }`}
                            onClick={onShareChat}
                        >
                            <div className={`w-10 h-10 mx-auto mb-3 rounded-lg flex items-center justify-center ${isDarkMode ? 'bg-blue-900/20' : 'bg-blue-50'
                                }`}>
                                <Share size={20} className={`${isDarkMode ? 'text-blue-400' : 'text-blue-600'
                                    }`} />
                            </div>
                            <h3 className={`text-base md:text-lg font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'
                                }`}>
                                Share Room
                            </h3>
                            <p className={`text-xs md:text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                }`}>
                                Click to share your room link with friends for collaboration.
                            </p>
                        </div>

                        {/* AI Assistant Card - existing */}
                        <div
                            data-tour-id="welcome-collab-button"
                            className={`p-4 md:p-8 select-none border transition-all duration-200 cursor-pointer ${aiMode
                                ? isDarkMode
                                    ? 'bg-green-900/20 border-green-800 hover:border-green-700'
                                    : 'bg-green-50 border-green-200 hover:border-green-300'
                                : isDarkMode
                                    ? 'bg-gray-950 border-gray-800 hover:border-gray-700'
                                    : 'bg-white border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-md'
                                }`} onClick={onToggleAI}>
                            <div className={`w-10 h-10 mx-auto mb-3 rounded-lg flex items-center justify-center ${aiMode
                                ? isDarkMode ? 'bg-green-900/40' : 'bg-green-100'
                                : isDarkMode ? 'bg-green-900/20' : 'bg-green-50'
                                }`}>
                                <Sparkles size={20} className={`${aiMode
                                    ? isDarkMode ? 'text-green-300' : 'text-green-700'
                                    : isDarkMode ? 'text-green-400' : 'text-green-600'
                                    }`} />
                            </div>
                            <h3 className={`text-base md:text-lg font-semibold mb-2 ${aiMode
                                ? isDarkMode ? 'text-green-300' : 'text-green-800'
                                : isDarkMode ? 'text-white' : 'text-gray-900'
                                }`}>
                                Ask collab {aiMode && '✓'}
                            </h3>
                            <p className={`text-xs md:text-sm ${aiMode
                                ? isDarkMode ? 'text-green-400' : 'text-green-700'
                                : isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                }`}>

                                pick {<span className='capitalize'>Spark</span>} or {<span className='capitalize'>Titan</span>} using the icons below the message box.
                            </p>
                        </div>
                    </div>
                    <div className='flex items-center justify-center gap-2 dark:text-gray-400 text-gray-600 text-sm'>
                        <span className='text-gray-700 dark:text-gray-200'><Lightbulb size={18} /></span>
                        <span>How it works? Click <span
                            onClick={() => setShowFeatures(true)}
                            className='underline font-semibold cursor-pointer'>
                            here</span></span>
                    </div>
                </motion.div>

            </div>
                    <FeatureModal isOpen={showFeatures} onClose={() => setShowFeatures(false)} />
        </motion.div>
    );
});

export default WelcomeScreen;