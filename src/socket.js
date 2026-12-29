import { io } from "socket.io-client";

export const socket = io("https://codecollab-yn86.onrender.com", {
    autoConnect: false
});