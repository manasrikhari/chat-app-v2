import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config/api';

const Dashboard = () => {
    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const { token, user, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchUserRooms();
    }, [token]);

    const fetchUserRooms = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/user/rooms`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                setRooms(data.rooms);
            }
        } catch (error) {
            console.error('Error fetching rooms:', error);
        } finally {
            setLoading(false);
        }
    };

    const joinRoom = (roomId) => {
        navigate(`/chat/${roomId}`);
    };

    if (loading) return <div className="p-4">Loading your rooms...</div>;

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="bg-blue-600 text-white p-4 flex justify-between">
                <h1 className="text-xl font-bold">Your Rooms - {user?.username}</h1>
                <button onClick={logout} className="bg-red-500 px-3 py-1 rounded">
                    Logout
                </button>
            </div>

            <div className="p-4">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {rooms.map(room => (
                        <div key={room.id} className="bg-white p-4 rounded shadow hover:shadow-md">
                            <h3 className="font-bold text-lg">{room.name}</h3>
                            <p className="text-gray-600 text-sm">{room.description}</p>
                            <div className="mt-2 text-xs text-gray-500">
                                Members: {room._count.members} | Messages: {room._count.messages}
                            </div>
                            <button
                                onClick={() => joinRoom(room.id)}
                                className="mt-3 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 w-full"
                            >
                                Join Room
                            </button>
                        </div>
                    ))}
                </div>

                {rooms.length === 0 && (
                    <div className="text-center mt-8">
                        <p className="text-gray-500">You haven't joined any rooms yet.</p>
                        <button
                            onClick={() => navigate('/')}
                            className="mt-4 bg-green-500 text-white px-6 py-2 rounded"
                        >
                            Create or Join a Room
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;