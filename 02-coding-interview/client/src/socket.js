import { io } from "socket.io-client";

export const initSocket = async () => {
  const options = {
    "force new connection": true,
    reconnectionAttempts: "Infinity",
    timeout: 10000,
    transports: ["websocket"],
  };

  // In production (docker), undefined URL defaults to window.location
  // In dev, we explicitly point to localhost:3001
  const backendUrl = import.meta.env.PROD ? undefined : "http://localhost:3001";

  return io(backendUrl, options);
};
