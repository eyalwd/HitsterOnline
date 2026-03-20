import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import '../styles/main.css';

export default function Board() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [gameState, setGameState] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const audioRef = useRef(null);
  const [hasPlayed, setHasPlayed] = useState(false);

  useEffect(() => {
    if (!socket.connected) {
      navigate('/');
      return;
    }

    socket.emit('requestGameState', roomId);

    socket.on('gameStateUpdate', (state) => {
      setGameState(state);
      setFeedback(null);
    });

    socket.on('placementResult', ({ correct }) => {
      setFeedback(correct ? "Correct!" : "Incorrect! Next player's turn.");
    });

    socket.on('gameOver', (winner) => {
      alert(`Game Over! Winner is ${winner}`);
      navigate('/');
    });

    return () => {
      socket.off('gameStateUpdate');
      socket.off('placementResult');
      socket.off('gameOver');
    };
  }, [navigate, roomId]);

  // Load new raw audio whenever active song rotates!
  useEffect(() => {
    if (audioRef.current && gameState?.currentSong) {
      audioRef.current.src = gameState.currentSong.preview_url;
      audioRef.current.load();
      setHasPlayed(false);
    }
  }, [gameState?.currentSong]);

  const handlePlaySong = () => {
    if (!isMyTurn) return;
    if (audioRef.current && !hasPlayed) {
      audioRef.current.play().catch(err => {
         console.error("Safari Audio Play Error:", err);
         alert("Your browser strictly blocked playback. Please click the page first!");
      });
      setHasPlayed(true);
    }
  };

  const handleDragStart = (e) => {
    e.dataTransfer.setData('text/plain', 'currentSong');
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, index) => {
    e.preventDefault();
    if (!isMyTurn) return;
    const data = e.dataTransfer.getData('text/plain');
    if (data === 'currentSong') {
      socket.emit('placeSong', { roomId, targetIndex: index });
    }
  };

  if (!gameState) {
    return <div className="container" style={{ textAlign: 'center', color: 'white' }}><h2>Loading Game...</h2></div>;
  }

  const myPlayer = gameState.players.find(p => p.id === socket.id);
  const currentPlayer = gameState.players[gameState.turnIndex];
  const isMyTurn = currentPlayer?.id === socket.id;

  const rivals = gameState.players.filter(p => p.id !== socket.id);
  const rival1 = rivals[0]; const rival2 = rivals[1]; const rival3 = rivals[2];

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', padding: '1rem', boxSizing: 'border-box' }}>
      
      {/* Absolute Feedback Banner */}
      {feedback && (
        <div style={{ position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 100, background: feedback === 'Correct!' ? 'var(--success)' : 'var(--error)', padding: '1rem 3rem', borderRadius: '50px', fontWeight: 'bold', color: 'white', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
          {feedback}
        </div>
      )}

      {/* RIVAL 1 (TOP) */}
      {rival1 && (
        <div className="glass-card" style={{ position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', padding: '1rem 2rem', textAlign: 'center', zIndex: 10 }}>
          <h4 style={{ margin: '0 0 5px 0' }}>{rival1.nickname}</h4>
          <div style={{ color: 'var(--primary-accent)', fontWeight: 'bold' }}>Cards: {rival1.timeline?.length || 0} / 10</div>
          <div style={{ display: 'flex', gap: '4px', marginTop: '8px', overflowX: 'auto', maxWidth: '300px' }}>
            {rival1.timeline?.map((s, i) => (
              <div key={i} style={{ width: '35px', height: '45px', background: 'var(--primary-accent)', borderRadius: '4px', fontSize: '0.6rem', color: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>
                {s.year}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RIVAL 2 (RIGHT) */}
      {rival2 && (
        <div className="glass-card" style={{ position: 'absolute', top: '50%', right: '20px', transform: 'translateY(-50%)', padding: '1rem', textAlign: 'center', width: '120px', zIndex: 10 }}>
          <h4 style={{ margin: '0 0 5px 0' }}>{rival2.nickname}</h4>
          <div style={{ color: 'var(--primary-accent)', fontWeight: 'bold' }}>Cards: {rival2.timeline?.length || 0} / 10</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px', overflowY: 'auto', maxHeight: '180px', alignItems: 'center' }}>
            {rival2.timeline?.map((s, i) => (
              <div key={i} style={{ width: '45px', height: '35px', background: 'var(--primary-accent)', borderRadius: '4px', fontSize: '0.6rem', color: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>
                {s.year}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RIVAL 3 (LEFT) */}
      {rival3 && (
        <div className="glass-card" style={{ position: 'absolute', top: '50%', left: '20px', transform: 'translateY(-50%)', padding: '1rem', textAlign: 'center', width: '120px', zIndex: 10 }}>
          <h4 style={{ margin: '0 0 5px 0' }}>{rival3.nickname}</h4>
          <div style={{ color: 'var(--primary-accent)', fontWeight: 'bold' }}>Cards: {rival3.timeline?.length || 0} / 10</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px', overflowY: 'auto', maxHeight: '180px', alignItems: 'center' }}>
            {rival3.timeline?.map((s, i) => (
              <div key={i} style={{ width: '45px', height: '35px', background: 'var(--primary-accent)', borderRadius: '4px', fontSize: '0.6rem', color: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>
                {s.year}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CENTER: ACTIVE SONG CARD & NATIVE SAFARI-PROOF PLAY BUTTON */}
      <div style={{ position: 'absolute', top: '45%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 20, display: 'flex', alignItems: 'center', gap: '1.5rem', transition: 'all 0.3s' }}>
        
        {/* Flawless Safari `<audio>` powered Native Rect Play Button */}
        {gameState.currentSong && (
          <div style={{ position: 'relative', width: '90px', height: '90px' }}>
             <button 
               className="animate-fade-in"
               onClick={handlePlaySong}
               disabled={hasPlayed || !isMyTurn}
               style={{ 
                 position: 'absolute', top: 0, left: 0,
                 width: '90px', height: '90px', borderRadius: '50%', 
                 background: (hasPlayed || !isMyTurn) ? '#555' : 'var(--primary-accent)', 
                 color: 'white', border: 'none', 
                 fontSize: '3.5rem', fontWeight: 'bold', 
                 boxShadow: (hasPlayed || !isMyTurn) ? 'none' : '0 0 20px rgba(99,102,241,0.5)',
                 transition: 'all 0.3s', cursor: (hasPlayed || !isMyTurn) ? 'not-allowed' : 'pointer',
                 display: 'flex', alignItems: 'center', justifyContent: 'center', paddingLeft: '10px'
               }}
             >
               ▶
             </button>
             <audio ref={audioRef} style={{ display: 'none' }} />
          </div>
        )}

        {/* The purely aesthetic dragging-card (Completely cleansed of embedded iframes!) */}
        <div 
          className="glass-card" 
          draggable={isMyTurn && !!gameState.currentSong}
          onDragStart={handleDragStart}
          style={{ 
            cursor: isMyTurn ? 'grab' : 'default', 
            padding: '1.5rem', 
            width: '260px', height: '220px',
            boxShadow: isMyTurn ? '0 0 30px rgba(99,102,241,0.6)' : '0 10px 30px rgba(0,0,0,0.3)',
            border: isMyTurn ? '2px solid var(--primary-accent)' : '1px solid var(--glass-border)',
            touchAction: isMyTurn ? 'none' : 'auto',
            WebkitUserDrag: isMyTurn ? 'element' : 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'
          }}
        >
          <h3 style={{ margin: '0 0 1rem 0', color: isMyTurn ? 'var(--primary-accent)' : 'white', textAlign: 'center' }}>
            {isMyTurn ? "Your turn! (Drag me)" : "Active Song"}
          </h3>
          <div style={{ fontSize: '6rem', fontWeight: 'bold', textShadow: '0 0 10px rgba(255,255,255,0.2)' }}>?</div>
        </div>
      </div>

      {/* BOTTOM: MY TIMELINE */}
      <div className="glass-card" style={{ position: 'absolute', bottom: '20px', left: '20px', right: '20px', height: '260px', padding: '1rem', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
           <h3 style={{ margin: 0 }}>My Timeline ({myPlayer?.timeline?.length || 0}/10)</h3>
           {isMyTurn && <div style={{ color: 'var(--primary-accent)', fontWeight: 'bold' }}>Drag the "? card" down into the correct slot!</div>}
        </div>

        <div style={{ display: 'flex', overflowX: 'auto', paddingBottom: '1rem', width: '100%', flex: 1, alignItems: 'center' }}>
          
          <DropZone onDrop={(e) => handleDrop(e, 0)} onDragOver={handleDragOver} active={isMyTurn} />

          {myPlayer?.timeline?.map((song, idx) => (
            <React.Fragment key={idx}>
              <div style={compactCardStyle}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>💿</div>
                <strong style={{ fontSize: '0.9rem', marginBottom: '0.2rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{song.name}</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: 'auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.artist}</span>
                <div style={{ marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--glass-border)', color: 'var(--primary-accent)', fontWeight: '900', fontSize: '1.2rem' }}>
                  {song.year}
                </div>
              </div>
              
              <DropZone onDrop={(e) => handleDrop(e, idx + 1)} onDragOver={handleDragOver} active={isMyTurn} />
            </React.Fragment>
          ))}
        </div>
      </div>

    </div>
  );
}

const DropZone = ({ onDrop, onDragOver, active }) => (
  <div 
    onDrop={onDrop} 
    onDragOver={onDragOver}
    style={{
      minWidth: active ? '60px' : '20px',
      height: '180px',
      border: active ? '2px dashed var(--primary-accent)' : 'none',
      borderRadius: '12px',
      background: active ? 'rgba(99,102,241,0.1)' : 'transparent',
      transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: active ? 'var(--primary-accent)' : 'transparent',
      fontSize: '2rem',
      fontWeight: 'bold',
      margin: '0 0.5rem',
      flexShrink: 0
    }}
  >
    {active ? "↓" : ""}
  </div>
);

const compactCardStyle = {
  width: '130px',
  height: '180px',
  background: 'linear-gradient(145deg, rgba(255,255,255,0.1), rgba(255,255,255,0.02))',
  border: '1px solid var(--glass-border)',
  borderRadius: '12px',
  padding: '1rem',
  display: 'flex',
  flexDirection: 'column',
  textAlign: 'center',
  boxShadow: '0 8px 16px rgba(0,0,0,0.3)',
  flexShrink: 0
};
