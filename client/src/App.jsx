import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './components/Home'
import Lobby from './components/Lobby'
import Board from './components/Board'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/room/:roomId" element={<Lobby />} />
        <Route path="/game/:roomId" element={<Board />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
