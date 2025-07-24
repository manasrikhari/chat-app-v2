import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MessageCircleDashed, Plus, LogOut, Ghost } from 'lucide-react';
import LoadingAnimation from './LoadingAnimation';

const Sidebar = ({ rooms, currentRoomId, onRoomSelect, user, onLogout, onHome, onNewChat, isCollapsed, onToggleCollapse, isDarkMode, sidebarRoomsLoading }) => {
    return (
        <motion.div
            initial={false}
            animate={{ width: isCollapsed ? 64 : 280 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className={`${isDarkMode
                ? 'bg-[#0a0a0a]/10  border-gray-800'
                : 'bg-gray-100 border-gray-200'
                } border-r hidden  md:flex flex-col h-full relative flex-shrink-0 `}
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

            {!isCollapsed ? (
                <>
                    {/* Header with consistent padding */}
                    <div className="flex space-x-2 px-4 py-[13.25px] border-gray-200 dark:border-gray-800 border-b">

                        <button
                            onClick={onHome}
                            className={`w-1/3 flex items-center  space-x-2  py-[6.75px] rounded-lg transition-colors font-medium text-md ${isDarkMode
                                ? ' text-white '
                                : ' text-gray-900 '
                                }`}
                        >
                            <MessageCircleDashed size={28} />
                            <span>collab</span>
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

                        {sidebarRoomsLoading ? <LoadingAnimation mainText={"Loading rooms"} subText={"Getting your rooms"} isDarkMode={isDarkMode}/> : rooms.length > 0 ? (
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
                                    <h2 className={`font-medium text-sm truncate ${isDarkMode ? 'text-white' : 'text-gray-900'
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
                        className={`p-3 rounded-lg transition-colors ${isDarkMode
                            ? 'bg-gray-900 hover:bg-gray-800 text-white'
                            : 'bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 shadow-sm'
                            }`}
                        title="Home"
                    >
                        <MessageCircleDashed size={18} />
                    </button>

                    <button
                        onClick={onNewChat}
                        className={`p-3 rounded-lg transition-colors ${isDarkMode
                            ? 'hover:bg-gray-900 text-gray-300 hover:text-white'
                            : 'hover:bg-gray-200 text-gray-700 hover:text-gray-900'
                            }`}
                        title="New Chat"
                    >
                        <Plus size={18} />
                    </button>

                    <div className="flex-1"></div>

                    {/* Collapsed user avatar */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-gray-800' : 'bg-gray-300'
                        }`}>
                        <span className={`text-sm font-medium ${isDarkMode ? 'text-white' : 'text-gray-700'
                            }`}>
                            {user?.username?.charAt(0).toUpperCase()}
                        </span>
                    </div>
                </div>
            )}
        </motion.div>
    );
};

export default Sidebar;