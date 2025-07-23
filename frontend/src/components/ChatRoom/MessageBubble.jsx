import React, { useState } from "react";
import { motion } from "framer-motion";
import { MoreVertical, MessageCircleDashed } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import ContextMenu from "./ContextMenu";

// ✅ MessageBubble with Better Alignment - Fixed markdown styling
const MessageBubble = React.memo(({ msg, user, isDarkMode, markdownComponents, formatTimestamp, onShare }) => {
    const isCurrentUser = msg.userId === user?.id && !msg.isAI && !msg.isSystem;
    const isAI = msg.isAI;
    const isSystem = msg.isSystem;

    const [contextMenu, setContextMenu] = useState({ isOpen: false, position: { x: 0, y: 0 } });
    const [copied, setCopied] = useState(false);

    const handleContextMenu = (e) => {
        e.preventDefault();
        setContextMenu({
            isOpen: true,
            position: { x: e.clientX, y: e.clientY }
        });
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(msg.text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        setContextMenu({ isOpen: false, position: { x: 0, y: 0 } });
    };

    const handleCloseContextMenu = () => {
        setContextMenu({ isOpen: false, position: { x: 0, y: 0 } });
    };

    if (isSystem) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.4, 0.0, 0.2, 1] }}
                className="flex justify-center my-6"
            >
                <div className="bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-full font-medium text-gray-600 dark:text-gray-400 text-xs">
                    {msg.text}
                </div>
            </motion.div>
        );
    }

    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.4, 0.0, 0.2, 1] }}
                className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-4 group`}
                onContextMenu={handleContextMenu}
            >
                <div className={`max-w-[70%] ${isCurrentUser ? 'ml-16' : 'mr-16'} relative`}>
                    {/* ✅ Username label with consistent spacing */}
                    {!isCurrentUser && !isSystem && (
                        <div className="flex items-center mb-2 px-1">
                            {isAI ?
                                <div className='mr-2 text-gray-600 dark:text-gray-200'>
                                    <MessageCircleDashed size={16} />
                                </div>

                                :
                                <div className={`w-5 h-5 rounded-full uppercase mr-2 flex items-center justify-center ${isDarkMode ? 'bg-gray-800' : 'bg-gray-300'
                                    }`}>
                                    <span className={`text-xs font-medium ${isDarkMode ? 'text-white' : 'text-gray-700'
                                        }`}>
                                        {(msg.user).charAt(0).toUpperCase()}
                                    </span>
                                </div>}

                            <span className="font-medium text-gray-500 dark:text-gray-400 text-xs">
                                {isAI ? 'collab' : msg.user}
                            </span>
                        </div>
                    )}

                    {/* ✅ Message bubble with consistent styling */}
                    <div className={`relative px-3 py-1.5 rounded-lg transition-all duration-200 cursor-pointer ${isCurrentUser
                        ? isDarkMode
                            ? 'bg-blue-800 hover:bg-blue-700 text-white rounded-br-md shadow-sm'
                            : 'bg-blue-500 hover:bg-blue-600 text-white rounded-br-md shadow-sm'
                        : isAI
                            ? msg.isError
                                ? 'bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 text-red-800 dark:text-red-200 rounded-bl-md shadow-sm border border-red-200 dark:border-red-800'
                                : isDarkMode
                                    ? 'bg-[#134d38] hover:bg-green-900/90 text-green-400 rounded-bl-md shadow-sm border border-gray-800'
                                    : 'bg-green-100 hover:bg-green-200 text-green-900 rounded-bl-md shadow-sm border border-green-200'
                            : isDarkMode
                                ? 'bg-gray-700/50 hover:bg-gray-700/80 text-gray-100 rounded-bl-md shadow-sm border border-gray-800'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-bl-md shadow-sm'
                        }`}>



                        {/* ✅ Context menu button */}
                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                const rect = e.currentTarget.getBoundingClientRect();
                                setContextMenu({
                                    isOpen: true,
                                    position: { x: rect.right - 100, y: rect.top }
                                });
                            }}
                            className="top-2 right-2 absolute hover:bg-black/10 opacity-0 hover:opacity-100 group-hover:opacity-70 p-1 rounded transition-opacity"
                        >
                            <MoreVertical size={12} />
                        </button>

                        {/* ✅ Message content with custom markdown styling */}
                        <div className="pr-6 text-sm leading-relaxed">
                            {isAI ? (
                                <div className={`markdown-content ${isDarkMode ? 'dark' : 'light'
                                    }`}>
                                    <ReactMarkdown components={markdownComponents}>
                                        {msg.text}
                                    </ReactMarkdown>
                                </div>
                            ) : (
                                <span className="whitespace-pre-wrap">{msg.text}</span>
                            )}
                        </div>

                        {/* ✅ Timestamp with better positioning */}
                        <div className="flex justify-end opacity-60 mt-2 text-xs">
                            <span className={`${isCurrentUser
                                ? isDarkMode ? 'text-gray-300' : 'text-blue-100'
                                : 'text-gray-500 dark:text-gray-400'
                                }`}>
                                {copied && <span className="mr-2 text-black dark:text-white">Copied!</span>}
                                {formatTimestamp(msg.timestamp)}
                            </span>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* ✅ Context Menu */}
            <ContextMenu
                isOpen={contextMenu.isOpen}
                position={contextMenu.position}
                onClose={handleCloseContextMenu}
                onCopy={handleCopy}
                onShare={() => onShare(msg)}
            />
        </>
    );
});

export default MessageBubble;