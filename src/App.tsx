import { useState, useEffect } from 'react';
import { Lobby } from './components/Lobby';
import { GameRoom } from './components/GameRoom';
import { User } from 'lucide-react';

type Screen =
  | { type: 'username' }
  | { type: 'lobby' }
  | { type: 'game'; roomId: string; role: 'player' | 'spectator' };

function App() {
  const [screen, setScreen] = useState<Screen>({ type: 'username' });
  const [username, setUsername] = useState('');
  const [userId] = useState(() => `user_${Math.random().toString(36).substr(2, 9)}`);
  const [inputName, setInputName] = useState('');

  useEffect(() => {
    const savedUsername = localStorage.getItem('tictactoe_username');
    if (savedUsername) {
      setUsername(savedUsername);
      setScreen({ type: 'lobby' });
    }
  }, []);

  const handleSetUsername = () => {
    if (inputName.trim()) {
      localStorage.setItem('tictactoe_username', inputName.trim());
      setUsername(inputName.trim());
      setScreen({ type: 'lobby' });
    }
  };

  const handleJoinRoom = (roomId: string, role: 'player' | 'spectator') => {
    setScreen({ type: 'game', roomId, role });
  };

  const handleLeaveRoom = () => {
    setScreen({ type: 'lobby' });
  };

  if (screen.type === 'username') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
          <div className="text-center mb-6">
            <div className="inline-block p-4 bg-blue-100 rounded-full mb-4">
              <User size={48} className="text-blue-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Welcome to Tic-Tac-Toe</h1>
            <p className="text-gray-600">Enter your name to start playing</p>
          </div>

          <div className="space-y-4">
            <input
              type="text"
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSetUsername()}
              placeholder="Your name..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <button
              onClick={handleSetUsername}
              className="w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-semibold"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen.type === 'lobby') {
    return <Lobby onJoinRoom={handleJoinRoom} username={username} />;
  }

  if (screen.type === 'game') {
    return (
      <GameRoom
        roomId={screen.roomId}
        userId={userId}
        username={username}
        role={screen.role}
        onLeave={handleLeaveRoom}
      />
    );
  }

  return null;
}

export default App;
