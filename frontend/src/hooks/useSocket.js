import { io } from "socket.io-client";
import { SOCKET_URL } from "../config/api";

const useSocket = (token) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (token) {
      const newSocket = io(SOCKET_URL, {
        auth: {
          token: token,
        },
        transports: ["websocket", "polling"],
      });

      // ...rest of your socket logic...
    }
  }, [token]);

  return { socket, isConnected };
};

export default useSocket;
