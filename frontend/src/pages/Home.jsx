import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {useLocation} from 'react-router-dom';

const Home = () => {
    const location = useLocation();
    useEffect(() => {
        // Check if there's an error from navigation state
        if (location.state?.error) {
            setError(location.state.error);
            // Clear the state to prevent the error from persisting
            window.history.replaceState({}, document.title);
        }
    }, [location.state]);
    const [roomId, setRoomId] = useState('');
    const [roomName, setRoomName] = useState('');
    const [roomDescription, setRoomDescription] = useState('');
    const [error, setError] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [showCreateForm, setShowCreateForm] = useState(false);

    const { user, token, logout } = useAuth(); // ✅ Added token
    const navigate = useNavigate();

    

    const createRoom = async (e) => {
        e.preventDefault();
        setError('');
        setIsCreating(true);

        try {
            const response = await fetch('http://localhost:3000/api/rooms', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: roomName || `Chat Room ${Date.now()}`,
                    description: roomDescription || '',
                    isPrivate: false
                })
            });

            const data = await response.json();

            if (response.ok) {
                console.log('✅ Room created:', data.room);
                navigate(`/chat/${data.room.id}`);
            } else {
                setError(data.error || 'Failed to create room');
            }
        } catch (error) {
            console.error('Error creating room:', error);
            setError('Network error. Please check your connection and try again.');
        } finally {
            setIsCreating(false);
        }
    };

    const joinRoom = (e) => {
        e.preventDefault();
        if (roomId.trim()) {
            navigate(`/chat/${roomId.trim()}`);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const toggleCreateForm = () => {
        setShowCreateForm(!showCreateForm);
        setError(''); // Clear any errors
        setRoomName('');
        setRoomDescription('');
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
                <h1 className="text-2xl font-bold">AI Group Chat</h1>
                <div className="flex items-center space-x-4">
                    <span>Welcome, {user?.username}!</span>
                    <button
                        onClick={handleLogout}
                        className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded text-sm"
                    >
                        Logout
                    </button>
                </div>
            </div>
            <div className="max-w-md mx-auto pt-16 p-8 space-y-8">
                <div className="text-center">
                    <h2 className="text-2xl font-bold">Choose an option</h2>
                    <p className="text-gray-600 mt-2">Create a new room or join an existing one</p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {error}
                    </div>
                )}

                <div className="space-y-4 flex flex-col">
                    {/* Create Room Section */}
            <button
                onClick={() => navigate('/dashboard')}
                className="bg-blue-600 text-white px-4 py-2 rounded"
            >
                My Rooms
            </button>
                    {!showCreateForm ? (
                        <button
                            onClick={toggleCreateForm}
                            className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 text-lg"
                        >
                            🚀 Create New Room
                        </button>
                    ) : (
                        <div className="bg-white p-6 rounded-lg border shadow-sm">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-semibold">Create New Room</h3>
                                <button
                                    onClick={toggleCreateForm}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    ✕
                                </button>
                            </div>

                            <form onSubmit={createRoom} className="space-y-4">
                                <input
                                    type="text"
                                    placeholder="Room name (optional)"
                                    value={roomName}
                                    onChange={(e) => setRoomName(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <textarea
                                    placeholder="Room description (optional)"
                                    value={roomDescription}
                                    onChange={(e) => setRoomDescription(e.target.value)}
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                    type="submit"
                                    disabled={isCreating}
                                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {isCreating ? 'Creating...' : '🚀 Create Room'}
                                </button>
                            </form>
                        </div>
                    )}

                    <div className="text-center text-gray-500">or</div>

                    {/* Join Room Section */}
                    <form onSubmit={joinRoom} className="space-y-3">
                        <input
                            type="text"
                            placeholder="Enter room ID"
                            value={roomId}
                            onChange={(e) => setRoomId(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="submit"
                            disabled={!roomId.trim()}
                            className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:opacity-50"
                        >
                            📥 Join Room
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Home;