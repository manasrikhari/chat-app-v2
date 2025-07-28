import { useState, memo } from "react";
import { motion, useMotionValue } from "framer-motion";
import { MoreVertical } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import ContextMenu from "./ContextMenu";

const MessageBubble = memo(({ msg, user, isDarkMode, markdownComponents, formatTimestamp, onShare, onReply }) => {
    const isCurrentUser = msg.userId === user?.id && !msg.isAI && !msg.isSystem;
    const isAI = msg.isAI;
    const isSystem = msg.isSystem;

    const [contextMenu, setContextMenu] = useState({ isOpen: false, position: { x: 0, y: 0 } });
    const [copied, setCopied] = useState(false);

    const x = useMotionValue(0);

    // --- MODIFICATION 1: Detect if the device is likely mobile ---
    // This helps apply different logic for touch vs. mouse interfaces.
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

    const handleDragEnd = (event, info) => {
        // --- MODIFICATION 2: Trigger reply ONLY on mobile after a swipe ---
        if (isMobile && (info.offset.x > 60 || info.offset.x < -90)) {
            onReply(msg);
        }
        // --- MODIFICATION 3: Reset the bubble's position after drag ---
        x.set(0);
    };

    // --- MODIFICATION 4: New handler for desktop click-to-reply ---
    const handleBubbleClick = (e) => {
        // Check if it's not mobile and the click is on the bubble's empty space
        if (!isMobile && e.target === e.currentTarget) {
            onReply(msg);
        }
    };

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

    const avatarLetter = isAI ? 'A' : (isSystem ? 'S' : (user?.email ? user.email[0].toUpperCase() : '?'));

    return (
        <div
            className={`flex items-start gap-3 my-2 ${isCurrentUser ? 'justify-end' : ''}`}
            // --- MODIFICATION 5: Attach the new click handler for desktop ---
            onClick={handleBubbleClick}
        >
            {/* ... (avatar rendering logic remains the same) ... */}

            <motion.div
                className={`relative max-w-[80%] md:max-w-[70%] rounded-2xl px-4 py-2.5 ${isCurrentUser ? 'bg-indigo-500 text-white rounded-br-lg' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-lg'
                    }`}
                style={{ x }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={handleDragEnd}
                onContextMenu={handleContextMenu}
            >
                <div className="flex flex-col">
                    <span className="text-xs font-semibold mb-1">
                        {isAI ? 'AI' : (isSystem ? 'System' : (isCurrentUser ? 'You' : msg.senderName || 'Anonymous'))}
                    </span>

                    {/* --- MODIFICATION 6: Wrapper with responsive pointer-events --- */}
                    {/* This makes the text content "transparent" to touches on mobile, */}
                    {/* but allows text selection on desktop. */}
                    <div className="pointer-events-none md:pointer-events-auto">
                        <ReactMarkdown components={markdownComponents}>
                            {msg.text}
                        </ReactMarkdown>
                    </div>

                    <div className="flex justify-end items-center mt-1">
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            {formatTimestamp(msg.timestamp)}
                        </span>
                    </div>
                </div>

                <MoreVertical
                    className="absolute top-2 right-2 h-4 w-4 text-gray-400 cursor-pointer"
                    onClick={handleContextMenu}
                />
            </motion.div>

            {contextMenu.isOpen && (
                <ContextMenu
                    position={contextMenu.position}
                    onClose={handleCloseContextMenu}
                    onCopy={handleCopy}
                    onShare={() => { onShare(msg); handleCloseContextMenu(); }}
                    onReply={() => { onReply(msg); handleCloseContextMenu(); }}
                    isCopied={copied}
                />
            )}
        </div>
    );
});

export default MessageBubble;





import { useState, memo } from "react";
// import { motion } from "framer-motion";
import { MessageCircleDashed, MoreVertical, Reply } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import ContextMenu from "./ContextMenu";
import { motion, useMotionValue, useTransform, AnimatePresence } from "framer-motion";

const MessageBubble = memo(({ msg, user, isDarkMode, markdownComponents, formatTimestamp, onShare, onReply }) => {
    const isCurrentUser = msg.userId === user?.id && !msg.isAI && !msg.isSystem;
    const isAI = msg.isAI;
    const isSystem = msg.isSystem;
    const [contextMenu, setContextMenu] = useState({ isOpen: false, position: { x: 0, y: 0 } });
    const [copied, setCopied] = useState(false);

    // ✅ Framer Motion hooks for swipe-to-reply gesture
    const x = useMotionValue(0);
    // const replyIconOpacity = useTransform(x, [0, 50], [0, 1]);
    // const replyIconScale = useTransform(x, [0, 50], [0.5, 1]);

    const handleDragEnd = (event, info) => {
        // Trigger reply if swiped far enough
        if (info.offset.x > 60 || info.offset.x < -90) {
            onReply(msg);
        }
    };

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

    const avatarLetter = isAI
        ? <MessageCircleDashed size={16} />
        : (msg.user && msg.user.length > 0 ? msg.user[0].toUpperCase() : "?");

    if (isSystem) {
        return (
            <div className="flex justify-center my-4">
                <div className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-4 py-2 rounded-full text-sm">
                    {msg.text}
                </div>
            </div>
        );
    }

    return (
        <>
            <div className={`flex gap-2 group relative ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-2`}>

                {/* <AnimatePresence>
                    {x.get() > 15 && (
                        <motion.div
                            className=" text-gray-400 dark:text-gray-500"
                            style={{ opacity: replyIconOpacity, scale: replyIconScale }}
                        >
                            <Reply size={20} />
                        </motion.div>
                    )}
                </AnimatePresence> */}

                <motion.div
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    onDragEnd={handleDragEnd}
                    className="z-10 w-full gap-2 flex justify-start"
                    // style={{ x }}
                    style={{
                        x,
                        maxWidth: 'calc(100% - 4rem)', // Prevent bubble from taking full width on drag
                        justifyContent: isCurrentUser ? 'flex-end' : 'flex-start',
                    }}
                >

                    {/* Show avatar and name only for AI and other users */}
                    {(!isCurrentUser && !isSystem) && (
                        <div className={`text-sm uppercase font-medium
            w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 mt-1
            ${isAI
                                ? 'bg-gradient-to-br from-purple-500 to-indigo-600'
                                : 'bg-gradient-to-br from-gray-500 to-gray-600'
                            }
          `}>
                            {avatarLetter}
                        </div>
                    )}



                    {/* Reply button for current user, left side of bubble, visible only on hover */}
                    {isCurrentUser && (
                        <button
                            onClick={() => onReply && onReply(msg)}
                            className="opacity-0 group-hover:opacity-70 hover:opacity-100 transition-opacity p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                            style={{ alignSelf: "center" }}
                        >
                            <Reply size={18} className="text-black dark:text-white" />
                        </button>
                    )}

                    {/* Message bubble with updated colors but same size */}
                    <div
                        id={msg.id}
                        onContextMenu={handleContextMenu}
                        className={`
            relative max-w-xs sm:max-w-md lg:max-w-lg xl:max-w-xl px-2 py-2 rounded-md shadow-sm min-w-0 group
            ${isCurrentUser
                                ? 'bg-blue-500 dark:bg-blue-700 text-white'
                                : isAI
                                    ? 'bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/30 dark:to-indigo-900/30 border border-purple-200 dark:border-purple-700 text-gray-800 dark:text-gray-200'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                            }
          `}
                    >
                        {/* Sender name inside bubble only for AI and other users */}
                        {(!isCurrentUser && !isSystem) && (
                            <div className={`
              text-xs font-semibold mb-1
              ${isAI
                                    ? 'text-purple-600 dark:text-purple-400'
                                    : 'text-gray-600 dark:text-gray-400'
                                }
            `}>
                                {isAI ? 'collab' : msg.user}
                            </div>
                        )}

                        {/* Reply snippet if present */}
                        {msg.replyTo && (
                            <div
                                className={`
                border-l-4 p-2 mb-1 rounded cursor-pointer font-normal text-xs
                ${isCurrentUser
                                        ? 'bg-gray-50 dark:bg-opacity-10 border-blue-300 dark:border-gray-400'
                                        : isAI
                                            ? 'bg-purple-100 dark:bg-purple-900/40 border-purple-400 dark:border-purple-500'
                                            : 'bg-gray-200 dark:bg-gray-600 border-gray-400 dark:border-gray-500'
                                    }
              `}
                                onClick={() => {
                                    const el = document.getElementById(msg.replyTo.id);
                                    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                                }}
                            >
                                <div className={`
                font-semibold text-xs
                ${isCurrentUser
                                        ? 'text-blue-500 dark:text-gray-300'
                                        : isAI
                                            ? 'text-purple-700 dark:text-purple-300'
                                            : 'text-gray-700 dark:text-gray-300'
                                    }
              `}>
                                    {msg.replyTo.authorId === user.id
                                        ? "You"
                                        : msg.replyTo.isAI
                                            ? "collab"
                                            : (msg.replyTo.author?.username || msg.replyTo.user || "Unknown User")}
                                </div>
                                <div className={`
                truncate
                ${isCurrentUser
                                        ? 'text-[#595e56] dark:text-[#cbdcdb]'
                                        : isAI
                                            ? 'text-purple-800 dark:text-purple-200'
                                            : 'text-gray-800 dark:text-gray-200'
                                    }
              `}>
                                    {msg.replyTo.content.slice(0, 50)}{msg.replyTo.content.length > 50 ? "..." : ""}
                                </div>
                            </div>
                        )}

                        {/* Message content */}
                        <div className="break-words text-sm overflow-x-auto">
                            {isAI ? (
                                <ReactMarkdown components=
                                    {{
                                        ...markdownComponents,
                                        p: ({ children }) => (
                                            <p className="mb-4 last:mb-0 leading-relaxed text-gray-800 dark:text-gray-200">
                                                {children}
                                            </p>
                                        ),
                                        ul: ({ children }) => (
                                            <ul className="mb-4 ml-6 space-y-2 list-disc text-gray-800 dark:text-gray-200">
                                                {children}
                                            </ul>
                                        ),
                                        ol: ({ children }) => (
                                            <ol className="mb-4 ml-6 space-y-2 list-decimal text-gray-800 dark:text-gray-200">
                                                {children}
                                            </ol>
                                        ),
                                        li: ({ children }) => (
                                            <li className="leading-relaxed text-gray-800 dark:text-gray-200">
                                                {children}
                                            </li>
                                        ),
                                        h1: ({ children }) => (
                                            <h1 className="text-xl font-bold mb-4 mt-6 first:mt-0 text-purple-700 dark:text-purple-300 border-b border-purple-200 dark:border-purple-600 pb-2">
                                                {children}
                                            </h1>
                                        ),
                                        h2: ({ children }) => (
                                            <h2 className="text-lg font-semibold mb-3 mt-5 first:mt-0 text-purple-700 dark:text-purple-300">
                                                {children}
                                            </h2>
                                        ),
                                        h3: ({ children }) => (
                                            <h3 className="text-base font-semibold mb-2 mt-4 first:mt-0 text-purple-700 dark:text-purple-300">
                                                {children}
                                            </h3>
                                        ),
                                        strong: ({ children }) => (
                                            <strong className="font-semibold text-purple-800 dark:text-purple-200">
                                                {children}
                                            </strong>
                                        ),
                                        em: ({ children }) => (
                                            <em className="italic text-purple-700 dark:text-purple-300">
                                                {children}
                                            </em>
                                        ),
                                        blockquote: ({ children }) => (
                                            <blockquote className="border-l-4 border-purple-300 dark:border-purple-600 pl-4 my-4 italic text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-900/20 py-3 rounded-r">
                                                {children}
                                            </blockquote>
                                        ),
                                        hr: () => (
                                            <hr className="my-6 border-purple-200 dark:border-purple-700" />
                                        ),
                                        table: ({ children }) => (
                                            <div className="overflow-x-auto my-4">
                                                <table className="min-w-full divide-y divide-purple-200 dark:divide-purple-700 border border-purple-200 dark:border-purple-700 rounded-lg">
                                                    {children}
                                                </table>
                                            </div>
                                        ),
                                        thead: ({ children }) => (
                                            <thead className="bg-purple-50 dark:bg-purple-900/30">
                                                {children}
                                            </thead>
                                        ),
                                        th: ({ children }) => (
                                            <th className="px-4 py-2 text-left text-xs font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wider">
                                                {children}
                                            </th>
                                        ),
                                        td: ({ children }) => (
                                            <td className="px-4 py-2 text-sm text-gray-800 dark:text-gray-200 border-t border-purple-200 dark:border-purple-700">
                                                {children}
                                            </td>
                                        )
                                    }}>
                                    {msg.text}
                                </ReactMarkdown>
                            ) : (
                                <div className="whitespace-pre-wrap pr-4">
                                    {msg.text}
                                </div>
                            )}
                        </div>

                        {/* Timestamp */}
                        <div className={`
            text-xs text-right mt-1
            ${isCurrentUser
                                ? 'text-gray-200 dark:text-[#cbdcdb]'
                                : 'text-[#595e56] dark:text-[#cbdcdb]'
                            }
          `}>
                            {formatTimestamp(msg.timestamp)}
                        </div>

                        {/* Context menu button (hover only) */}
                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                const rect = e.currentTarget.getBoundingClientRect();
                                setContextMenu({
                                    isOpen: true,
                                    position: { x: rect.right - 100, y: rect.top }
                                });
                            }}
                            className="absolute top-1 right-1 opacity-0 md:group-hover:opacity-70 hover:opacity-100 p-1 rounded transition-opacity hover:bg-black/10"
                        >
                            <MoreVertical size={14} className='text-gray-500' />
                        </button>
                    </div>
                    {/* Reply button for other users and AI, right side of bubble, visible only on hover */}
                    {(!isCurrentUser && !isSystem) && (
                        <button
                            onClick={() => onReply && onReply(msg)}
                            className="opacity-0 group-hover:opacity-70 hover:opacity-100 transition-opacity p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                            style={{ alignSelf: "center" }}
                        >
                            <Reply size={18} className="text-black dark:text-white" />
                        </button>
                    )}
                </motion.div>
            </div>

            {/* Context Menu */}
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
