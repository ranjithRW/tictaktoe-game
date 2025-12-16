import { useState, useEffect } from 'react';
import { supabase, Room } from '../lib/supabase';
import { checkWinner, checkDraw } from '../lib/gameLogic';
import { GameBoard } from './GameBoard';
import { Chat } from './Chat';
import { ArrowLeft, Users, Eye, Trophy, RefreshCw } from 'lucide-react';

interface GameRoomProps {
  roomId: string;
  userId: string;
  username: string;
  role: 'player' | 'spectator';
  onLeave: () => void;
}

export function GameRoom({ roomId, userId, username, role, onLeave }: GameRoomProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [playerSymbol, setPlayerSymbol] = useState<'X' | 'O' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRoom();

    const channel = supabase
      .channel(`room_${roomId}`)
      .on('postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`
        },
        (payload) => {
          setRoom(payload.new as Room);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  const loadRoom = async () => {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', roomId)
      .single();

    if (!error && data) {
      setRoom(data);

      if (role === 'player') {
        if (!data.player1_id) {
          await joinAsPlayer(1);
        } else if (!data.player2_id && data.player1_id !== userId) {
          await joinAsPlayer(2);
        } else if (data.player1_id === userId) {
          setPlayerSymbol('X');
        } else if (data.player2_id === userId) {
          setPlayerSymbol('O');
        }
      }
    }
    setLoading(false);
  };

  const joinAsPlayer = async (position: 1 | 2) => {
    const field = position === 1 ? 'player1_id' : 'player2_id';
    const symbol = position === 1 ? 'X' : 'O';

    const updates: Record<string, string> = { [field]: userId };

    if (position === 2) {
      updates.status = 'playing';
      updates.current_turn = 'player1';
    }

    const { data } = await supabase
      .from('rooms')
      .update(updates)
      .eq('id', roomId)
      .select()
      .single();

    if (data) {
      setPlayerSymbol(symbol);
      setRoom(data);
    }
  };

  const makeMove = async (row: number, col: number) => {
    if (!room || !playerSymbol) return;

    const currentPlayer = playerSymbol === 'X' ? 'player1' : 'player2';
    if (room.current_turn !== currentPlayer) return;

    const newBoard = room.board.map(r => [...r]);
    newBoard[row][col] = playerSymbol;

    const winner = checkWinner(newBoard);
    const isDraw = !winner && checkDraw(newBoard);

    const updates: Record<string, unknown> = {
      board: newBoard,
      current_turn: playerSymbol === 'X' ? 'player2' : 'player1',
      updated_at: new Date().toISOString()
    };

    if (winner) {
      updates.winner = userId;
      updates.status = 'finished';
    } else if (isDraw) {
      updates.winner = 'draw';
      updates.status = 'finished';
    }

    await supabase
      .from('rooms')
      .update(updates)
      .eq('id', roomId);
  };

  const resetGame = async () => {
    if (!room) return;

    const emptyBoard = [
      [null, null, null],
      [null, null, null],
      [null, null, null]
    ];

    await supabase
      .from('rooms')
      .update({
        board: emptyBoard,
        current_turn: 'player1',
        winner: null,
        status: 'playing',
        updated_at: new Date().toISOString()
      })
      .eq('id', roomId);
  };

  if (loading || !room) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg">Loading game...</div>
      </div>
    );
  }

  const isMyTurn = room.current_turn === (playerSymbol === 'X' ? 'player1' : 'player2');
  const isSpectator = role === 'spectator';

  const getStatusMessage = () => {
    if (room.winner) {
      if (room.winner === 'draw') return 'Game ended in a draw!';
      if (room.winner === userId) return 'You won!';
      return 'You lost!';
    }

    if (room.status === 'waiting') return 'Waiting for another player...';
    if (isSpectator) return 'Spectating';
    if (isMyTurn) return "Your turn!";
    return "Opponent's turn...";
  };

  const spectatorCount = room.status === 'playing' ? 'Live' : '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onLeave}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <ArrowLeft size={20} />
            Back to Lobby
          </button>

          <div className="flex items-center gap-4">
            {isSpectator && (
              <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow">
                <Eye size={20} className="text-gray-600" />
                <span className="font-semibold">Spectator</span>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-800">{room.name}</h2>
            <div className="flex items-center gap-4">
              {room.status === 'finished' && (room.player1_id || room.player2_id) && (
                <button
                  onClick={resetGame}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <RefreshCw size={18} />
                  New Game
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center mb-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <div className="text-sm text-gray-600">Player 1 (X)</div>
              <div className="font-bold text-blue-600">
                {room.player1_id ? (room.player1_id === userId ? 'You' : 'Opponent') : 'Waiting...'}
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <div className={`text-lg font-bold ${
                  room.winner ? 'text-green-600' :
                  isMyTurn && !isSpectator ? 'text-blue-600' : 'text-gray-600'
                }`}>
                  {room.winner && room.winner !== 'draw' && <Trophy className="inline mb-1" size={24} />}
                  {getStatusMessage()}
                </div>
                {spectatorCount && (
                  <div className="text-sm text-gray-500 flex items-center justify-center gap-1 mt-1">
                    <Users size={16} />
                    {spectatorCount}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-red-50 rounded-lg">
              <div className="text-sm text-gray-600">Player 2 (O)</div>
              <div className="font-bold text-red-600">
                {room.player2_id ? (room.player2_id === userId ? 'You' : 'Opponent') : 'Waiting...'}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <GameBoard
              board={room.board}
              onCellClick={makeMove}
              isMyTurn={isMyTurn}
              isSpectator={isSpectator}
              winner={room.winner}
            />
          </div>

          <div>
            <Chat roomId={roomId} userId={userId} username={username} />
          </div>
        </div>
      </div>
    </div>
  );
}
