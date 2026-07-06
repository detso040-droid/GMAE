import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  deleteField,
} from 'firebase/firestore';
import { PHRASES, VEHICLES, VehicleType } from '../data';
import {
  Users,
  Copy,
  Check,
  Play,
  RotateCcw,
  Flame,
  AlertTriangle,
  ChevronRight,
  LogOut,
  Trophy,
} from 'lucide-react';

interface PlayerData {
  name: string;
  progress: number;
  wpm: number;
  isHost: boolean;
  finished: boolean;
  vehicle: VehicleType;
}

interface Room {
  id: string;
  status: 'waiting' | 'starting' | 'active' | 'finished';
  text: string;
  createdAt: any;
  players: {
    [playerId: string]: PlayerData;
  };
  startTime?: number; // timestamp when game will start or did start
}

interface MultiplayerProps {
  nickname: string;
}

// Generate unique session-based player ID
const getPlayerId = () => {
  let pid = sessionStorage.getItem('typeracer_player_id');
  if (!pid) {
    pid = 'player_' + Math.random().toString(36).substring(2, 11);
    sessionStorage.setItem('typeracer_player_id', pid);
  }
  return pid;
};

export const Multiplayer: React.FC<MultiplayerProps> = ({ nickname }) => {
  const playerId = getPlayerId();

  // Navigation states
  const [roomCode, setRoomCode] = useState('');
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  const [vehicle, setVehicle] = useState<VehicleType>('horse');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Active game typing states
  const [inputVal, setInputVal] = useState('');
  const [startTimeLocal, setStartTimeLocal] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [localWpm, setLocalWpm] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [accuracy, setAccuracy] = useState(100);

  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Firestore real-time listener subscription
  useEffect(() => {
    if (!currentRoom?.id) return;

    const roomRef = doc(db, 'typeracer_rooms', currentRoom.id);
    const unsubscribe = onSnapshot(
      roomRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const roomData = snapshot.data() as Room;
          setCurrentRoom(roomData);

          // Handle Game Status Transitions
          if (roomData.status === 'starting' && roomData.startTime) {
            startCountdownSync(roomData.startTime);
          } else if (roomData.status === 'active') {
            setCountdown(null);
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          } else if (roomData.status === 'waiting') {
            // Reset local typing states if game resets to waiting
            setInputVal('');
            setLocalWpm(0);
            setMistakes(0);
            setAccuracy(100);
            setCountdown(null);
            setStartTimeLocal(null);
          }
        } else {
          // Room deleted or host closed it
          setCurrentRoom(null);
          setError('Үүсгэсэн өрөө хаагдсан байна.');
        }
      },
      (err) => {
        console.error('Room subscription error:', err);
        setError('Өрөөний мэдээлэл авахад алдаа гарлаа.');
      }
    );

    return () => {
      unsubscribe();
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [currentRoom?.id]);

  // Synchronized Countdown calculation
  const startCountdownSync = (targetStartTime: number) => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    const checkCountdown = () => {
      const now = Date.now();
      const diff = Math.ceil((targetStartTime - now) / 1000);

      if (diff <= 0) {
        setCountdown(0);
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

        // Start local typing timers if we are host, trigger database start state transition
        const isHost = currentRoom?.players[playerId]?.isHost;
        if (isHost && currentRoom?.status === 'starting') {
          updateDoc(doc(db, 'typeracer_rooms', currentRoom.id), {
            status: 'active',
          });
        }
        setStartTimeLocal(Date.now());
      } else {
        setCountdown(diff);
      }
    };

    checkCountdown();
    countdownIntervalRef.current = setInterval(checkCountdown, 500);
  };

  // Generate a random uppercase room code
  const generateRoomCode = () => {
    return Math.random().toString(36).substring(2, 7).toUpperCase();
  };

  // CREATE ROOM Action
  const handleCreateRoom = async () => {
    setLoading(true);
    setError(null);
    const code = generateRoomCode();

    // Select random phrase
    const randomPhrase = PHRASES[Math.floor(Math.random() * PHRASES.length)].text;

    const roomData: Room = {
      id: code,
      status: 'waiting',
      text: randomPhrase,
      createdAt: Date.now(),
      players: {
        [playerId]: {
          name: nickname || 'Зочин',
          progress: 0,
          wpm: 0,
          isHost: true,
          finished: false,
          vehicle: vehicle,
        },
      },
    };

    try {
      await setDoc(doc(db, 'typeracer_rooms', code), roomData);
      setCurrentRoom(roomData);
    } catch (err) {
      console.error('Error creating room:', err);
      setError('Өрөө үүсгэхэд алдаа гарлаа. Дахин оролдоно уу.');
    } finally {
      setLoading(false);
    }
  };

  // JOIN ROOM Action
  const handleJoinRoom = async () => {
    const code = roomCode.trim().toUpperCase();
    if (!code) {
      setError('Өрөөний кодыг оруулна уу.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const roomRef = doc(db, 'typeracer_rooms', code);
      const snap = await getDoc(roomRef);

      if (!snap.exists()) {
        setError('Ийм кодтой өрөө олдсонгүй.');
        setLoading(false);
        return;
      }

      const roomData = snap.data() as Room;

      if (roomData.status !== 'waiting') {
        setError('Уучлаарай, уралдаан хэдийнэ эхэлсэн байна.');
        setLoading(false);
        return;
      }

      // Add player to players object
      const updatedPlayers = {
        ...roomData.players,
        [playerId]: {
          name: nickname || 'Зочин',
          progress: 0,
          wpm: 0,
          isHost: false,
          finished: false,
          vehicle: vehicle,
        },
      };

      await updateDoc(roomRef, {
        players: updatedPlayers,
      });

      setCurrentRoom({
        ...roomData,
        players: updatedPlayers,
      });
    } catch (err) {
      console.error('Error joining room:', err);
      setError('Өрөөнд холбогдоход алдаа гарлаа.');
    } finally {
      setLoading(false);
    }
  };

  // HOST: START THE GAME
  const handleStartGame = async () => {
    if (!currentRoom) return;

    try {
      // Trigger synced countdown: starting in 5 seconds
      const targetStartTime = Date.now() + 5000;
      await updateDoc(doc(db, 'typeracer_rooms', currentRoom.id), {
        status: 'starting',
        startTime: targetStartTime,
      });
    } catch (err) {
      console.error('Error triggering game start:', err);
    }
  };

  // HOST: RESET GAME
  const handleResetGame = async () => {
    if (!currentRoom) return;

    // Reset progress of all players
    const updatedPlayers: { [key: string]: PlayerData } = {};
    Object.keys(currentRoom.players).forEach((pid) => {
      updatedPlayers[pid] = {
        ...currentRoom.players[pid],
        progress: 0,
        wpm: 0,
        finished: false,
      };
    });

    const newPhrase = PHRASES[Math.floor(Math.random() * PHRASES.length)].text;

    try {
      await updateDoc(doc(db, 'typeracer_rooms', currentRoom.id), {
        status: 'waiting',
        text: newPhrase,
        players: updatedPlayers,
        startTime: deleteField(),
      });
    } catch (err) {
      console.error('Error resetting game:', err);
    }
  };

  // LEAVE ROOM
  const handleLeaveRoom = async () => {
    if (!currentRoom) return;

    try {
      const roomRef = doc(db, 'typeracer_rooms', currentRoom.id);
      
      // If host leaves, delete the room, or reassign host? For simplicity, delete the room or update players
      const isHost = currentRoom.players[playerId]?.isHost;
      const otherPlayerIds = Object.keys(currentRoom.players).filter(id => id !== playerId);

      if (isHost || otherPlayerIds.length === 0) {
        // Just delete or reset status
        await updateDoc(roomRef, {
          [`players.${playerId}`]: deleteField(),
        });
      } else {
        await updateDoc(roomRef, {
          [`players.${playerId}`]: deleteField(),
        });
      }
    } catch (err) {
      console.error('Error leaving room:', err);
    } finally {
      setCurrentRoom(null);
      setInputVal('');
    }
  };

  // TYPING: HANDLE INPUT CHANGE
  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentRoom || currentRoom.status !== 'active') return;

    const value = e.target.value;
    setInputVal(value);

    // Calculate accuracy and mistakes
    let currentMistakes = 0;
    let correctCount = 0;

    for (let i = 0; i < value.length; i++) {
      if (value[i] === currentRoom.text[i]) {
        correctCount++;
      } else {
        currentMistakes++;
      }
    }

    if (currentMistakes > mistakes) {
      setMistakes(currentMistakes);
    }

    const calculatedAccuracy = value.length > 0
      ? Math.max(0, Math.round(((value.length - currentMistakes) / value.length) * 100))
      : 100;

    setAccuracy(calculatedAccuracy);

    // Calculate dynamic WPM
    const elapsedMinutes = startTimeLocal ? (Date.now() - startTimeLocal) / 60000 : 0.01;
    const computedWpm = Math.round((correctCount / 5) / Math.max(0.01, elapsedMinutes));
    setLocalWpm(computedWpm);

    const progress = Math.min(100, Math.round((correctCount / currentRoom.text.length) * 100));

    // Update progress in Firestore Room Doc in real-time
    const isFinished = value === currentRoom.text;
    const roomRef = doc(db, 'typeracer_rooms', currentRoom.id);

    try {
      await updateDoc(roomRef, {
        [`players.${playerId}.progress`]: progress,
        [`players.${playerId}.wpm`]: computedWpm,
        [`players.${playerId}.finished`]: isFinished,
      });

      // If we finished locally
      if (isFinished) {
        // Check if all players are finished to declare room finished
        const allFinished = (Object.entries(currentRoom.players) as [string, PlayerData][]).every(([pid, player]) => {
          if (pid === playerId) return true;
          return player.finished;
        });

        if (allFinished) {
          await updateDoc(roomRef, {
            status: 'finished',
          });
        }
      }
    } catch (err) {
      console.error('Error synchronizing typing stats:', err);
    }
  };

  const handleCopyCode = () => {
    if (!currentRoom) return;
    navigator.clipboard.writeText(currentRoom.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Characters split with highlights
  const renderPhraseCharacters = () => {
    if (!currentRoom) return null;
    return currentRoom.text.split('').map((char, index) => {
      let colorClass = 'text-slate-400';
      let bgClass = '';

      if (index < inputVal.length) {
        if (inputVal[index] === char) {
          colorClass = 'text-emerald-600 font-bold';
          bgClass = 'bg-emerald-50';
        } else {
          colorClass = 'text-red-600 font-bold border-b-2 border-red-500';
          bgClass = 'bg-red-50';
        }
      } else if (index === inputVal.length) {
        bgClass = 'bg-slate-200 animate-pulse border-l border-slate-700';
        colorClass = 'text-slate-800 underline';
      }

      return (
        <span key={index} className={`${colorClass} ${bgClass} transition-all duration-150 rounded px-[1px] font-mono text-lg`}>
          {char}
        </span>
      );
    });
  };

  // RENDER LOBBY PREPARATION PAGE
  if (!currentRoom) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-500/10 text-cyan-400 rounded-full border border-cyan-500/20 mb-3 text-xs font-semibold">
            <Users className="w-3.5 h-3.5" />
            <span>Олон Тоглогчийн Тэмцээн</span>
          </div>
          <h2 className="text-3xl font-sans font-extrabold text-white tracking-tight">Өрөө үүсгэх эсвэл нэгдэх</h2>
          <p className="text-sm text-slate-400 mt-2">Кодоо найзууддаа илгээн, хэн нь хамгийн хурдан бичихээ үзээрэй!</p>
        </div>

        {error && (
          <div className="bg-red-950/40 border border-red-900 rounded-xl p-4 flex items-start gap-3 mb-6">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-200">Алдаа гарлаа</p>
              <p className="text-xs text-red-400 mt-1">{error}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Create Room Box */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl shadow-xl p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 bg-cyan-500/10 text-cyan-400 rounded-xl flex items-center justify-center mb-4 font-mono font-bold text-lg">
                ➕
              </div>
              <h3 className="text-lg font-sans font-bold text-slate-100">Шинэ өрөө үүсгэх</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Та шинээр өрөө үүсгэж уралдааны замаа засна. Үүссэн өрөөний кодоор бусад тоглогчид шууд нэвтэрч орно.
              </p>

              {/* Choose vehicle before start */}
              <div className="mt-4">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Бичих уралдагч сонгох:</label>
                <div className="flex bg-slate-950 p-1 rounded-xl gap-1 border border-slate-800">
                  {VEHICLES.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setVehicle(v.id)}
                      className={`flex-1 py-1.5 rounded-lg text-sm flex items-center justify-center gap-1.5 transition-all ${
                        vehicle === v.id ? 'bg-slate-800 text-cyan-400 shadow-sm ring-1 ring-cyan-500/20' : 'text-slate-400 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <span>{v.emoji}</span>
                      <span className="text-xs font-semibold">{v.name_mn}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleCreateRoom}
              disabled={loading}
              className="mt-6 w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold text-sm transition-all shadow-lg shadow-cyan-500/10 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Өрөө үүсгэх</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Join Room Box */}
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl shadow-xl p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 bg-blue-500/10 text-blue-400 rounded-xl flex items-center justify-center mb-4 font-mono font-bold text-lg">
                🔑
              </div>
              <h3 className="text-lg font-sans font-bold text-slate-100">Кодоор өрөөнд орох</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Найзаасаа авсан 5 тэмдэгттэй өрөөний кодыг доор оруулж шууд уралдааны талбарт холбогдоорой.
              </p>

              <div className="mt-5">
                <label className="text-[11px] font-bold text-slate-550 uppercase tracking-wider mb-1.5 block">Өрөөний код:</label>
                <input
                  type="text"
                  placeholder="Жишээ: B4F0A"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  maxLength={6}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 font-mono text-base focus:outline-none focus:ring-4 focus:ring-cyan-500/10 focus:border-cyan-500 placeholder-slate-600 uppercase font-bold text-white"
                />
              </div>
            </div>

            <button
              onClick={handleJoinRoom}
              disabled={loading}
              className="mt-6 w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold text-sm transition-all shadow-lg shadow-cyan-500/10 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Өрөөнд нэгдэх</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    );
  }

  // Active room values
  const isHost = currentRoom.players[playerId]?.isHost;
  const playersList = Object.entries(currentRoom.players) as [string, PlayerData][];

  // RENDER THE MATCH LOBBY / ACTIVE RACETRACK
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      
      {/* Header section with Code sharing */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800/80 p-5 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-cyan-500/10 text-cyan-400 rounded-xl flex items-center justify-center">
            <Users className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-sans font-extrabold text-white">Уралдааны Танхим</h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize font-mono border ${
                currentRoom.status === 'waiting' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                currentRoom.status === 'starting' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                currentRoom.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 animate-pulse' :
                'bg-slate-800 text-slate-300 border-slate-700/50'
              }`}>
                {currentRoom.status === 'waiting' && 'Бэлтгэл үе'}
                {currentRoom.status === 'starting' && 'Удахгүй эхэлнэ'}
                {currentRoom.status === 'active' && 'Уралдаж байна'}
                {currentRoom.status === 'finished' && 'Уралдаан дууссан'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Эхлүүлэхийн тулд холбогдсон тоглогчдыг хүлээнэ үү.</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Room Code copier */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
            <span className="text-[11px] font-mono font-bold text-slate-500">ӨРӨӨНИЙ КОД:</span>
            <span className="font-mono font-extrabold text-cyan-400 tracking-wider select-all">{currentRoom.id}</span>
            <button onClick={handleCopyCode} className="text-slate-400 hover:text-white p-0.5 transition-colors ml-1">
              {copied ? <Check className="w-4 h-4 text-cyan-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          {/* Leave Button */}
          <button
            onClick={handleLeaveRoom}
            className="p-2 bg-red-950/40 hover:bg-red-900/60 text-red-400 rounded-xl border border-red-900/40 transition-colors"
            title="Өрөөнөөс гарах"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Synchronized Real-time Racetracks */}
      <div className="bg-slate-950 rounded-2xl border border-slate-900 shadow-xl p-6 mb-6">
        <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono mb-4">
          Уралдааны зам (Бодит хугацааны явц)
        </h4>

        <div className="space-y-6">
          {playersList.map(([pid, player]) => {
            const isLocal = pid === playerId;
            const vehicleAsset = VEHICLES.find((v) => v.id === player.vehicle) || VEHICLES[0];

            return (
              <div key={pid} className="relative">
                {/* Racetrack Lane */}
                <div className="flex items-center justify-between h-9 bg-slate-900/60 rounded-xl relative border border-slate-800/40 px-3">
                  <div className="text-[10px] font-mono text-slate-600">Эхлэл</div>
                  <div className="text-[10px] font-mono text-cyan-400 flex items-center gap-0.5">🏁 Бариа</div>

                  {/* Animated Vehicle Icon */}
                  <div
                    className="absolute transition-all duration-300 ease-out flex items-center gap-1.5"
                    style={{ left: `calc(${player.progress}% - 12px)` }}
                  >
                    <span className="text-2xl filter drop-shadow-[0_2px_4px_rgba(255,255,255,0.1)]">
                      {vehicleAsset.emoji}
                    </span>
                    {/* User name tag on vehicle */}
                    <div className={`px-1.5 py-0.5 rounded text-[9px] font-bold border whitespace-nowrap shadow ${
                      isLocal
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-800 text-slate-200 border-slate-700'
                     }`}>
                      {player.name} {isLocal && '(Та)'} ({player.progress}%)
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sync State: Waiting for players or Countdown */}
      {currentRoom.status === 'waiting' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 shadow-xl text-center">
          <div className="max-w-md mx-auto">
            <h3 className="text-lg font-sans font-bold text-white">Тоглогчдыг хүлээж байна...</h3>
            <p className="text-sm text-slate-400 mt-1">Өрөөнд одоогоор {playersList.length} тоглогч нэгдээд байна.</p>

            {/* List of lobby members */}
            <div className="flex flex-wrap gap-2.5 justify-center my-6">
              {playersList.map(([pid, p]) => (
                <div key={pid} className="flex items-center gap-1.5 bg-slate-950 border border-slate-850 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-300">
                  <span>{VEHICLES.find(v => v.id === p.vehicle)?.emoji}</span>
                  <span>{p.name}</span>
                  {p.isHost && <span className="text-[9px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded-full font-bold ml-1">Хөтлөгч</span>}
                </div>
              ))}
            </div>

            {isHost ? (
              <button
                onClick={handleStartGame}
                disabled={playersList.length < 1}
                className="inline-flex items-center gap-2 px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold transition-all shadow-lg shadow-cyan-500/10"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>УРАЛДААНЫГ ЭХЛҮҮЛЭХ</span>
              </button>
            ) : (
              <div className="text-xs text-slate-500 font-mono flex items-center justify-center gap-1.5 animate-pulse">
                <span>⏳ Хөтлөгч уралдааныг эхлүүлэхийг хүлээж байна...</span>
              </div>
            )}
          </div>
        </div>
      )}

      {currentRoom.status === 'starting' && (
        <div className="bg-slate-950 rounded-2xl p-12 text-center border border-slate-900 shadow-xl relative overflow-hidden flex flex-col items-center justify-center min-h-[220px]">
          <div className="text-[11px] font-bold text-slate-550 uppercase tracking-wider font-mono">
            Уралдаан эхлэх хугацаа
          </div>
          <div className="text-6xl font-sans font-black text-cyan-400 mt-4 animate-ping" style={{ animationDuration: '1s' }}>
            {countdown ?? '5'}
          </div>
          <div className="text-xs text-slate-500 font-mono mt-4">
            Хуруугаа гар дээрээ бэлтгэнэ үү!
          </div>
        </div>
      )}

      {/* Typing Playground */}
      {currentRoom.status === 'active' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800/80 p-6 md:p-8 shadow-2xl">
          
          {/* Active Player Live metrics */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Миний хурд</span>
              <div className="flex items-center gap-1 mt-1 text-slate-100">
                <Flame className="w-5 h-5 text-orange-400 fill-orange-400/20" />
                <span className="text-xl font-mono font-bold">{localWpm} WPM</span>
              </div>
            </div>

            <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Алдаа</span>
              <div className="flex items-center gap-1 mt-1 text-red-400">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span className="text-xl font-mono font-bold">{mistakes}</span>
              </div>
            </div>

            <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Нарийвчлал</span>
              <div className="flex items-center gap-1 mt-1 text-emerald-400">
                <span className="text-xl font-mono font-bold text-emerald-400">{accuracy}%</span>
              </div>
            </div>
          </div>

          {/* Prompt displaying split characters */}
          <div className="bg-slate-955 rounded-xl border border-slate-800/80 p-5 md:p-6 mb-6 select-none leading-relaxed text-left bg-slate-950/60 shadow-inner">
            {renderPhraseCharacters()}
          </div>

          {/* Typing input */}
          {!currentRoom.players[playerId]?.finished ? (
            <input
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={handleInputChange}
              placeholder="Яг одоо уралдааныг эхлүүлэн бичнэ үү!"
              className="w-full bg-slate-950 text-white rounded-xl px-5 py-4 font-mono text-base md:text-lg focus:outline-none focus:ring-4 focus:ring-cyan-500/20 focus:border-cyan-500 border border-slate-850 shadow-inner placeholder-slate-600"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck="false"
              autoFocus
            />
          ) : (
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 text-center">
              <div className="text-cyan-400 font-bold text-base mb-1">🏁 Та барианд орлоо!</div>
              <p className="text-xs text-slate-400">Бусад өрсөлдөгчдийгөө барианд орохыг хүлээж байна.</p>
            </div>
          )}
        </div>
      )}

      {/* Finished Summary View */}
      {currentRoom.status === 'finished' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 shadow-xl text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-cyan-500/10 text-cyan-400 rounded-full mb-3 border border-cyan-500/20">
            <Trophy className="w-6 h-6 animate-bounce text-cyan-400" />
          </div>
          <h3 className="font-sans font-bold text-2xl text-white">Уралдаан Дууслаа!</h3>
          <p className="text-sm text-slate-400 mt-1">Олон тоглогчийн уралдааны албан ёсны дүн:</p>

          {/* Leaderboard/Standings of current match */}
          <div className="max-w-md mx-auto my-6 border border-slate-800 rounded-xl divide-y divide-slate-800 shadow-inner bg-slate-950/40">
            {playersList
              .sort((a, b) => b[1].wpm - a[1].wpm)
              .map(([pid, player], index) => (
                <div key={pid} className="flex items-center justify-between p-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-slate-500">#{index + 1}</span>
                    <span className="text-lg">{VEHICLES.find(v => v.id === player.vehicle)?.emoji}</span>
                    <span className="text-sm font-bold text-slate-200">
                      {player.name} {pid === playerId && '(Та)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-900 text-white px-3 py-1 rounded-lg text-xs font-mono font-bold border border-slate-800">
                    <span>{player.wpm}</span>
                    <span className="text-[10px] text-slate-500 font-semibold">WPM</span>
                  </div>
                </div>
              ))}
          </div>

          {isHost ? (
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleResetGame}
                className="inline-flex items-center gap-2 px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold transition-all shadow-lg shadow-cyan-500/10"
              >
                <RotateCcw className="w-4 h-4" />
                <span>ШИНЭ УРАЛДААН ЭХЛЭХ</span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 font-mono animate-pulse">
              ⏳ Хөтлөгч дараагийн уралдааныг бэлтгэхийг хүлээж байна...
            </p>
          )}
        </div>
      )}

    </div>
  );
};
