import { useState, useEffect } from 'react';
import { supabase, Room } from '../lib/supabase';
import { Plus, Users, Play } from 'lucide-react';

interface LobbyProps {
  onJoinRoom: (roomId: string, role: 'player' | 'spectator') => void;
  username: string;
}

export function Lobby({ onJoinRoom, username }: LobbyProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomName, setRoomName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRooms();

    const channel = supabase
      .channel('rooms_changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'rooms' },
        () => {
          loadRooms();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadRooms = async () => {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRooms(data);
    }
    setLoading(false);
  };

  const createRoom = async () => {
    if (!roomName.trim()) return;

    const { data, error } = await supabase
      .from('rooms')
      .insert({
        name: roomName,
        status: 'waiting'
      })
      .select()
      .single();

    if (!error && data) {
      setRoomName('');
      onJoinRoom(data.id, 'player');
    }
  };

  const getRoomPlayerCount = (room: Room) => {
    let count = 0;
    if (room.player1_id) count++;
    if (room.player2_id) count++;
    return count;
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      waiting: 'bg-yellow-100 text-yellow-800',
      playing: 'bg-green-100 text-green-800',
      finished: 'bg-gray-100 text-gray-800'
    };
    return badges[status as keyof typeof badges] || badges.waiting;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg">Loading rooms...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-gray-800 mb-2">Tic-Tac-Toe Online</h1>
          <p className="text-gray-600">Playing as: <span className="font-semibold">{username}</span></p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold mb-4 text-gray-800">Create New Room</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && createRoom()}
              placeholder="Enter room name..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={createRoom}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
            >
              <Plus size={20} />
              Create
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold mb-4 text-gray-800">Available Rooms</h2>
          <div className="space-y-3">
            {rooms.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No rooms available. Create one to get started!</p>
            ) : (
              rooms.map((room) => (
                <div
                  key={room.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Users size={20} />
                      <span>{getRoomPlayerCount(room)}/2</span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">{room.name}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${getStatusBadge(room.status)}`}>
                        {room.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {room.status !== 'finished' && getRoomPlayerCount(room) < 2 && (
                      <button
                        onClick={() => onJoinRoom(room.id, 'player')}
                        className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
                      >
                        <Play size={18} />
                        Join
                      </button>
                    )}
                    <button
                      onClick={() => onJoinRoom(room.id, 'spectator')}
                      className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
                    >
                      <Users size={18} />
                      Spectate
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
