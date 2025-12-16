/*
  # Multiplayer Tic-Tac-Toe with Spectator Mode

  1. New Tables
    - `rooms`
      - `id` (uuid, primary key) - Unique room identifier
      - `name` (text) - Room name for display
      - `status` (text) - Game status: 'waiting', 'playing', 'finished'
      - `player1_id` (text) - Player 1 identifier
      - `player2_id` (text) - Player 2 identifier
      - `current_turn` (text) - Current player's turn (player1 or player2)
      - `winner` (text) - Winner identifier or 'draw'
      - `board` (jsonb) - 3x3 board state array
      - `created_at` (timestamptz) - Room creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp
    
    - `chat_messages`
      - `id` (uuid, primary key) - Message identifier
      - `room_id` (uuid, foreign key) - Reference to room
      - `user_id` (text) - User identifier
      - `username` (text) - Display name
      - `message` (text) - Chat message content
      - `created_at` (timestamptz) - Message timestamp

  2. Security
    - Enable RLS on all tables
    - Allow anyone to read rooms (public game)
    - Allow anyone to insert/update rooms (simplified for demo)
    - Allow anyone to read/insert chat messages
*/

-- Create rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  status text NOT NULL DEFAULT 'waiting',
  player1_id text,
  player2_id text,
  current_turn text,
  winner text,
  board jsonb DEFAULT '[[null,null,null],[null,null,null],[null,null,null]]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create chat_messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  username text NOT NULL,
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rooms (public access for demo)
CREATE POLICY "Anyone can view rooms"
  ON rooms FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create rooms"
  ON rooms FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update rooms"
  ON rooms FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- RLS Policies for chat_messages
CREATE POLICY "Anyone can view chat messages"
  ON chat_messages FOR SELECT
  USING (true);

CREATE POLICY "Anyone can send chat messages"
  ON chat_messages FOR INSERT
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_chat_messages_room_id ON chat_messages(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);