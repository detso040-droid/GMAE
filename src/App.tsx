import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SinglePlayer } from './components/SinglePlayer';
import { Multiplayer } from './components/Multiplayer';
import { Leaderboard } from './components/Leaderboard';
import { ActivePlayers } from './components/ActivePlayers';
import { Keyboard, Flame, Trophy, Users, ShieldAlert } from 'lucide-react';

export default function App() {
  // Generate a friendly default nickname if not set
  const [nickname, setNickname] = useState<string>(() => {
    const saved = localStorage.getItem('typeracer_nickname');
    if (saved) return saved;
    const randomNum = Math.floor(Math.random() * 9000) + 1000;
    return `Уралдаанч_${randomNum}`;
  });

  // Vercel Link configuration
  const [vercelUrl, setVercelUrl] = useState<string>(() => {
    const saved = localStorage.getItem('typeracer_vercel_url');
    return saved || 'https://vercel.com';
  });

  const [activeTab, setActiveTab] = useState<'single' | 'multi' | 'leaderboard'>('single');

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('typeracer_nickname', nickname);
  }, [nickname]);

  useEffect(() => {
    localStorage.setItem('typeracer_vercel_url', vercelUrl);
  }, [vercelUrl]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/10 selection:text-cyan-300">
      
      {/* Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        nickname={nickname}
        setNickname={setNickname}
        vercelUrl={vercelUrl}
        setVercelUrl={setVercelUrl}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Quick Help Banner / Hello Greeting */}
        <div className="mb-8 bg-gradient-to-r from-cyan-500/10 via-slate-900/50 to-transparent border-l-4 border-cyan-500 rounded-r-2xl p-5 shadow-lg border border-slate-800/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white font-sans tracking-tight flex items-center gap-2">
                <span>Сайн уу, {nickname}! 👋</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Typeracer-т тавтай морил. Хурдтай шивж, оноогоо Шилдгүүдийн самбарт бүртгүүлээрэй.
              </p>
            </div>
            
            {/* Minimal stats overview or quick action */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-1.5 shadow-md">
                <Keyboard className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-semibold text-slate-300">Гар шивэлт</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-1.5 shadow-md">
                <Flame className="w-4 h-4 text-orange-400 fill-orange-400/20" />
                <span className="text-xs font-semibold text-slate-300">Түргэн хугацаа</span>
              </div>
            </div>
          </div>
        </div>

        {/* Active Players Widget */}
        <ActivePlayers nickname={nickname} />

        {/* Tab Routing */}
        <div className="transition-all duration-300">
          {activeTab === 'single' && <SinglePlayer nickname={nickname} />}
          {activeTab === 'multi' && <Multiplayer nickname={nickname} />}
          {activeTab === 'leaderboard' && <Leaderboard />}
        </div>

      </main>

      {/* Aesthetic and Humility-driven Footer */}
      <footer className="bg-slate-950 border-t border-slate-900 py-8 text-center text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-mono text-[10px] tracking-wider text-slate-600 uppercase">
            © 2026 Typeracer Mongolia — Портфолио төсөл
          </div>
          <div className="flex items-center gap-4 text-slate-500 font-medium">
            <button onClick={() => setActiveTab('single')} className="hover:text-cyan-400 transition-colors">
              Ганцаарчилсан
            </button>
            <span>•</span>
            <button onClick={() => setActiveTab('multi')} className="hover:text-cyan-400 transition-colors">
              Олон тоглогч
            </button>
            <span>•</span>
            <button onClick={() => setActiveTab('leaderboard')} className="hover:text-cyan-400 transition-colors">
              Шилдэг оноонууд
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
