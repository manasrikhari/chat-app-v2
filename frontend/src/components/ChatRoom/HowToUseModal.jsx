import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Bot, AtSign, MessageSquareQuote, MousePointerClick, MoveRight, ListChecks } from 'lucide-react';

const FeatureItem = ({ icon, title, description }) => (
    <div className="flex items-start gap-4">
        <div className="flex-shrink-0 mt-1 text-purple-500 dark:text-purple-400">
            {icon}
        </div>
        <div>
            <h4 className="font-semibold text-gray-800 dark:text-gray-100">{title}</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{description}</p>
        </div>
    </div>
);

const HowToUseModal = ({ isOpen, onClose, isDarkMode }) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className={`w-full max-w-2xl rounded-xl shadow-2xl border ${isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'}`}
                        onClick={(e) => e.stopPropagation()} // Prevent modal from closing when clicking inside
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-purple-900/50' : 'bg-purple-100'}`}>
                                    <ListChecks size={24} className="text-purple-600 dark:text-purple-400" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                    How to Use Collab
                                </h3>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                                aria-label="Close modal"
                            >
                                <X size={20} className="text-gray-500 dark:text-gray-400" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-6 max-h-[70vh] overflow-y-auto scrollbar-thin">
                            <div className="space-y-6">
                                <FeatureItem
                                    icon={<Sparkles size={24} />}
                                    title="Meet Your AI Assistants"
                                    description="Choose between 'Scout' for creative, human-like chats and 'Architect' for logical, code-focused tasks using the model selector in the input bar."
                                />
                                <FeatureItem
                                    icon={<AtSign size={24} />}
                                    title="Controlling the AI"
                                    description="Toggle 'Collab Mode' to have the AI respond to every message. Mention @ai or @collab to get a response anytime, even with Collab Mode off."
                                />
                                <FeatureItem
                                    icon={<MessageSquareQuote size={24} />}
                                    title="Smart AI Replies"
                                    description="In a group chat with Collab Mode on, the AI won't interrupt if you reply to another person. Mention @ai in your reply to bring it back into the conversation."
                                />
                                <FeatureItem
                                    icon={<MoveRight size={24} />}
                                    title="Swipe to Reply (Mobile)"
                                    description="On mobile devices, simply swipe any message to the right to quickly reply to it, just like in your favorite messaging apps."
                                />
                                <FeatureItem
                                    icon={<MousePointerClick size={24} />}
                                    title="Hover to Reply (Desktop)"
                                    description="On desktop, a reply button will appear as you hover over a message. Click it to set your reply context instantly."
                                />
                                <FeatureItem
                                    icon={<Bot size={24} />}
                                    title="Automatic Chat Titles"
                                    description="When you start a new conversation, the AI will automatically create a relevant title based on your first message."
                                />
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-gray-200 dark:border-gray-700 text-right">
                            <button
                                onClick={onClose}
                                className={`px-5 py-2 rounded-lg font-semibold transition-colors ${isDarkMode ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800'}`}
                            >
                                Got it!
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default HowToUseModal;
