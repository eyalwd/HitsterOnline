import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { socket } from '../socket';

export default function Lobby() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [players, setPlayers] = useState([]);
  
  const nickname = location.state?.nickname;

  useEffect(() => {
    if (!nickname) {
      navigate('/');
      return;
    }
    
    socket.connect();
    socket.emit('joinRoom', { roomId, nickname });

    socket.on('joinError', (msg) => {
      alert(msg);
      navigate('/');
    });

    socket.on('roomUpdate', (roomPlayers) => {
      setPlayers(roomPlayers);
    });

    socket.on('gameStarted', () => {
      navigate(`/game/${roomId}`);
    });

    return () => {
      socket.off('roomUpdate');
      socket.off('gameStarted');
    };
  }, [roomId, nickname, navigate]);

  const handleStartGame = () => {
    socket.emit('startGame', roomId);
  };

  // URL to share
  const joinUrl = `${window.location.origin}/room/${roomId}`;

  return (
    <div className="container animate-fade-in">
      <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem', marginTop: '2rem' }}>
        <p style={{ color: 'var(--text-muted)' }}>Scan to join, or enter the code on the home screen.</p>
        
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <QRCodeSVG value={joinUrl} size={200} />
          <h2 style={{ margin: 0, color: '#0f172a', letterSpacing: '0.4rem', fontSize: '2rem' }}>{roomId}</h2>
        </div>

        <div style={{ width: '100%' }}>
          <h3>Players Joined:</h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {players.length > 0 ? players.map((p, idx) => (
              <li key={idx} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--glass-border)' }}>
                {p.nickname} {p.id === socket.id ? '(You)' : ''}
              </li>
            )) : (
              <li style={{ color: 'var(--text-muted)' }}>Waiting for players...</li>
            )}
          </ul>
        </div>

        {players.length > 0 && players[0].id === socket.id && (
          <button className="btn-primary" onClick={handleStartGame} style={{ width: '100%' }}>
            Start Game
          </button>
        )}
      </div>
    </div>
  );
}
