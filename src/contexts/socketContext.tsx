"use client";
import { MessagePayload } from "@/types/message";
import {
  createContext,
  FC,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { io, Socket } from "socket.io-client";
import { useUser } from "./userContext";
import { set } from "zod";

interface ISocketContext {
  onMessage: (callback: (payload: MessagePayload) => void) => void;
  onUserStatus: (
    callback: (payload: { userId: string; status: string }) => void
  ) => void;
  userStatuses: Record<string, string>;
}

interface SocketProviderProps {
  children: ReactNode;
}

const SocketContext = createContext<ISocketContext | null>(null);

export const useSocket = () => {
  const state = useContext(SocketContext);
  if (!state) {
    throw new Error(
      "state is undefined, please wrap your component with SocketProvider"
    );
  }
  return state;
};

export const SocketProvider: FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [userStatuses, setUserStatuses] = useState<Record<string, string>>({});

  const { user } = useUser();

  // Store offline timeouts for users to debounce offline status updates
  const offlineTimeouts = useRef<Record<string, NodeJS.Timeout>>({});

  const onMessage = useCallback(
    (callback: (payload: MessagePayload) => void) => {
      if (!socket) return;

      socket.off("message:receive");

      socket.on("message:receive", callback);

      return () => {
        socket.off("message:receive", callback);
      };
    },
    [socket]
  );

  const onUserStatus = useCallback(
    (callback: (payload: { userId: string; status: string }) => void) => {
      if (!socket) return;

      // Remove any existing listeners first
      // socket.off("user:status");

      // Add the new listener
      socket.on("user:status", callback);

      // return () => {
      //   // Clean up the listener when the component unmounts
      //   socket.off("user:status", callback);
      // };
    },

    [socket]
  );

  useEffect(() => {
    if (!socket) return;

    const handler = ({
      userId,
      status,
    }: {
      userId: string;
      status: string;
    }) => {
      if (status === "offline") {
        // Clear any existing timeout
        if (offlineTimeouts.current[userId]) {
          clearTimeout(offlineTimeouts.current[userId]);
        }

        // Delay offline status by 3 seconds to prevent flicker on quick reconnects
        offlineTimeouts.current[userId] = setTimeout(() => {
          setUserStatuses((prev) => ({ ...prev, [userId]: "offline" }));
          delete offlineTimeouts.current[userId];
        }, 3000);
      } else {
        // If user comes online, clear any pending offline timeout immediately
        if (offlineTimeouts.current[userId]) {
          clearTimeout(offlineTimeouts.current[userId]);
          delete offlineTimeouts.current[userId];
        }
        setUserStatuses((prev) => ({ ...prev, [userId]: "online" }));
      }
    };

    socket.on("user:status", handler);

    return () => {
      // Clear all timeouts on cleanup
      Object.values(offlineTimeouts.current).forEach(clearTimeout);
      offlineTimeouts.current = {};
      socket.off("user:status", handler);
    };
  }, [socket]);

  useEffect(() => {
    if (!user?.userId) return;

    // Clean up existing socket if any
    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
      setSocket(null);
    }

    // Create a new socket connection
    console.log("Creating new socket connection to user:", user.userId);

    const _socket: Socket = io("http://localhost:5000", {
      withCredentials: true,
      forceNew: true,
    });

    setSocket(_socket);

    _socket.on("connect", () => {
      console.log("Socket connected:", _socket.id);

      // Emit user connection event with userId
      _socket.emit("user:connect", user.userId);
    });

    _socket.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    // handle reconnection attempts
    _socket.on("reconnect", () => {
      console.log("Socket reconnected:", _socket.id);

      // Emit user reconnection event with userId
      _socket.emit("user:connect", user.userId);
    });

    return () => {
      console.log("Cleaning up socket connection");
      Object.values(offlineTimeouts.current).forEach(clearTimeout);
      offlineTimeouts.current = {};
      _socket.removeAllListeners(); // Remove all listeners
      _socket.disconnect();
      setSocket(null);
      setUserStatuses({}); // Clear user statuses
    };
  }, [user?.userId]);

  return (
    <SocketContext.Provider value={{ onMessage, onUserStatus, userStatuses }}>
      {children}
    </SocketContext.Provider>
  );
};
