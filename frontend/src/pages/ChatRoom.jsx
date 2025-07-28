import { useEffect, useState, useRef, useCallback, memo, useMemo } from 'react';
import { useParams, useNavigate, redirect } from 'react-router-dom';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from "../config/api"
import {
    Sun,
    Moon,
    Users,
    Share,
    ArrowUp,
    MessageCircleDashed,
    Sparkles,
    BrainCircuit,
    ChartNoAxesGantt,
    Lightbulb,
} from 'lucide-react';
import CodeBlock from '../components/ChatRoom/CodeBlock';
import WelcomeScreen from '../components/ChatRoom/WelcomeScreen';
import Toast from '../components/ChatRoom/Toast';
import Sidebar from '../components/ChatRoom/Sidebar';
import MessageBubble from '../components/ChatRoom/MessageBubble';
import ToggleSwitch from '../components/ChatRoom/ToggleSwitch';
import LoadingAnimation from '../components/ChatRoom/LoadingAnimation';
import TypingIndicator from '../components/ChatRoom/TypingIndicator';
import ChatNotFound from '../components/ChatRoom/ChatNotFound';
import { useTheme } from '../context/ThemeContext';
import FeatureModal from '../components/ChatRoom/FeatureModal';


// ✅ Add Geist font
const fontStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap');
`;

// Inject font
if (typeof document !== 'undefined') {
    const fontElement = document.createElement('style');
    fontElement.textContent = fontStyle;
    document.head.appendChild(fontElement);
}



const ChatRoom = () => {
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);
    const appContainerRef = useRef(null);
    const { roomId } = useParams();
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [sidebarRoomsLoading, setSidebarRoomsLoading] = useState(false);

    // ✅ Virtual room state
    const [isVirtualRoom, setIsVirtualRoom] = useState(!roomId);
    const [actualRoomId, setActualRoomId] = useState(roomId);
    const [roomCreating, setRoomCreating] = useState(false);

    const [aiTyping, setAiTyping] = useState(false);

    // ✅ Set initial loading state based on roomId
    const [isRoomLoading, setIsRoomLoading] = useState(!!roomId); // ✅ True if roomId exists (page refresh)
    const [loadingState, setLoadingState] = useState(roomId ? 'loading' : 'idle'); // ✅ Set initial state properly

    // ✅ State management
    const [messages, setMessages] = useState([]);
    const [replyTo, setReplyTo] = useState(null);
    const [input, setInput] = useState('');
    const [socket, setSocket] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState('Connecting...');
    const [streamingMessage, setStreamingMessage] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [roomInfo, setRoomInfo] = useState(null);
    const [aiMode, setAiMode] = useState(false);
    const [rooms, setRooms] = useState([]);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [toast, setToast] = useState({ message: '', isVisible: false });
    const [typingUsers, setTypingUsers] = useState([]);
    const [availableModels, setAvailableModels] = useState([]);
    const [currentModel, setCurrentModel] = useState('llama-4-scout'); // Default to llama-4
    const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [roomError, setRoomError] = useState(null); // ✅ Add new state for room errors
    const [showFeatures, setShowFeatures] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState([]); // ✅ NEW: To store the list of users
    const [showUserList, setShowUserList] = useState(false); // ✅ NEW: To toggle the popup visibility

    const { isDarkMode, toggleTheme } = useTheme();
    // const [isDarkMode, setIsDarkMode] = useState(false);
    // const toggleTheme = useCallback(() => {
    //     setIsDarkMode(prev => !prev);
    // }, []);

    const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';


    useEffect(() => {
        const appContainer = appContainerRef.current;
        if (!appContainer) return;

        if (window.visualViewport) {
            const handleVisualViewportResize = () => {
                // Set the container's height to the exact visible height
                appContainer.style.height = `${window.visualViewport.height}px`;

                // Optional but highly recommended for UX: scroll the focused input into view
                const activeElement = document.activeElement;
                if (activeElement && (activeElement === textareaRef.current)) { // Check if the textarea is the active element
                    activeElement.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }
            };

            // Add the event listener
            window.visualViewport.addEventListener('resize', handleVisualViewportResize);

            // Call it once on mount to set the initial correct height
            handleVisualViewportResize();

            // Cleanup function to remove the event listener when the component unmounts
            return () => {
                if (window.visualViewport) {
                    window.visualViewport.removeEventListener('resize', handleVisualViewportResize);
                }
            };
        }
    }, []);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto';
            textarea.style.height = textarea.scrollHeight + 'px';
        }
    }, [input]);

    // ✅ Function to create room when needed
    const createRoomIfNeeded = async () => {
        if (!isVirtualRoom || roomCreating) {
            return actualRoomId;
        }

        setRoomCreating(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/rooms/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    name: 'New Chat' // Will be updated by smart naming
                })
            });

            const data = await response.json();

            if (response.ok) {
                const newRoomId = data.roomId;
                setActualRoomId(newRoomId);
                setIsVirtualRoom(false);

                // Update URL to reflect real room
                navigate(`/chat/${newRoomId}`, { replace: true });

                // Add to sidebar
                setRooms(prev => [
                    { id: newRoomId, name: 'New Chat', createdAt: new Date() },
                    ...prev
                ]);

                console.log('✅ Room created:', newRoomId);
                return newRoomId;
            } else {
                console.error('❌ Failed to create room:', data.message);
                setToast({ message: 'Failed to create room', isVisible: true });
                return null;
            }
        } catch (error) {
            console.error('❌ Error creating room:', error);
            setToast({ message: 'Network error creating room', isVisible: true });
            return null;
        } finally {
            setRoomCreating(false);
        }
    };

    // ✅ Fetch user rooms for sidebar
    const fetchUserRooms = useCallback(async () => {
        try {
            setSidebarRoomsLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/user/rooms`, {
                credentials: 'include',
            });

            if (response.ok) {
                const data = await response.json();
                setRooms(data.rooms);
                setSidebarCollapsed(false);
            }
        } catch (error) {
            console.error('Error fetching rooms:', error);
        } finally {
            setSidebarRoomsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUserRooms();
    }, [fetchUserRooms]);

    // ✅ Utility functions
    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    const formatTimestamp = useCallback((timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }, []);


    const toggleSidebar = useCallback(() => {
        setSidebarCollapsed(prev => !prev);
    }, []);

    // Update the handleRoomSelect function (around line 850)
    const handleRoomSelect = useCallback((selectedRoomId) => {
        // ✅ Don't reload if selecting the same room
        if (selectedRoomId === roomId) {
            console.log('🎯 Same room selected, ignoring');
            return;
        }

        // ✅ Set loading state immediately
        setIsRoomLoading(true);
        setRoomInfo({
            name: 'Loading...', // Show this placeholder text immediately
            memberCount: 0
        });

        // ✅ Clear current state before switching
        setMessages([]);
        setStreamingMessage(null);
        setErrorMessage('');
        setRoomInfo(null);
        setReplyTo(null);

        // ✅ Add minimum loading duration to prevent flash
        const startTime = Date.now();
        const minLoadingDuration = 200; // 300ms minimum

        const navigateWithMinimumLoading = () => {
            const elapsedTime = Date.now() - startTime;
            const remainingTime = Math.max(0, minLoadingDuration - elapsedTime);

            setTimeout(() => {
                navigate(`/chat/${selectedRoomId}`);
            }, remainingTime);
        };

        navigateWithMinimumLoading();
    }, [navigate, actualRoomId]); // ✅ Add roomId to dependencies

    const handleHome = useCallback(() => {
        navigate('/');
        setIsVirtualRoom(false);
        setActualRoomId(null);
        setMessages([]);
        setStreamingMessage(null);
        setErrorMessage('');
        setRoomInfo(null);
        setReplyTo(null);
        setIsRoomLoading(false);
        navigate('/');
    }, [navigate]);

    const handleNewChat = useCallback(() => {
        navigate('/chat');
        setIsVirtualRoom(true);
        setActualRoomId(null);
        setMessages([]);
        setStreamingMessage(null);
        setErrorMessage('');
        setRoomInfo(null);
        setReplyTo(null);
        setIsRoomLoading(false);
        setAiMode(false);
        navigate('/chat');
    }, [navigate]);

    // ✅ Modified share handler
    const handleShareChat = useCallback(async () => {
        // Create room if sharing before first message
        const roomIdToUse = await createRoomIfNeeded();

        if (roomIdToUse) {
            const shareLink = `${window.location.origin}/chat/${roomIdToUse}`;
            await navigator.clipboard.writeText(shareLink);
            setToast({ message: 'Link copied to clipboard!', isVisible: true });
        }
    }, [createRoomIfNeeded]);

    const handleCloseToast = useCallback(() => {
        setToast({ message: '', isVisible: false });
    }, []);

    const handleModelChange = useCallback((modelKey) => {
        if (!socket || modelKey === currentModel) return;

        console.log(`🔄 Switching to model: ${modelKey}`);

        // Emit model preference change to the server
        socket.emit('set-model-preference', { modelKey });
        setModelSelectorOpen(false);
    }, [socket, currentModel]);

    const handleReply = useCallback((message) => {
        // 1. Set the message to be replied to
        setReplyTo(message);

        // 2. Immediately focus the textarea
        textareaRef.current?.focus();
    }, []);

    const getCurrentModelInfo = useCallback(() => {
        return availableModels.find(model => model.key === currentModel) || {
            key: 'llama-4-scout',
            name: 'Llama 4 Scout 17B',
            type: 'conversational'
        };
    }, [availableModels, currentModel]);

    // Add input change handler for typing detection
    const [typingTimeout, setTypingTimeout] = useState(null);

    // Update your input change handler (around line 1000, before sendMessage)
    const handleInputChange = useCallback((e) => {
        const value = e.target.value;
        setInput(value);

        if (!socket || isVirtualRoom) return;

        // Emit typing event
        socket.emit('user-typing', { room: actualRoomId });

        // Clear existing timeout
        if (typingTimeout) {
            clearTimeout(typingTimeout);
        }

        // Set new timeout to stop typing
        const newTimeout = setTimeout(() => {
            socket.emit('user-stopped-typing', { room: actualRoomId });
        }, 1000);

        setTypingTimeout(newTimeout);
    }, [socket, actualRoomId, isVirtualRoom, typingTimeout]);

    // ✅ Listen for real-time user count updates
    useEffect(() => {
        if (!socket) return;

        // Listen for user count updates
        socket.on('room-user-count', (data) => {
            console.log('👥 User count updated:', data);
            setRoomInfo(prev => prev ? { ...prev, memberCount: data.count } : null);
        });

        return () => {
            socket.off('room-user-count');
        };
    }, [socket]);

    const handleShareMessage = useCallback((message) => {
        navigator.clipboard.writeText(message.text);
        console.log('Message copied to clipboard!');
    }, []);

    // ✅ Markdown components with enhanced code blocks
    const markdownComponents = useCallback({
        code({ node, inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');

            return !inline && match ? (
                <CodeBlock language={match[1]} isDarkMode={isDarkMode}>
                    {codeString}
                </CodeBlock>
            ) : (
                <code className={`px-1.5 py-0.5 rounded text-sm font-mono ${isDarkMode
                    ? 'bg-gray-800 text-gray-200'
                    : 'bg-gray-200 text-gray-800'
                    }`} {...props}>
                    {children}
                </code>
            );
        }
    }, [isDarkMode]);

    // ✅ Auto-scroll when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages.length, streamingMessage, replyTo, typingUsers, aiTyping]);

    // Update the socket connection useEffect
    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }

        console.log('🔌 Setting up socket connection for room:', roomId);



        const newSocket = io(SOCKET_URL, {
            withCredentials: true,
            transports: ['websocket', 'polling'],
            // upgrade: true,
            // rememberUpgrade: true
        });

        setSocket(newSocket);

        // ✅ Track if loading has been resolved
        let loadingResolved = false;

        const resolveLoading = () => {
            if (!loadingResolved) {
                loadingResolved = true;
                setLoadingState('loaded');
                setIsRoomLoading(false);
                console.log('✅ Room loading resolved');
            }
        };

        newSocket.on('connect', () => {
            console.log('✅ Socket connected successfully');
            console.log('🔌 Transport:', newSocket.io.engine.transport.name);
            setConnectionStatus('Connected');
            setLoadingState('loading');

            newSocket.emit('get-available-models');

            // ✅ Only clear messages if we're actually switching rooms
            if (roomId) {
                // Don't clear messages if we're just reconnecting to the same room
                const shouldClearMessages = messages.length === 0 || isRoomLoading;
                if (shouldClearMessages) {
                    setMessages([]);
                    setStreamingMessage(null);
                    setErrorMessage('');
                }
            }

            // ✅ Update room state based on current roomId
            if (roomId) {
                console.log('🏠 Joining room:', roomId);
                setIsVirtualRoom(false);
                setActualRoomId(roomId);

                // Join the specific room
                newSocket.emit('join-room', roomId);

                // Send AI mode state with room ID
                newSocket.emit('ai-mode-toggle', {
                    enabled: aiMode,
                    room: roomId
                });
            } else {
                console.log('🏠 Virtual room - setting default info');
                setIsVirtualRoom(true);
                setActualRoomId(null);
                setRoomInfo({
                    name: 'New Chat',
                    memberCount: 1
                });
                // ✅ No loading for virtual room
                resolveLoading();
            }
        });

        newSocket.on('available-models', (data) => {
            console.log('📋 Available models received:', data);
            if (data.models) {
                setAvailableModels(data.models);
            }
            // Set the current model based on user preference or default to llama-4-scout
            setCurrentModel(data.currentModel || 'llama-4-scout');
        });

        // ✅ Handle confirmation that the model preference was updated
        newSocket.on('model-preference-updated', (data) => {
            console.log('✅ Model preference updated on server:', data);
            if (data.success) {
                setCurrentModel(data.modelKey);
                const modelInfo = availableModels.find(m => m.key === data.modelKey);
                setToast({
                    message: `Switched to ${modelInfo?.name}`,
                    isVisible: true
                });
            }
        });

        newSocket.on('connect_error', (error) => {
            console.error('❌ Socket connection error:', error);
            setConnectionStatus('Connection Failed');
            resolveLoading(); // ✅ Stop loading on error

            if (error.message.includes('xhr poll error')) {
                console.log('🔄 Trying to reconnect...');
                setConnectionStatus('Reconnecting...');
            } else if (error.message.includes('Authentication error')) {
                setConnectionStatus('Authentication Failed');
                logout();
                navigate('/login');
            }
        });

        newSocket.on('disconnect', (reason) => {
            console.log('❌ Socket disconnected:', reason);
            setConnectionStatus('Connecting');
            resolveLoading(); // ✅ Stop loading on disconnect
        });

        // ✅ Handle room history - Stop loading when messages arrive
        newSocket.on('room-history', (data) => {
            console.log('📜 Received room history:', data);
            setLoadingState('loaded');

            if (data.messages && data.messages.length > 0) {
                setMessages(data.messages);
                console.log('✅ Room has messages, stopping loading');
            } else {
                console.log('📝 Room is empty, stopping loading');
            }

            if (data.roomInfo) {
                setRoomInfo(data.roomInfo);
            }

            resolveLoading(); // ✅ Stop loading when room history is received
        });

        // ✅ Handle room user count updates
        newSocket.on('room-user-count', (data) => {
            console.log('👥 User count updated:', data);
            setRoomInfo(prev => {
                if (!prev) return { memberCount: data.count };
                return { ...prev, memberCount: data.count };
            });
            // ✅ Only resolve loading if we're actually waiting for room info
            if (roomId && messages.length === 0) {
                resolveLoading();
            }
        });

        newSocket.on('room-user-list', (data) => {
            console.log('👥 Received user list:', data.users);
            setOnlineUsers(data.users || []);
        });

        // ✅ Handle room name updates
        newSocket.on('room-name-updated', (data) => {
            console.log('🏷️ Room name updated:', data);
            setRoomInfo(prev => ({
                ...prev,
                name: data.newName
            }));

            setToast({
                message: `Room renamed to "${data.newName}"`,
                isVisible: true
            });

            setRooms(prev => prev.map(room =>
                room.id === data.roomId
                    ? { ...room, name: data.newName }
                    : room
            ));
        });

        // ✅ Handle errors
        newSocket.on('error', (error) => {
            console.error('❌ Room error:', error);
            resolveLoading(); // ✅ Stop loading on error

            if (error.code === 'ROOM_NOT_FOUND') {
                setConnectionStatus('Room Not Found');
                // ✅ Set state instead of navigating away
                setRoomError('ROOM_NOT_FOUND');
                // setErrorMessage('Room not found. Redirecting to home...');
                // setTimeout(() => {
                //     navigate('/chat', {
                //         state: { error: 'Room not found. Please create a new room or check the room ID.' }
                //     });
                // }, 2000);
            } else if (error.code === 'ACCESS_DENIED') {
                setConnectionStatus('Access Denied');
                setErrorMessage('Access denied to this room.');
            } else {
                setConnectionStatus('Error');
                setErrorMessage('An error occurred while joining the room.');
            }
        });

        // ✅ Handle user joined - Add deduplication
        newSocket.on('user-joined', (data) => {
            console.log('👤 User joined:', data);
            setMessages(prev => {
                // ✅ Check if this exact system message already exists
                const existingMessage = prev.find(msg =>
                    msg.isSystem &&
                    msg.text === data.message &&
                    Math.abs(new Date(msg.timestamp) - new Date()) < 5000 // Within 5 seconds
                );

                if (existingMessage) {
                    console.log('🔄 Duplicate user-joined message ignored');
                    return prev;
                }

                const systemMessage = {
                    id: `system-${Date.now()}-${Math.random()}`, // ✅ More unique ID
                    user: 'System',
                    text: data.message,
                    timestamp: new Date(),
                    isSystem: true
                };

                // ✅ Auto-hide system message after 5 seconds
                setTimeout(() => {
                    setMessages(currentMessages =>
                        currentMessages.filter(msg => msg.id !== systemMessage.id)
                    );
                }, 3000);

                return [...prev, systemMessage];
            });
        });

        // Handle typing indicators
        newSocket.on('user-typing', (data) => {
            console.log('✍️ User typing:', data);
            setTypingUsers(prev => {
                const exists = prev.find(user => user.userId === data.userId);
                if (exists) return prev;
                return [...prev, { userId: data.userId, username: data.username }];
            });
        });

        newSocket.on('user-stopped-typing', (data) => {
            console.log('✋ User stopped typing:', data);
            setTypingUsers(prev => prev.filter(user => user.userId !== data.userId));
        });


        newSocket.on('ai-start-typing', (data) => {
            console.log('🤖 AI started typing');
            setAiTyping(true);
        });

        newSocket.on('ai-stop-typing', (data) => {
            console.log('🤖 AI stopped typing');
            setAiTyping(false);
        });


        // ✅ Handle messages from other users (simple - just add them)
        newSocket.on('message', (data) => {
            console.log('📨 Received message from other user:', data);

            if (data.userId === user.id) {
                return;
            }

            setMessages(prev => {
                // Prevent duplicates
                const exists = prev.some(msg => msg.id === data.id);
                if (exists) {
                    console.log('🔄 Duplicate broadcast message ignored:', data.id);
                    return prev;
                }
                // Add the new message from another user
                return [...prev, {
                    ...data,
                    isOptimistic: true // It's still optimistic until confirmed
                }];
            });
        });

        // ✅ Handle confirmation that our message was saved to database
        newSocket.on('message-confirmed', (data) => {
            console.log('✅ Message confirmed for everyone:', data);
            setMessages(prev => prev.map(msg =>
                msg.id === data.optimisticId
                    ? {
                        ...msg,
                        id: data.realId, // Update with real database ID
                        timestamp: data.timestamp, // Update with real timestamp
                        isOptimistic: false // Mark as confirmed
                    }
                    : msg
            ));
        });


        // ✅ Handle message errors - remove optimistic message on failure
        newSocket.on('message-error', (data) => {
            console.error('❌ Message failed:', data);

            // Remove the failed optimistic message
            setMessages(prev => prev.filter(msg => msg.id !== data.optimisticId));

            // Show error toast
            setToast({
                message: data.error || 'Failed to send message',
                isVisible: true
            });
        });

        // ✅ Handle AI streaming
        newSocket.on('ai-stream', (data) => {
            console.log('🤖 AI Stream received:', data);

            // Stop typing indicator when AI response starts
            setAiTyping(false);

            if (data.done) {
                setMessages(prev => {
                    const exists = prev.some(msg =>
                        msg.id === `ai-${data.id}` ||
                        (data.savedId && msg.id === data.savedId)
                    );
                    if (exists) return prev;
                    return [...prev, {
                        id: data.savedId || `ai-${data.id}`,
                        text: data.content,
                        timestamp: new Date(),
                        isAI: true,
                        user: 'collab'
                    }];
                });
                setStreamingMessage(null);
                console.log('🤖 AI Response completed');
            } else {
                setStreamingMessage({
                    id: data.id,
                    content: data.content
                });
            }
        });

        // ✅ Handle AI errors
        newSocket.on('ai-error', (data) => {
            console.error('🤖 AI Error:', data);
            setAiTyping(false); // Stop typing on error
            setMessages(prev => [...prev, {
                id: `ai-error-${Date.now()}`,
                user: 'collab',
                text: data.error,
                timestamp: new Date(),
                isAI: true,
                isError: true
            }]);
            setStreamingMessage(null);
        });

        // ✅ Add timeout to stop loading if no response
        const loadingTimeout = setTimeout(() => {
            if (roomId && !loadingResolved) {
                console.log('⏰ Loading timeout - room appears to be empty or slow to respond');
                resolveLoading();
            }
        }, 3000); // ✅ Increased to 3 seconds to handle slower networks

        // ✅ Cleanup function
        return () => {
            console.log('🧹 Cleaning up socket connection');
            clearTimeout(loadingTimeout);
            loadingResolved = true; // Prevent any late resolves
            newSocket.off('room-user-count');
            newSocket.off('room-user-list');
            newSocket.off('room-name-updated');
            newSocket.off('room-history');
            newSocket.off('message');
            newSocket.off('ai-stream');
            newSocket.off('ai-error');
            newSocket.off('user-joined');
            newSocket.off('error');
            newSocket.close();
        };
    }, [roomId, user?.id, logout, navigate]); // ✅ REMOVED: aiMode, messages.length, isRoomLoading

    // ✅ Move the separate user count effect to avoid conflicts
    useEffect(() => {
        if (!socket) return;

        // ✅ Separate effect for user count updates to avoid re-registering
        const handleUserCount = (data) => {
            console.log('👥 User count updated:', data);
            setRoomInfo(prev => prev ? { ...prev, memberCount: data.count } : null);
        };

        socket.on('room-user-count', handleUserCount);

        return () => {
            socket.off('room-user-count', handleUserCount);
        };
    }, [socket]); // ✅ Only depends on socket

    // Add this useEffect for debugging (around line 1200)
    useEffect(() => {
        console.log('🔍 State Debug:', {
            roomId,
            actualRoomId,
            isVirtualRoom,
            messagesCount: messages.length,
            connectionStatus,
            isRoomLoading,
            loadingState
        });
    }, [roomId, actualRoomId, isVirtualRoom, connectionStatus, isRoomLoading, loadingState]);

    useEffect(() => {
        // ✅ Update room state when roomId changes
        if (roomId) {
            console.log('🔄 Room ID changed to:', roomId);
            setIsVirtualRoom(false);
            setActualRoomId(roomId);
            // ✅ Set loading state when roomId changes (for page refresh)
            if (messages.length === 0 && !socket) {
                setIsRoomLoading(true);
            }
        } else {
            console.log('🔄 Switched to virtual room');
            setIsVirtualRoom(true);
            setActualRoomId(null);
            setIsRoomLoading(false); // ✅ No loading for virtual room
        }
    }, [roomId]);

    // ✅ Clear intendedDestination when inside a real chat room
    useEffect(() => {
        if (roomId && localStorage.getItem('intendedDestination') === `/chat/${roomId}`) {
            localStorage.removeItem('intendedDestination');
            console.log('🧹 Cleared intendedDestination after landing in shared room:', roomId);
        }
    }, [roomId]);

    const hasRealMessages = useMemo(() => {
        // .some is efficient, it stops as soon as it finds one
        return messages.some(msg => !msg.isSystem);
    }, [messages]);

    // ✅ Update the welcome screen to show virtual room status
    const showWelcomeScreen = !hasRealMessages && !streamingMessage && !roomError;

    const sendMessage = useCallback(async (e) => {
        e.preventDefault();
        textareaRef.current?.focus();

        if (!input.trim() || !socket) return;

        const messageText = input.trim();

        // ✅ FRONTEND-ONLY AI TRIGGER DECISION (Instant)
        const shouldTriggerAI = () => {
            const hasManualTrigger = messageText.toLowerCase().includes('@ai') ||
                messageText.toLowerCase().includes('@collab') ||
                messageText.toLowerCase().includes('hey ai') ||
                messageText.toLowerCase().includes('hey collab');

            if (hasManualTrigger) return true; // Manual triggers always work

            if (replyTo) {
                // If replying to AI message, respect collab mode
                if (replyTo.isAI) return aiMode;
                // If replying to user message, NO AI trigger (even in collab mode)
                return false;
            }

            // Regular message - follow collab mode
            return aiMode;
        };

        const willAIRespond = shouldTriggerAI();

        // ✅ INSTANT AI TYPING INDICATOR - Show immediately if AI will respond
        if (willAIRespond) {
            setAiTyping(true);
            socket.emit('ai-start-typing', { room: actualRoomId || 'virtual' });
        }

        let roomIdToUse = actualRoomId;
        if (isVirtualRoom) {
            roomIdToUse = await createRoomIfNeeded();
            if (!roomIdToUse) return;
        }

        // ✅ OPTIMISTIC UPDATE - Add message immediately
        const optimisticMessage = {
            id: `temp-${Date.now()}-${Math.random()}`,
            user: user.username,
            userId: user.id,
            text: messageText,
            timestamp: new Date(),
            type: "TEXT",
            isAI: false,
            isSystem: false,
            isOptimistic: true, // Mark as optimistic
            replyTo: replyTo ? {
                id: replyTo.id,
                content: replyTo.text, // Use .text for consistency
                user: replyTo.isAI ? "collab" : replyTo.user,
                userId: replyTo.userId,
                isAI: replyTo.isAI
            } : null,
        };

        // ✅ Update UI immediately
        setMessages(prev => [...prev, optimisticMessage]);
        setInput('');
        setReplyTo(null);

        // ✅ Send message with AI trigger decision
        socket.emit('message', {
            room: roomIdToUse,
            text: messageText,
            timestamp: new Date(),
            replyToId: replyTo?.id || null,
            replyToObject: optimisticMessage.replyTo,
            optimisticId: optimisticMessage.id,
            skipAI: !willAIRespond // ✅ Tell server to skip AI processing if not needed
        });

    }, [input, socket, isVirtualRoom, actualRoomId, createRoomIfNeeded, replyTo, user, aiMode]);


    // ✅ Manual AI trigger
    const triggerAI = useCallback(() => {
        if (socket) {
            console.log('🤖 Manual AI trigger...');
            socket.emit('ai-stream', { room: roomId });
        }
    }, [socket, roomId]);

    // ✅ Fix the toggleAiMode function (around line 650)
    const toggleAiMode = useCallback(async () => {
        const newMode = !aiMode;

        let roomIdToUse = actualRoomId;

        if (newMode) {
            // Create room if enabling AI in virtual room
            roomIdToUse = await createRoomIfNeeded();
            if (!roomIdToUse) {
                // If room creation failed, don't proceed
                return;
            }
        }

        setAiMode(newMode);

        if (socket) {
            // ✅ Use the correct room ID (either existing or newly created)
            socket.emit('ai-mode-toggle', {
                enabled: newMode,
                room: roomIdToUse // ✅ Include the room ID
            });
            console.log(`🤖 AI Mode ${newMode ? 'ENABLED' : 'DISABLED'} - Server notified for room ${roomIdToUse}`);
        }



    }, [aiMode, socket, createRoomIfNeeded, actualRoomId]);

    // Update the handleLogout function around line 1400
    const handleLogout = useCallback(() => {
        // ✅ Clear any navigation-related localStorage entries before logout
        localStorage.removeItem('lastRoute');
        localStorage.removeItem('redirectAfterLogin');

        console.log('🚪 Clearing localStorage before logout');

        logout();
        navigate('/login');
    }, [logout, navigate]);

    // ✅ Sort messages by timestamp
    const sortedMessages = useMemo(() => {
        return [...messages].sort((a, b) =>
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
    }, [messages]);


    // ✅ Temporary debugging - add this and check console
    useEffect(() => {
        console.log('🔄 RENDER TRIGGER - Messages changed:', messages.length);
    }, [messages.length]);

    useEffect(() => {
        console.log('🔄 RENDER TRIGGER - Socket changed:', !!socket);
    }, [socket]);

    useEffect(() => {
        console.log('🔄 RENDER TRIGGER - RoomId changed:', roomId);
    }, [roomId]);

    // In ChatRoom.jsx, add this component definition before the return statement

    const ModelSelector = memo(() => {
        const currentModelInfo = getCurrentModelInfo();

        return (
            <div className="relative model-selector-container"> {/* Added class for outside click detection */}
                {/* Model Toggle Button */}
                <button
                    data-tour-id="model-selector"
                    onMouseEnter={() => setModelSelectorOpen(true)}
                    onMouseLeave={() => setModelSelectorOpen(false)}
                    // onClick={() => setModelSelectorOpen(!modelSelectorOpen)}
                    className={`
          p-1.5 rounded-lg transition-colors duration-200 flex items-center gap-2
          ${isDarkMode
                            ? 'hover:bg-gray-600 text-gray-200'
                            : 'hover:bg-gray-200 text-gray-700'
                        }
        `}
                    title={`Current model: ${currentModelInfo.name}`}
                >
                    {currentModelInfo.type === 'conversational' ? (
                        <Sparkles size={20} className="text-green-500" />
                    ) : (
                        <BrainCircuit size={20} className="text-blue-500" />
                    )}
                </button>

                {/* Model Dropdown Menu */}
                <AnimatePresence>
                    {modelSelectorOpen && (
                        <motion.div
                            onMouseEnter={() => setModelSelectorOpen(true)}
                            onMouseLeave={() => setModelSelectorOpen(false)}
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            transition={{ duration: 0.15, ease: "easeOut" }}
                            className={`absolute bottom-full left-0 mb-2 w-80 shadow-2xl border z-50
              ${isDarkMode
                                    ? 'bg-gray-800 border-gray-600'
                                    : 'bg-white border-gray-200'
                                }
            `}
                        >


                            <div className="p-1">
                                {availableModels.map((model) => (
                                    <button
                                        key={model.key}
                                        onClick={() => handleModelChange(model.key)}
                                        className={`
                    lowercase w-full text-left p-2 transition-colors duration-200 mb-1 last:mb-0
                    ${currentModel === model.key
                                                ? ` ${currentModel === "llama-4-scout" ? "bg-green-100 dark:bg-green-900/40 border border-green-200 dark:border-green-700" : "bg-blue-100 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-700"} text-white font-semibold`
                                                : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                                            }
                  `}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="flex-shrink-0 mt-1">
                                                {model.type === 'conversational' ? (
                                                    <Sparkles size={16} className="text-green-500" />
                                                ) : (
                                                    <BrainCircuit size={16} className="text-blue-500" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="capitalize font-medium text-sm text-gray-900 dark:text-gray-100">
                                                        {model.name}
                                                    </span>
                                                    {currentModel === model.key && (
                                                        <span className={`capitalize text-xs px-2 py-0.5 ${currentModel === "llama-4-scout" ? "bg-green-600" : "bg-blue-600"} text-white rounded-full font-semibold`}>
                                                            Active
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-normal">
                                                    {model.description}
                                                </p>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        );
    });

    // Add this useEffect to close the dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (modelSelectorOpen && !event.target.closest('.model-selector-container')) {
                setModelSelectorOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [modelSelectorOpen]);

    useEffect(() => {
        textareaRef.current?.focus();
    }, [aiMode]);

    return (


        <div className={`flex h-dvh transition-colors duration-300 font-geist ${isDarkMode
            ? 'dark bg-[#0a0a0a]/80 '
            : 'bg-gray-50'
            }`} style={{ fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, sans-serif' }}>

            {/* ✅ ChatGPT-style Fixed Sidebar */}
            <button
                className={`fixed text-black top-6 ${aiMode ? "left-2" : "left-4"}  z-[100] rounded-full dark:text-white md:hidden`}
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open sidebar"
            >
                <ChartNoAxesGantt size={20} />
            </button>
            <Sidebar
                rooms={rooms}
                currentRoomId={roomId}
                onRoomSelect={handleRoomSelect}
                user={user}
                onLogout={handleLogout}
                onHome={handleHome}
                onNewChat={handleNewChat}
                isCollapsed={sidebarCollapsed}
                onToggleCollapse={toggleSidebar}
                isDarkMode={isDarkMode}
                sidebarRoomsLoading={sidebarRoomsLoading}
                isMobileOpen={mobileSidebarOpen}
                onCloseMobile={() => setMobileSidebarOpen(false)}
            />

            {/* ✅ Main Chat Area with proper overflow */}

            <div 
                ref={appContainerRef}
                className={`flex flex-col flex-1 min-w-0 h-full overflow-hidden ${mobileSidebarOpen ? "opacity-10" : ""}`}>

                {/* ✅ Header with consistent padding */}
                {!isRoomLoading && !errorMessage && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.4 }}
                        className="lowercase top-1 sm:top-2 z-50 sticky flex-shrink-0 bg-white dark:bg-[#0a0a0a]/80 shadow-sm backdrop-blur-sm mx-auto border border-gray-600 border-dashed min-w-[70%] lg:min-w-[50%] transition-colors"
                    >
                        <div className="flex justify-between items-center px-2 sm:px-6 py-2">
                            <div className="flex items-center space-x-4 min-w-0">
                                <div className="min-w-0">
                                    <h1 className="font-semibold text-gray-900 dark:text-white text-lg truncate">
                                        {isVirtualRoom ? 'New Chat' : (roomInfo?.name || 'Loading...')}
                                    </h1>
                                    <div className="flex items-center space-x-4 mt-1 text-gray-500 dark:text-gray-400 text-sm">
                                        <span className="flex items-center space-x-1">
                                            <div className={`w-2 h-2 rounded-full ${connectionStatus === 'Connected'
                                                ? 'bg-green-500'
                                                : connectionStatus === 'Connecting'
                                                    ? 'bg-yellow-500'
                                                    : 'bg-red-500'
                                                }`}></div>
                                            <span>{connectionStatus}</span>
                                        </span>
                                        {isVirtualRoom ? (
                                            false
                                        ) : (
                                            roomInfo?.memberCount !== undefined && (
                                                <>
                                                    <span
                                                        className="cursor-pointer flex items-center space-x-1"
                                                        onMouseEnter={() => setShowUserList(true)}
                                                        onMouseLeave={() => setShowUserList(false)}>
                                                        <Users size={14} />
                                                        <span>{roomInfo.memberCount} member{roomInfo.memberCount !== 1 ? 's' : ''}</span>
                                                    </span>
                                                    <AnimatePresence>
                                                        {showUserList && onlineUsers.length > 0 && (
                                                            <motion.div
                                                                initial={{ opacity: 0, y: -10 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                exit={{ opacity: 0, y: -10 }}
                                                                transition={{ duration: 0.2, ease: "easeInOut" }}
                                                                className="absolute top-full mt-1 w-48 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-700 shadow-xl z-50"
                                                                onMouseEnter={() => setShowUserList(true)} // Keep it open when moving mouse to the list
                                                                onMouseLeave={() => setShowUserList(false)}
                                                            >
                                                                <div className="p-2 text-sm font-semibold text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-gray-700">
                                                                    Online Now
                                                                </div>
                                                                <ul className="py-1 max-h-60 overflow-y-auto">
                                                                    {onlineUsers.map((name, index) => (
                                                                        <li key={index} className="flex items-center px-3 py-1.5 text-gray-600 dark:text-gray-300">
                                                                            <span className="w-2 h-2 bg-green-500 rounded-full mr-2.5"></span>
                                                                            {name}
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </>
                                            )
                                        )}
                                        {aiMode && (
                                            <span className="capitalize flex items-center space-x-1 text-green-600 dark:text-green-400">
                                                {currentModel === 'llama-4-scout' ?
                                                    <>
                                                        <Sparkles size={14} />
                                                        <span>Spark</span>
                                                    </>
                                                    :
                                                    <>
                                                        <BrainCircuit size={14} className='text-blue-500' />
                                                        <span className='text-blue-500'>Titan</span>
                                                    </>}
                                            </span>
                                        )}

                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-shrink-0 items-center space-x-3 select-none">
                                {/* ✅ Share chat button */}
                                <button
                                    data-tour-id="share-button"
                                    onClick={handleShareChat}
                                    className="flex items-center space-x-2 bg-black hover:bg-gray-900 dark:bg-white dark:hover:bg-gray-200 text-white dark:text-black p-[9px] md:px-3 md:py-1.5 font-medium text-sm transition-colors"
                                >
                                    <Share size={14} />
                                    <span className="hidden lg:inline">Share</span>
                                </button>

                                {/* ✅ Theme toggle */}

                                {/* <button
                                onClick={toggleTheme}
                                className="md:hidden bg-black hover:bg-gray-900 dark:bg-white dark:hover:bg-gray-200 p-2 text-white dark:text-black transition-colors duration-200"
                            >
                                {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                            </button> */}


                            </div>
                        </div>
                    </motion.div>)}

                {/* ✅ Error message */}
                <AnimatePresence>
                    {errorMessage && (
                        <ChatNotFound />
                    )}
                </AnimatePresence>


                <div className={`fixed top-6 ${aiMode ? "right-2 sm:right-4" : "right-4"} md:top-6 md:right-4 z-50 flex items-center space-x-2`}>
                    {/* ✅ Theme toggle */}
                    <button
                        data-tour-id="theme-toggle"
                        onClick={toggleTheme}
                        className={`p-1 sm:p-2 transition-colors ${isDarkMode
                            ? 'hover:bg-white hover:text-black text-gray-100'
                            : 'hover:bg-black hover:text-gray-100 text-gray-600'
                            }`}
                    >
                        {isDarkMode ? <Sun size={21} /> : <Moon size={21} />}
                    </button>
                </div>



                {/* ✅ Messages area, Loading, or Welcome screen */}
                {isRoomLoading ? (
                    // Show loading animation when switching rooms
                    <LoadingAnimation isDarkMode={isDarkMode}
                        mainText={"Loading conversation..."}
                        subText={"Getting your messages ready"} />

                ) : (
                    <>
                        {showWelcomeScreen ? (
                            <WelcomeScreen
                                user={user}
                                isDarkMode={isDarkMode}
                                onToggleAI={toggleAiMode}
                                aiMode={aiMode}
                                onShareChat={handleShareChat}
                            />
                        ) : (
                            <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin">
                                <div className="mx-auto px-2 sm:px-6 pt-4 max-w-4xl">
                                    {/* Messages */}
                                    {sortedMessages.map((msg, index) => (
                                        <MessageBubble
                                            key={msg.id || `msg-${index}`}
                                            msg={msg}
                                            user={user}
                                            isDarkMode={isDarkMode}
                                            markdownComponents={markdownComponents}
                                            formatTimestamp={formatTimestamp}
                                            onShare={handleShareMessage}
                                            onReply={handleReply}
                                        />
                                    ))}
                                    {/* Typing indicators */}
                                    <TypingIndicator
                                        users={typingUsers}
                                        isDarkMode={isDarkMode}
                                        aiTyping={aiTyping}
                                    />
                                    {/* Streaming message */}
                                    {streamingMessage && (
                                        <div className="flex gap-3 mb-4">
                                                    <div className="max-w-xs sm:max-w-md lg:max-w-lg xl:max-w-xl w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white text-sm font-semibold shrink-0 mt-1">
                                                <MessageCircleDashed size={16} />
                                            </div>
                                            <div className="bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/30 dark:to-indigo-900/30 border border-purple-200 dark:border-purple-700 text-gray-800 dark:text-gray-200 p-3 rounded-lg shadow-sm max-w-xs sm:max-w-md lg:max-w-lg xl:max-w-xl min-w-0">
                                                <div className="text-xs font-semibold mb-1 text-purple-600 dark:text-purple-400">
                                                    collab
                                                </div>
                                                <div className="break-words text-sm">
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
                                                        }}
                                                    >
                                                        {streamingMessage.content}
                                                    </ReactMarkdown>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    <div ref={messagesEndRef} />
                                </div>
                            </div>
                        )}


                        {/* ✅ Input area with consistent spacing */}
                        {/* Enhanced Input Section with Integrated Reply */}

                        {!errorMessage && (
                            <>
                                <div className="px-4 pb-1 md:pb-3 pt-2">
                                    <div className="max-w-4xl mx-auto">
                                        <div className="relative bg-transparent rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow duration-200">

                                            {/* Reply Snippet - Inside Input Container */}
                                            {replyTo && (
                                                <div className="p-2  border-b border-gray-200 dark:border-gray-700">
                                                    <div className="flex items-start gap-3 rounded-xl p-3 border-l-4 bg-gray-100 dark:bg-gray-900/60  border-blue-300 dark:border-gray-500">
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center justify-between mb-1">
                                                                <span className="text-xs font-semibold  text-blue-500 dark:text-gray-400 tracking-wide">
                                                                    {replyTo.userId === user?.id ? 'You' : (replyTo.isAI ? 'collab' : replyTo.user)}
                                                                </span>
                                                                <button
                                                                    onClick={() => setReplyTo(null)}
                                                                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                            <p className="text-xs text-gray-700 dark:text-gray-300 line-clamp-2 break-words">
                                                                {replyTo.text.length > 150 ? `${replyTo.text.slice(0, 150)}...` : replyTo.text}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Input Field Container */}
                                            <div className="w-full flex flex-col">
                                                {/* Textarea Wrapper for styling */}
                                                <div className="relative w-full rounded-xl transition-all duration-200 ">
                                                    <textarea
                                                        data-tour-id="chat-input-area"
                                                        ref={textareaRef}
                                                        value={input}
                                                        onChange={handleInputChange}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                                e.preventDefault();
                                                                sendMessage(e);
                                                            }
                                                        }}
                                                        placeholder={"Type a message..."}
                                                        rows={1}
                                                        className="w-full bg-transparent pl-4 pt-3  pr-4 resize-none border-none outline-none text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 text-base leading-relaxed max-h-48 overflow-y-auto scrollbar-thin"
                                                        style={{ fontFamily: 'Geist, -apple-system, BlinkMacSystemFont, sans-serif' }}
                                                        disabled={!socket || connectionStatus !== 'Connected'}
                                                    />
                                                </div>

                                                {/* Bottom Controls Area */}
                                                <div className="flex items-center justify-between pl-4 pr-2 pb-2 pt-1">
                                                    {/* Left Controls: Model Selector & Collab Toggle */}
                                                    <div className="flex items-center gap-2">
                                                        <ModelSelector />

                                                        <div className="flex items-center gap-2">
                                                            <ToggleSwitch
                                                                isOn={aiMode}
                                                                onToggle={toggleAiMode}
                                                                disabled={roomCreating}
                                                                label="collab"
                                                                size="sm"
                                                                model={currentModel}
                                                            />
                                                        </div>

                                                    </div>


                                                    <div className="flex items-center gap-2">
                                                        {!showWelcomeScreen &&
                                                            <button
                                                                onClick={() => setShowFeatures(true)}
                                                                className={`p-1.5 rounded-lg transition-colors duration-200 flex items-center gap-2 ${isDarkMode ? 'hover:bg-gray-600 text-gray-200'
                                                                    : 'hover:bg-gray-200 text-gray-700'
                                                                    }
                                                                `}
                                                                title='How it works?'>
                                                                <Lightbulb size={20} />
                                                            </button>}

                                                        <button
                                                            onClick={sendMessage}
                                                            disabled={!input.trim() || !socket || connectionStatus !== 'Connected'}
                                                            className={`p-2.5 rounded-full transition-all duration-200 ${input.trim() && socket && connectionStatus === 'Connected'
                                                                ? 'bg-black hover:bg-gray-900 dark:bg-white dark:hover:bg-gray-200 text-white dark:text-black shadow-lg hover:shadow-xl transform hover:scale-105'
                                                                : 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                                                                }`}
                                                            title="Send message"
                                                        >
                                                            <ArrowUp size={18} />
                                                        </button>
                                                    </div>
                                                    <FeatureModal isOpen={showFeatures} onClose={() => setShowFeatures(false)} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </>
                )}


            </div>

            {/* ✅ Toast Notification */}
            <AnimatePresence>
                <Toast
                    message={toast.message}
                    isVisible={toast.isVisible}
                    onClose={handleCloseToast}
                />
            </AnimatePresence>
        </div>
    );
};

export default ChatRoom;