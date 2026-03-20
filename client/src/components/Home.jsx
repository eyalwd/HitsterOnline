import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';

export default function Home() {
  const [roomId, setRoomId] = useState('');
  const [nickname, setNickname] = useState('');
  const navigate = useNavigate();

  const handleCreateRoom = () => {
    if (!nickname) {
      alert("Please enter a nickname first.");
      return;
    }
    // Room creation logic via socket
    const newRoomId = Math.floor(1000 + Math.random() * 9000).toString();
    navigate(`/room/${newRoomId}`, { state: { nickname } });
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (!nickname || !roomId) {
      alert("Please enter nickname and room ID.");
      return;
    }
    navigate(`/room/${roomId}`, { state: { nickname } });
  };

  return (
    <div className="container animate-fade-in">
      <h1>Hitster Online</h1>
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%', maxWidth: '400px' }}>
        <input 
          type="text" 
          placeholder="Your Nickname" 
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
        />
        
        <button className="btn-primary" onClick={handleCreateRoom}>
          Create New Game
        </button>

        <div style={{ textAlign: 'center', margin: '1rem 0', color: 'var(--text-muted)' }}>OR</div>

        <form onSubmit={handleJoinRoom} style={{ display: 'flex', gap: '1rem' }}>
          <input 
            type="text" 
            placeholder="Room Code (4 Digits)" 
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn-primary">Join</button>
        </form>
      </div>
    </div>
  );
}
