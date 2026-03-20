import { io } from 'socket.io-client';

const hostInfo = window.location.hostname;
const URL = import.meta.env.VITE_API_URL || `http://${hostInfo}:3001`;
export const socket = io(URL, { autoConnect: false });
