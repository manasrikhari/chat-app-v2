import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MessageCircleDashed, Plus, LogOut, Ghost, PanelLeftClose, X } from 'lucide-react';
import LoadingAnimation from './LoadingAnimation';
import { memo } from 'react';
import { useEffect } from 'react';
import { useState } from 'react';

const Sidebar = memo(({ rooms, currentRoomId, onRoomSelect, user, onLogout, onHome, onNewChat, isCollapsed, onToggleCollapse, isDarkMode, sidebarRoomsLoading, isMobileOpen, onCloseMobile }) => {
    const [showContent, setShowContent] = useState(!isCollapsed);

    useEffect(() => {
        let timer;
        if (!isCollapsed) {
            timer = setTimeout(() => setShowContent(true), 200); // 200ms delay
        } else {
            setShowContent(false);
        }
        return () => clearTimeout(timer);
    }, [isCollapsed]);
    return (
        <>
            {isMobileOpen && (
                <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '-100%' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    className="lowercase fixed inset-0 z-[100] md:hidden"
                >
                    {/* Overlay */}
                    <div
                        className="absolute inset-0"
                        style={{ transition: 'none' }}
                        onClick={onCloseMobile}
                        aria-label="Close sidebar"
                    />
                    {/* Sidebar Drawer */}
                    <div className={`relative h-full w-72 max-w-[90vw] ${isDarkMode
                        ? 'bg-[#0a0a0a] border-gray-800'
                        : 'bg-gray-100 border-gray-200'} shadow-xl flex flex-col`}
                        style={{ zIndex: 101 }}
                    >

                        {/* Header with consistent padding */}
                        <div className="flex justify-between space-x-2 px-6 py-1 border-gray-200 dark:border-gray-800 border-b">

                            <button
                                onClick={onHome}
                                className={`flex items-center py-[6.75px] rounded-lg transition-colors font-medium text-md ${isDarkMode
                                    ? ' text-white '
                                    : ' text-gray-900 '
                                    }`}
                                title='collab'
                            >
                                <MessageCircleDashed size={28} />
                                {/* <span>collab</span> */}
                            </button>
                            <button
                                onClick={onNewChat && onCloseMobile}
                                className={`flex items-center py-[6.75px] rounded-lg transition-colors font-medium text-md ${isDarkMode
                                    ? ' text-white '
                                    : ' text-gray-600 '
                                    }`}
                                    title='New chat'
                                aria-label="New chat"
                            >
                                <Plus size={20} />
                            </button>

                            {/* <div className="p-3">
                    </div> */}
                        </div>

                        {/* Navigation with consistent padding */}

                        {/* Rooms List with proper spacing */}
                        <div className="flex-1 px-3 pb-3 overflow-y-auto scrollbar-thin">
                            <div className="my-3">
                                <h3 className={`text-lg font-semibold mb-2 px-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                    }`}>
                                    Recent Conversations
                                </h3>
                            </div>

                            {sidebarRoomsLoading ? <LoadingAnimation mainText={"Loading rooms"} subText={"Getting your rooms"} isDarkMode={isDarkMode} /> : rooms.length > 0 ? (
                                <div className="space-y-1">
                                    {rooms.map((room) => (
                                        <div
                                            key={room.id}
                                            onClick={() => onRoomSelect(room.id)}
                                            className={`flex justify-between items-center w-full text-left px-3 py-2.5 select-none transition-all duration-200 group relative cursor-pointer ${currentRoomId === room.id
                                                ? isDarkMode
                                                    ? 'bg-gray-800 text-white border border-gray-700'
                                                    : 'bg-white text-gray-900 shadow-sm border border-gray-300'
                                                : isDarkMode
                                                    ? 'hover:bg-gray-900 text-gray-300 hover:text-white'
                                                    : 'hover:bg-gray-200/70 text-gray-700 hover:text-gray-900'
                                                }`}
                                        >
                                            <div className="font-medium text-sm truncate">
                                                {room.name}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="px-3">
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-500' : 'text-gray-500'
                                        }`}>
                                        <span>It's a little empty out here</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* User Info & Logout with consistent padding */}
                        <div className={`px-4 border-t ${isDarkMode ? 'border-gray-800' : 'border-gray-200'}`}>
                            <div className="py-3 flex justify-between items-center space-x-3">
                                {/* User Info Section */}
                                <div className="flex flex-1 items-center space-x-3 min-w-0">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-gray-800' : 'bg-gray-300'
                                        }`}>
                                        <span className={`text-sm uppercase font-medium ${isDarkMode ? 'text-white' : 'text-gray-700'
                                            }`}>
                                            {user?.username?.charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h2 className={`capitalize font-medium text-sm truncate ${isDarkMode ? 'text-white' : 'text-gray-900'
                                            }`}>
                                            {user?.username}
                                        </h2>
                                        <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                            }`}>
                                            Online
                                        </p>
                                    </div>
                                </div>

                                {/* Logout Button */}
                                <button
                                    onClick={onLogout}
                                    className="flex justify-center items-center bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 rounded-lg w-8 h-8 text-red-600 dark:text-red-400 transition-colors"
                                    title="Logout"
                                >
                                    <LogOut size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
            <motion.div
                initial={false}
                animate={{
                    width: isCollapsed ? 64 : 280,
                    // opacity: isCollapsed ? 0.5 : 1,
                    // scale: isCollapsed ? 0.98 : 1,
                }}
                transition={{
                    width: { duration: 0.3, ease: "easeInOut" },
                    opacity: { duration: 0.4, ease: "easeInOut" },
                    // scale: { duration: 2, ease: "easeInOut" },
                }}
                // style={{ overflow: "hidden" }}
                className={`lowercase ${isDarkMode
                    ? 'bg-[#0a0a0a]/10  border-gray-800'
                    : 'bg-gray-100 border-gray-200'
                    } border-r hidden md:flex flex-col h-full relative flex-shrink-0 `}
            >
                {/* Toggle Button */}
                <button
                    onClick={onToggleCollapse}
                    className={`absolute -right-3 top-4 z-10 w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${isDarkMode
                        ? 'bg-gray-950 border-gray-800 text-gray-400 hover:text-gray-200'
                        : 'bg-white border-gray-200 text-gray-600 hover:text-gray-900'
                        }`}
                >
                    {isCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
                </button>

                {showContent ? (
                    <>
                        {/* Header with consistent padding */}
                        <div className="flex justify-between space-x-2 px-4 pr-6 py-[13.25px] border-gray-200 dark:border-gray-800 border-b">

                            <button
                                data-tour-id="new-chat-button"
                                onClick={onHome}
                                className={` flex items-center  space-x-2  py-[6.75px] rounded-lg transition-colors font-medium text-md ${isDarkMode
                                    ? ' text-white '
                                    : ' text-gray-900 '
                                    }`}
                                title='collab'
                            >
                                <MessageCircleDashed size={28} />
                                <span>collab</span>
                            </button>
                            <button
                            onClick={onNewChat}
                            title='New chat'
                            className='px-2 flex items-center text-gray-900 hover:bg-gray-950 hover:text-gray-50 dark:text-gray-50 dark:hover:text-gray-950 dark:hover:bg-gray-50'><Plus /></button>

                            {/* <div className="p-3">
                    </div> */}
                        </div>

                        {/* Navigation with consistent padding */}

                        {/* Rooms List with proper spacing */}
                        <div
                            data-tour-id="recent-conversations"
                            className="flex-1 px-3 pb-3 overflow-y-auto scrollbar-thin">
                            <div
                                className="my-3"

                            >
                                <h3 className={`text-lg font-semibold mb-2 px-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                    }`}>
                                    Recent Conversations
                                </h3>
                            </div>

                            {sidebarRoomsLoading ? <LoadingAnimation mainText={"Loading rooms"} subText={"Getting your rooms"} isDarkMode={isDarkMode} /> : rooms.length > 0 ? (
                                <div className="space-y-1">
                                    {rooms.map((room) => (
                                        <div
                                            key={room.id}
                                            onClick={() => onRoomSelect(room.id)}
                                            className={`flex justify-between items-center w-full text-left px-3 py-2.5 select-none transition-all duration-200 group relative cursor-pointer ${currentRoomId === room.id
                                                ? isDarkMode
                                                    ? 'bg-gray-800 text-white border border-gray-700'
                                                    : 'bg-white text-gray-900 shadow-sm border border-gray-300'
                                                : isDarkMode
                                                    ? 'hover:bg-gray-900 text-gray-300 hover:text-white'
                                                    : 'hover:bg-gray-200/70 text-gray-700 hover:text-gray-900'
                                                }`}
                                        >
                                            <div className="font-medium text-sm truncate">
                                                {room.name}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="px-3">
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-500' : 'text-gray-500'
                                        }`}>
                                        <span>It's a little empty out here</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* User Info & Logout with consistent padding */}
                        <div className={`pt-[21.50px] py-3 px-4 border-t ${isDarkMode ? 'border-gray-800' : 'border-gray-200'}`}>
                            <div className="flex justify-between items-center space-x-3 mb-3">
                                {/* User Info Section */}
                                <div className="flex flex-1 items-center space-x-3 min-w-0">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-gray-800' : 'bg-gray-300'
                                        }`}>
                                        <span className={`text-sm uppercase font-medium ${isDarkMode ? 'text-white' : 'text-gray-700'
                                            }`}>
                                            {user?.username?.charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h2 className={`capitalize font-medium text-sm truncate ${isDarkMode ? 'text-white' : 'text-gray-900'
                                            }`}>
                                            {user?.username}
                                        </h2>
                                        <p className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                            }`}>
                                            Online
                                        </p>
                                    </div>
                                </div>

                                {/* Logout Button */}
                                <button
                                    onClick={onLogout}
                                    className="flex justify-center items-center bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 rounded-lg w-8 h-8 text-red-600 dark:text-red-400 transition-colors"
                                    title="Logout"
                                >
                                    <LogOut size={16} />
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    // ✅ Collapsed sidebar content with better alignment
                    <div className="flex flex-col items-center space-y-4 py-4 h-full">
                        <button
                            onClick={onHome}
                            className={`p-2.5 transition-colors ${isDarkMode
                                ? 'hover:bg-gray-200 hover:text-gray-900 text-white'
                                : 'hover:bg-gray-200 text-gray-900 hover:shadow-sm'
                                }`}
                            title="collab"
                        >
                            <MessageCircleDashed size={22} />
                        </button>
                        <button
                            onClick={onNewChat}
                            className='text-gray-900 dark:text-gray-200 hover:dark:text-gray-900 p-2.5 hover:bg-gray-200'
                            title='New chat'
                        >
                            <Plus size={20} />
                        </button>

                        <div className="flex-1"></div>

                        {/* Collapsed user avatar */}
                        <div className={`w-10 h-10 uppercase rounded-full flex items-center justify-center ${isDarkMode ? 'bg-gray-800' : 'bg-gray-300'
                            }`}>
                            <span className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-700'
                                }`}>
                                {user?.username?.charAt(0).toUpperCase()}
                            </span>
                        </div>
                    </div>
                )}
            </motion.div>
        </>

    );
});

export default Sidebar;