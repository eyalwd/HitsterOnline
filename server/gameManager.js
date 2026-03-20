// gameManager.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// We will load the mocked or real songs here.
let songsDB = [];
try {
  const dataPath = path.join(__dirname, 'data', 'songs.json');
  if (fs.existsSync(dataPath)) {
    songsDB = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  } else {
    // Generate some mock songs if file doesn't exist
    songsDB = Array.from({ length: 50 }).map((_, i) => ({
      id: `song_${i}`,
      name: `Mock Song ${i}`,
      artist: `Artist ${i % 5}`,
      year: 1980 + Math.floor(Math.random() * 40),
      preview_url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
    }));
  }
} catch (e) {
  console.error("Failed to load songsDB", e);
}

// Memory store for rooms
const rooms = {};

export function getRoom(roomId) {
  return rooms[roomId];
}

export function createRoom(roomId) {
  if (!rooms[roomId]) {
    rooms[roomId] = {
      id: roomId,
      players: [],
      status: 'waiting',
      deck: shuffle([...songsDB]),
      currentSong: null,
      turnIndex: 0
    };
  }
  return rooms[roomId];
}

export function joinRoom(roomId, player) {
  let room = rooms[roomId];
  if (!room) {
    room = createRoom(roomId);
  }
  // Prevent duplicate joins and enforce max 4 players
  if (!room.players.find(p => p.id === player.id)) {
    if (room.players.length >= 4) {
      return { error: 'Room is full! Maximum 4 players allowed.' };
    }
    const newPlayer = {
      ...player,
      timeline: []
    };
    room.players.push(newPlayer);
  }
  return room;
}

export function leaveRoom(roomId, socketId) {
  const room = rooms[roomId];
  if (room) {
    room.players = room.players.filter(p => p.id !== socketId);
    if (room.players.length === 0) {
      delete rooms[roomId]; // Cleanup empty room
    }
  }
  return room;
}

export function startGame(roomId) {
  const room = rooms[roomId];
  if (!room || room.players.length === 0) return null;
  
  room.status = 'playing';
  
  // Give each player 1 starting song
  room.players.forEach(p => {
    p.timeline = [room.deck.pop()];
  });
  
  room.currentSong = room.deck.pop();
  room.turnIndex = 0;
  
  return room;
}

export function placeSong(roomId, socketId, targetIndex) {
  const room = rooms[roomId];
  if (!room || room.status !== 'playing') return false;
  
  const currentPlayer = room.players[room.turnIndex];
  if (currentPlayer.id !== socketId) return false; // Not their turn
  
  const song = room.currentSong;
  const timeline = currentPlayer.timeline;
  
  // Validate placement
  // targetIndex is the index where the song should be inserted
  // year must be >= previous song year and <= next song year
  let prevYear = targetIndex > 0 ? timeline[targetIndex - 1].year : -Infinity;
  let nextYear = targetIndex < timeline.length ? timeline[targetIndex].year : Infinity;
  
  if (song.year >= prevYear && song.year <= nextYear) {
    // Correct!
    timeline.splice(targetIndex, 0, song);
    
    // Check win condition
    if (timeline.length >= 10) {
      room.status = 'finished';
      room.winner = currentPlayer.nickname;
      return { room, correct: true, gameOver: true };
    }
    
    nextTurn(room);
    return { room, correct: true, gameOver: false };
  } else {
    // Incorrect! Discard song and move to next player
    nextTurn(room);
    return { room, correct: false, gameOver: false };
  }
}

function nextTurn(room) {
  room.turnIndex = (room.turnIndex + 1) % room.players.length;
  room.currentSong = room.deck.pop();
}

function shuffle(array) {
  let currentIndex = array.length, randomIndex;
  while (currentIndex > 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}
