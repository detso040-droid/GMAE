import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { Trophy, Clock, Medal, Flame, Sparkles, Plus, AlertCircle } from 'lucide-react';

interface Score {
  id: string;
  name: string;
  wpm: number;
  accuracy: number;
  createdAt: any;
}

export const Leaderboard: React.FC = () => {
  const [scores, setScores] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const scoresRef = collection(db, 'typeracer_scores');
    const q = query(scoresRef, orderBy('wpm', 'desc'), limit(10));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: Score[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          list.push({
            id: doc.id,
            name: data.name || 'Тодорхойгүй',
            wpm: Number(data.wpm) || 0,
            accuracy: Number(data.accuracy) || 100,
            createdAt: data.createdAt,
          });
        });
        setScores(list);
        setLoading(false);
      },
      (err) => {
        console.error("Leaderboard fetch error:", err);
        setError("Онооны жагсаалтыг ачаалахад алдаа гарлаа.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleSeedScores = async () => {
    try {
      const demoScores = [
        { name: 'Угалз 🐎', wpm: 92, accuracy: 98 },
        { name: 'Алтан Пуужин 🚀', wpm: 84, accuracy: 97 },
        { name: 'Сум🏎️', wpm: 76, accuracy: 95 },
        { name: 'Бичээч Хүү', wpm: 68, accuracy: 99 },
        { name: 'Аянга', wpm: 61, accuracy: 94 },
      ];

      for (const score of demoScores) {
        await addDoc(collection(db, 'typeracer_scores'), {
          ...score,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error("Error seeding scores:", err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
        <p className="mt-4 text-slate-500 font-mono text-sm">Шилдгүүдийн оноог ачаалж байна...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Title section */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 text-amber-400 rounded-full border border-amber-500/20 mb-3 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>ТОП 10 Тоглогч</span>
        </div>
        <h2 className="text-3xl font-sans font-extrabold text-white tracking-tight">
          Уралдааны Шилдэг Бичээчид
        </h2>
        <p className="text-sm text-slate-400 mt-2">
          Хамгийн өндөр WPM (минутанд бичсэн үгийн тоо) үзүүлэлттэй шилдэг арван уралдаанч
        </p>
      </div>

      {error && (
        <div className="bg-red-950/40 border border-red-900 rounded-xl p-4 flex items-start gap-3 mb-6">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-200">Алдаа гарлаа</p>
            <p className="text-xs text-red-400 mt-1">{error}</p>
          </div>
        </div>
      )}

      {scores.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center flex flex-col items-center">
          <div className="w-16 h-16 bg-slate-950 rounded-full flex items-center justify-center text-slate-500 text-2xl mb-4 border border-slate-800">
            🏆
          </div>
          <h3 className="font-sans font-bold text-lg text-slate-200">Одоогоор оноо бүртгэгдээгүй байна</h3>
          <p className="text-slate-400 text-sm max-w-sm mt-1.5">
            Та эхний уралдаанаа дуусгаад энэхүү хүндэт самбарт нэрээ мөнхөлөөрэй!
          </p>
          <button
            onClick={handleSeedScores}
            className="mt-6 flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold transition-colors shadow-lg shadow-cyan-500/15 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Туршилтын оноо оруулах</span>
          </button>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
          <div className="divide-y divide-slate-800/60">
            {scores.map((score, index) => {
              const rank = index + 1;
              return (
                <div
                  key={score.id}
                  className={`flex items-center justify-between p-4 sm:p-5 transition-colors duration-150 ${
                    rank === 1
                      ? 'bg-amber-500/5 hover:bg-amber-500/10'
                      : rank === 2
                      ? 'bg-slate-800/40 hover:bg-slate-800/60'
                      : rank === 3
                      ? 'bg-orange-500/5 hover:bg-orange-500/10'
                      : 'hover:bg-slate-800/20'
                  }`}
                >
                  {/* Left Column: Rank + Name */}
                  <div className="flex items-center gap-4">
                    <div className="w-8 flex items-center justify-center">
                      {rank === 1 ? (
                        <Medal className="w-6.5 h-6.5 text-amber-500 fill-amber-500/10" />
                      ) : rank === 2 ? (
                        <Medal className="w-6.5 h-6.5 text-slate-400 fill-slate-400/10" />
                      ) : rank === 3 ? (
                        <Medal className="w-6.5 h-6.5 text-orange-400 fill-orange-400/10" />
                      ) : (
                        <span className="font-mono text-sm font-semibold text-slate-500">
                          {rank}
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="font-sans font-bold text-white flex items-center gap-1.5">
                        {score.name}
                        {rank === 1 && (
                          <span className="text-[10px] bg-amber-500/10 text-amber-400 font-bold px-1.5 py-0.5 rounded-full font-mono border border-amber-500/20">
                            ХААН
                          </span>
                        )}
                      </div>
                      <div className="text-slate-500 text-[11px] font-mono flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>
                          {score.createdAt
                            ? new Date(score.createdAt.seconds * 1000).toLocaleDateString('mn-MN', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Одоо'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: WPM and Accuracy */}
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <div className="text-[11px] font-mono text-slate-500 uppercase tracking-wider font-semibold">
                        Нарийвчлал
                      </div>
                      <div className="text-sm font-semibold text-slate-300 font-mono">
                        {score.accuracy}%
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-950 text-white px-3.5 py-1.5 rounded-xl border border-slate-800">
                      <Flame className="w-4 h-4 text-orange-400 fill-orange-400/15" />
                      <span className="font-mono font-bold text-base">{score.wpm}</span>
                      <span className="text-[10px] font-semibold font-mono text-slate-500">WPM</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
