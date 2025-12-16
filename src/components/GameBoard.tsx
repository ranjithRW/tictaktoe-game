import { Board } from '../lib/gameLogic';
import { X, Circle } from 'lucide-react';

interface GameBoardProps {
  board: Board;
  onCellClick: (row: number, col: number) => void;
  isMyTurn: boolean;
  isSpectator: boolean;
  winner: string | null;
}

export function GameBoard({ board, onCellClick, isMyTurn, isSpectator, winner }: GameBoardProps) {
  const renderCell = (value: string | null, row: number, col: number) => {
    const isDisabled = !isMyTurn || isSpectator || winner !== null || value !== null;

    return (
      <button
        key={`${row}-${col}`}
        onClick={() => !isDisabled && onCellClick(row, col)}
        disabled={isDisabled}
        className={`
          aspect-square bg-white rounded-lg shadow-md flex items-center justify-center
          transition-all duration-200 border-4 border-gray-100
          ${!isDisabled ? 'hover:border-blue-300 hover:shadow-lg cursor-pointer' : 'cursor-not-allowed'}
          ${value ? 'border-gray-200' : ''}
        `}
      >
        {value === 'X' && <X size={64} className="text-blue-500" strokeWidth={3} />}
        {value === 'O' && <Circle size={64} className="text-red-500" strokeWidth={3} />}
      </button>
    );
  };

  return (
    <div className="grid grid-cols-3 gap-4 p-6 bg-gray-50 rounded-xl">
      {board.map((row, rowIndex) =>
        row.map((cell, colIndex) => renderCell(cell, rowIndex, colIndex))
      )}
    </div>
  );
}
