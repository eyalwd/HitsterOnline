import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { getRoom, createRoom, joinRoom, leaveRoom, startGame, placeSong } from './gameManager.js';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3001;

app.get('/', (req, res) => {
  res.send('Hitster Online API is running.');
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('joinRoom', ({ roomId, nickname }) => {
    socket.join(roomId);
    const roomResult = joinRoom(roomId, { id: socket.id, nickname });
    if (roomResult.error) {
       socket.emit('joinError', roomResult.error);
       socket.leave(roomId);
       return;
    }
    io.to(roomId).emit('roomUpdate', roomResult.players);
  });

  socket.on('startGame', (roomId) => {
    const room = startGame(roomId);
    if (room) {
      io.to(roomId).emit('gameStarted');
      io.to(roomId).emit('gameStateUpdate', room);
    }
  });

  socket.on('requestGameState', (roomId) => {
    const room = getRoom(roomId);
    if (room && room.status === 'playing') {
      socket.emit('gameStateUpdate', room);
    }
  });

  socket.on('placeSong', ({ roomId, targetIndex }) => {
    const result = placeSong(roomId, socket.id, targetIndex);
    if (result) {
      io.to(roomId).emit('gameStateUpdate', result.room);
      if (result.gameOver) {
        io.to(roomId).emit('gameOver', result.room.winner);
      } else {
        socket.emit('placementResult', { correct: result.correct });
      }
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    // We would need to search which room the player was in to remove them properly.
    // For now, simpler game engine doesn't strictly handle mid-game disconnects extensively
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
