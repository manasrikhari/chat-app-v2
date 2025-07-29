import React from 'react';
import { MessageCircleDashed } from 'lucide-react';
import { motion } from 'framer-motion';

const TypingIndicator = ({ users, isDarkMode, aiTyping = false }) => {
    // Show AI typing indicator
    if (aiTyping) {
        return (
            <div className="flex gap-2">
                {/* AI Avatar */}
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold shrink-0 mt-1 bg-gradient-to-br from-purple-500 to-indigo-600">
                    <MessageCircleDashed size={16} />
                </motion.div>
                {/* Typing dots animation */}
                <div className="flex items-center space-x-[2px] h-6 pt-6">
                    {[0, 1, 2].map((i) => (
                        <motion.div
                            /* size + colour */
                            className={`w-2 h-2 rounded-full ${isDarkMode ? "bg-[#cadbc5]" : "bg-[#415947]"
                                }`}
                            /* smooth vertical bounce & fade */
                            animate={{ y: [0, -6, 0], opacity: [0.3, 1, 0.3] }}
                            transition={{
                                duration: 1.1,        // overall cycle time
                                ease: "easeInOut",    // gentle easing curve
                                repeat: Infinity,
                                delay: i * 0.18       // slight stagger gives the wave effect
                            }}
                            key={i}
                        />
                    ))}
                </div>
            </div>
        );
    }

    // Show user typing indicators
    if (!users || users.length === 0) return null;

    return (
        <div className="flex gap-2">
            {/* Avatar for the typing user */}
            <div className="w-8 h-8 uppercase rounded-full flex items-center justify-center text-white text-sm font-medium shrink-0  bg-gradient-to-br from-gray-500 to-gray-600">
                {users[0].username[0].toUpperCase()}
            </div>
            {/* Typing dots animation */}
            <div className="flex items-center space-x-[2px] h-6 pt-3">
                {[0, 1, 2].map((i) => (
                    <motion.div
                        /* size + colour */
                        className={`w-2 h-2 rounded-full ${isDarkMode ? "bg-[#cadbc5]" : "bg-[#415947]"
                            }`}
                        /* smooth vertical bounce & fade */
                        animate={{ y: [0, -6, 0], opacity: [0.3, 1, 0.3] }}
                        transition={{
                            duration: 1.1,        // overall cycle time
                            ease: "easeInOut",    // gentle easing curve
                            repeat: Infinity,
                            delay: i * 0.18       // slight stagger gives the wave effect
                        }}
                        key={i}
                    />
                ))}
            </div>
        </div>
    );
};

export default TypingIndicator;
