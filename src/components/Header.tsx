import React, { useState } from 'react';
import { Trophy, Keyboard, Users, ExternalLink, User, Edit2, Check } from 'lucide-react';

interface HeaderProps {
  activeTab: 'single' | 'multi' | 'leaderboard';
  setActiveTab: (tab: 'single' | 'multi' | 'leaderboard') => void;
  nickname: string;
  setNickname: (name: string) => void;
  vercelUrl: string;
  setVercelUrl: (url: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  nickname,
  setNickname,
  vercelUrl,
  setVercelUrl,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(nickname);
  const [isEditingUrl, setIsEditingUrl] = useState(false);
  const [tempUrl, setTempUrl] = useState(vercelUrl);

  const handleSaveName = () => {
    const trimmed = tempName.trim();
    if (trimmed) {
      setNickname(trimmed);
      localStorage.setItem('typeracer_nickname', trimmed);
    }
    setIsEditingName(false);
  };

  const handleSaveUrl = () => {
    const trimmed = tempUrl.trim();
    if (trimmed) {
      setVercelUrl(trimmed);
      localStorage.setItem('typeracer_vercel_url', trimmed);
    }
    setIsEditingUrl(false);
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between py-4 gap-4">
          
          {/* Logo and App Title */}
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 p-2.5 rounded-xl font-mono text-xl font-bold tracking-wider shadow-lg shadow-cyan-500/20 flex items-center justify-center">
              ⌨️
            </div>
            <div>
              <h1 className="font-sans font-extrabold text-xl tracking-tight bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                TYPERACER
              </h1>
              <p className="text-xs text-slate-400 font-mono">Монгол уралдааны талбар</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1.5 bg-slate-950/60 p-1.5 rounded-xl border border-slate-800/60 w-full md:w-auto overflow-x-auto">
            <button
              onClick={() => setActiveTab('single')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-sans font-medium text-sm transition-all duration-200 ${
                activeTab === 'single'
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Keyboard className="w-4 h-4" />
              <span>Тоглох</span>
            </button>

            <button
              onClick={() => setActiveTab('multi')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-sans font-medium text-sm transition-all duration-200 ${
                activeTab === 'multi'
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Олон тоглогч</span>
            </button>

            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-sans font-medium text-sm transition-all duration-200 ${
                activeTab === 'leaderboard'
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>Шилдгүүд</span>
            </button>

            {/* External Vercel Portfolio Tab */}
            <a
              href={vercelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-sans font-medium text-sm text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/5 border border-transparent hover:border-cyan-500/10 transition-all duration-200 ml-2"
              title="Шинэ цонхонд портфолио нээх"
            >
              <span>📂 Портфолио</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </nav>

          {/* User Settings & Portfolio Configuration */}
          <div className="flex items-center gap-4 flex-wrap justify-center">
            {/* Nickname setting */}
            <div className="flex items-center gap-2 bg-slate-950/40 px-3 py-1.5 rounded-lg border border-slate-800/80">
              <User className="w-4 h-4 text-slate-500" />
              {isEditingName ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    maxLength={15}
                    className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none focus:border-cyan-500 w-28"
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                    autoFocus
                  />
                  <button onClick={handleSaveName} className="text-cyan-400 p-0.5 hover:bg-slate-800 rounded">
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-slate-200">{nickname}</span>
                  <button onClick={() => setIsEditingName(true)} className="text-slate-500 hover:text-slate-300 p-0.5">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Configurable Vercel Link Input */}
            <div className="text-xs flex items-center gap-1.5 text-slate-400">
              {isEditingUrl ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={tempUrl}
                    onChange={(e) => setTempUrl(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-white focus:outline-none focus:border-cyan-500 w-44"
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveUrl()}
                    placeholder="https://your-portfolio.vercel.app"
                  />
                  <button onClick={handleSaveUrl} className="text-cyan-400 p-0.5 hover:bg-slate-800 rounded">
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-slate-500">
                  <span>Портфолио:</span>
                  <span className="text-slate-300 max-w-[120px] truncate">{vercelUrl}</span>
                  <button onClick={() => setIsEditingUrl(true)} className="hover:text-slate-300 p-0.5">
                    <Edit2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
    </header>
  );
};
