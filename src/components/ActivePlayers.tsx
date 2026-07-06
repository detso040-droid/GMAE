import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, doc, setDoc, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { Users, ShieldCheck, Flame, Radio } from 'lucide-react';
import { VEHICLES } from '../data';

interface ActivePlayer {
  id: string;
  name: string;
  lastActive: number;
  vehicle: string;
}

interface ActivePlayersProps {
  nickname: string;
}

export const ActivePlayers: React.FC<ActivePlayersProps> = ({ nickname }) => {
  const [activePlayers, setActivePlayers] = useState<ActivePlayer[]>([]);
  const [loading, setLoading] = useState(true);

  // Get or generate a unique persistent player ID
  const getPlayerId = () => {
    let pid = localStorage.getItem('typeracer_uid');
    if (!pid) {
      pid = 'player_' + Math.random().toString(36).substring(2, 11);
      localStorage.setItem('typeracer_uid', pid);
    }
    return pid;
  };

  const pid = getPlayerId();

  // 1. Effect to register/update current player in Firestore
  useEffect(() => {
    if (!nickname) return;

    const registerPlayer = async () => {
      try {
        const playerRef = doc(db, 'typeracer_players', pid);
        await setDoc(playerRef, {
          id: pid,
          name: nickname,
          lastActive: Date.now(),
          vehicle: localStorage.getItem('typeracer_vehicle') || 'horse',
        }, { merge: true });
      } catch (err) {
        console.error('Error registering active player:', err);
      }
    };

    registerPlayer();

    // Set up interval to heartbeat every 30 seconds to keep active
    const interval = setInterval(registerPlayer, 30000);

    return () => clearInterval(interval);
  }, [nickname, pid]);

  // 2. Effect to listen to all active players
  useEffect(() => {
    const playersRef = collection(db, 'typeracer_players');
    // Order by lastActive desc, limit to 20
    const q = query(playersRef, orderBy('lastActive', 'desc'), limit(25));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: ActivePlayer[] = [];
        const fifteenMinutesAgo = Date.now() - 15 * 60 * 1000;

        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          // Filter out users inactive for more than 15 mins to simulate "real-time online"
          if (data.lastActive && data.lastActive > fifteenMinutesAgo) {
            list.push({
              id: docSnap.id,
              name: data.name || 'Тодорхойгүй',
              lastActive: data.lastActive,
              vehicle: data.vehicle || 'horse',
            });
          }
        });

        // Fallback: If list is empty (e.g. initial setup), include ourselves at least
        if (list.length === 0 && nickname) {
          list.push({
            id: pid,
            name: nickname,
            lastActive: Date.now(),
            vehicle: 'horse',
          });
        }

        setActivePlayers(list);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching active players:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [nickname, pid]);

  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-2xl shadow-xl p-5 mb-6">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-cyan-500/10 text-cyan-400 rounded-lg flex items-center justify-center">
            <Users className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="font-sans font-bold text-sm text-white flex items-center gap-1.5">
              Холбогдсон Уралдаанчид
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
            </h3>
            <p className="text-[10px] text-slate-500 font-mono">Шууд холбогдсон бичээчид</p>
          </div>
        </div>
        <div className="bg-slate-950 px-2 py-0.5 rounded-full border border-slate-800 font-mono text-[10px] text-cyan-400 font-bold">
          {activePlayers.length} ОНЛАЙН
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-4.5 w-4.5 border-b-2 border-cyan-400"></div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {activePlayers.map((player) => {
            const vehicleObj = VEHICLES.find((v) => v.id === player.vehicle) || VEHICLES[0];
            const isMe = player.id === pid;

            return (
              <div
                key={player.id}
                className={`flex items-center gap-2.5 bg-slate-950/50 border rounded-xl p-2.5 transition-all ${
                  isMe
                    ? 'border-cyan-500/30 bg-cyan-500/5'
                    : 'border-slate-800 hover:border-slate-700/80'
                }`}
              >
                <div className="text-xl shrink-0" title={vehicleObj.name_mn}>
                  {vehicleObj.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-200 truncate flex items-center gap-1">
                    <span className="truncate">{player.name}</span>
                    {isMe && (
                      <span className="text-[9px] bg-cyan-500 text-slate-950 px-1 rounded font-extrabold shrink-0">
                        ТА
                      </span>
                    )}
                  </div>
                  <div className="text-[9px] font-mono text-slate-500 uppercase flex items-center gap-1">
                    <Radio className="w-2.5 h-2.5 text-cyan-500 shrink-0" />
                    <span>Идэвхтэй</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
