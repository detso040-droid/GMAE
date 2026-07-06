import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { PHRASES, VEHICLES, VehicleType, Phrase } from '../data';
import { RefreshCw, Play, Trophy, Flame, RotateCcw, AlertTriangle, Sparkles, Languages, Clock } from 'lucide-react';

interface SinglePlayerProps {
  nickname: string;
}

export const SinglePlayer: React.FC<SinglePlayerProps> = ({ nickname }) => {
  // Game config
  const [selectedLanguage, setSelectedLanguage] = useState<'mn' | 'en'>('mn');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [vehicle, setVehicle] = useState<VehicleType>('horse');
  const [selectedDuration, setSelectedDuration] = useState<number>(60); // Game duration in seconds (30s, 60s, 120s, 0 = unlimited)

  // Phrases selection
  const filteredPhrases = PHRASES.filter(
    (p) => p.language === selectedLanguage && p.difficulty === selectedDifficulty
  );
  // Fallback if none matches
  const phraseList = filteredPhrases.length > 0 ? filteredPhrases : PHRASES.filter(p => p.language === selectedLanguage);
  
  const [currentPhrase, setCurrentPhrase] = useState<string>('');
  const [inputVal, setInputVal] = useState<string>('');
  
  // States
  const [isStarted, setIsStarted] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [accuracy, setAccuracy] = useState(100);

  // Stats tracking
  const [typedChars, setTypedChars] = useState(0);
  const [totalKeysPressed, setTotalKeysPressed] = useState(0);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Keep references to values inside the timer interval to prevent resets
  const typedCharsRef = useRef(typedChars);
  const accuracyRef = useRef(accuracy);
  const nicknameRef = useRef(nickname);
  const vehicleRef = useRef(vehicle);
  const selectedDurationRef = useRef(selectedDuration);
  const startTimeRef = useRef(startTime);

  useEffect(() => { typedCharsRef.current = typedChars; }, [typedChars]);
  useEffect(() => { accuracyRef.current = accuracy; }, [accuracy]);
  useEffect(() => { nicknameRef.current = nickname; }, [nickname]);
  useEffect(() => { vehicleRef.current = vehicle; }, [vehicle]);
  useEffect(() => { selectedDurationRef.current = selectedDuration; }, [selectedDuration]);
  useEffect(() => { startTimeRef.current = startTime; }, [startTime]);

  // Initialize or reset a phrase
  const initGame = () => {
    const list = phraseList;
    const randomPhrase = list[Math.floor(Math.random() * list.length)];
    setCurrentPhrase(randomPhrase.text);
    setInputVal('');
    setIsStarted(false);
    setStartTime(null);
    setElapsedSeconds(0);
    setIsFinished(false);
    setWpm(0);
    setMistakes(0);
    setAccuracy(100);
    setTypedChars(0);
    setTotalKeysPressed(0);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  useEffect(() => {
    initGame();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [selectedLanguage, selectedDifficulty]);

  // Timer effect
  useEffect(() => {
    if (isStarted && !isFinished) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => {
          const next = prev + 1;
          const limit = selectedDurationRef.current;
          
          // Check if time is up
          if (limit > 0 && next >= limit) {
            setIsFinished(true);
            if (timerRef.current) clearInterval(timerRef.current);
            
            // Calculate final stats
            const minutes = next / 60;
            const finalWpm = Math.round((typedCharsRef.current / 5) / Math.max(0.01, minutes));
            setWpm(finalWpm);
            
            // Save to Firestore
            addDoc(collection(db, 'typeracer_scores'), {
              name: nicknameRef.current || 'Тодорхойгүй',
              wpm: finalWpm,
              accuracy: accuracyRef.current,
              vehicle: vehicleRef.current,
              createdAt: serverTimestamp(),
            }).catch(err => console.error("Error saving score:", err));
            
            return next;
          }

          // Calculate active WPM
          const sTime = startTimeRef.current;
          if (sTime) {
            const minutes = (Date.now() - sTime) / 60000;
            if (minutes > 0) {
              const currentWPM = Math.round((typedCharsRef.current / 5) / minutes);
              setWpm(currentWPM);
            }
          }
          return next;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isStarted, isFinished]);

  // Handle typing input
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Start game on first character typed
    if (!isStarted && value.length > 0) {
      setIsStarted(true);
      setStartTime(Date.now());
    }

    setTotalKeysPressed((prev) => prev + 1);

    // Analyze errors up to the typed length
    let currentMistakes = 0;
    let correctCount = 0;

    for (let i = 0; i < value.length; i++) {
      if (value[i] === currentPhrase[i]) {
        correctCount++;
      } else {
        currentMistakes++;
      }
    }

    // Set mistakes count
    if (currentMistakes > mistakes) {
      setMistakes(currentMistakes);
    }

    // Accuracy Calculation
    const calculatedAccuracy = value.length > 0
      ? Math.max(0, Math.round(((value.length - currentMistakes) / value.length) * 100))
      : 100;
    
    setAccuracy(calculatedAccuracy);
    setTypedChars(correctCount);
    setInputVal(value);

    // Check if finished
    if (value === currentPhrase) {
      handleGameFinish(correctCount, calculatedAccuracy);
    }
  };

  const handleGameFinish = async (correctChars: number, finalAccuracy: number) => {
    setIsFinished(true);
    if (timerRef.current) clearInterval(timerRef.current);

    const endTime = Date.now();
    const durationMinutes = startTime ? (endTime - startTime) / 60000 : 0.1;
    const finalWpm = Math.round((correctChars / 5) / Math.max(0.01, durationMinutes));
    setWpm(finalWpm);

    // Save to Firestore
    try {
      await addDoc(collection(db, 'typeracer_scores'), {
        name: nickname || 'Тодорхойгүй',
        wpm: finalWpm,
        accuracy: finalAccuracy,
        vehicle: vehicle,
        createdAt: serverTimestamp(),
      });
      console.log('Score saved to Firestore successfully!');
    } catch (err) {
      console.error('Error saving score to Firestore:', err);
    }
  };

  // Get characters split for highlighted rendering
  const renderPhraseCharacters = () => {
    return currentPhrase.split('').map((char, index) => {
      let colorClass = 'text-slate-400'; // Untyped
      let bgClass = '';

      if (index < inputVal.length) {
        if (inputVal[index] === char) {
          colorClass = 'text-cyan-400 font-bold'; // Correct
          bgClass = 'bg-cyan-950/30';
        } else {
          colorClass = 'text-red-400 font-bold border-b-2 border-red-500'; // Incorrect
          bgClass = 'bg-red-950/30';
        }
      } else if (index === inputVal.length) {
        bgClass = 'bg-slate-800 animate-pulse border-l border-slate-500'; // Cursor
        colorClass = 'text-slate-100 underline';
      }

      return (
        <span key={index} className={`${colorClass} ${bgClass} transition-colors duration-150 rounded px-[1px] font-mono text-lg md:text-xl`}>
          {char}
        </span>
      );
    });
  };

  // Calculate vehicle progress percent
  const progressPercent = currentPhrase.length > 0
    ? Math.min(100, Math.round((typedChars / currentPhrase.length) * 100))
    : 0;

  const activeVehicle = VEHICLES.find((v) => v.id === vehicle) || VEHICLES[0];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      
      {/* Configuration panel */}
      {!isStarted && !isFinished && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800/80 shadow-xl p-5 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-5 flex-wrap justify-center">
            {/* Language Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Languages className="w-3 h-3 text-cyan-400" />
                Хэлний сонголт
              </label>
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setSelectedLanguage('mn')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedLanguage === 'mn'
                      ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Монгол хэл
                </button>
                <button
                  onClick={() => setSelectedLanguage('en')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedLanguage === 'en'
                      ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Difficulty Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Түвшин
              </label>
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                {(['easy', 'medium', 'hard'] as const).map((diff) => (
                  <button
                    key={diff}
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                      selectedDifficulty === diff
                        ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {diff === 'easy' ? 'Амархан' : diff === 'medium' ? 'Дундаж' : 'Хэцүү'}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Clock className="w-3 h-3 text-cyan-400" />
                Уралдах хугацаа
              </label>
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                {([30, 60, 120, 0] as const).map((dur) => (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => setSelectedDuration(dur)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      selectedDuration === dur
                        ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {dur === 0 ? 'Хязгааргүй' : `${dur}с`}
                  </button>
                ))}
              </div>
            </div>

            {/* Vehicle Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Уралдах хэрэгсэл
              </label>
              <div className="flex bg-slate-950 p-1 rounded-xl gap-1 border border-slate-800">
                {VEHICLES.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setVehicle(v.id)}
                    className={`px-3 py-1 rounded-lg text-sm flex items-center gap-1.5 transition-all ${
                      vehicle === v.id
                        ? 'bg-slate-800 text-cyan-400 shadow-md ring-1 ring-cyan-500/20'
                        : 'text-slate-400 hover:text-slate-200 opacity-60 hover:opacity-100'
                    }`}
                    title={v.name_mn}
                  >
                    <span>{v.emoji}</span>
                    <span className="text-xs font-semibold hidden sm:inline">{v.name_mn}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={initGame}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-all border border-slate-700/60"
            title="Шинэ өгүүлбэр ачаалах"
          >
            <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
            <span>Өөрчлөх</span>
          </button>
        </div>
      )}

      {/* Racetrack Section */}
      <div className="bg-slate-950 rounded-2xl border border-slate-900 shadow-xl p-5 mb-6 relative overflow-hidden">
        {/* Track Grid Lines */}
        <div className="absolute inset-y-0 left-10 right-10 border-x border-dashed border-slate-800 flex justify-between pointer-events-none">
          <div className="border-r border-dashed border-slate-800/40 w-1/4"></div>
          <div className="border-r border-dashed border-slate-800/40 w-1/4"></div>
          <div className="border-r border-dashed border-slate-800/40 w-1/4"></div>
        </div>

        {/* Lane */}
        <div className="relative py-8 flex items-center justify-between">
          <div className="text-xs font-mono text-slate-600 font-bold absolute left-0 uppercase">Эхлэл</div>
          <div className="text-xs font-mono text-cyan-400 font-bold absolute right-0 uppercase flex items-center gap-1">
            <span>Бариа</span>
            <span>🏁</span>
          </div>

          {/* Horse track track */}
          <div className="w-full mx-10 h-10 bg-slate-900/60 rounded-xl relative border border-slate-800/40 flex items-center">
            {/* Track finish flag patterns */}
            <div className="absolute right-0 top-0 bottom-0 w-2 bg-gradient-to-b from-cyan-500/20 via-transparent to-cyan-500/20 rounded-r-xl"></div>
            
            {/* Animated Vehicle */}
            <div
              className="absolute transition-all duration-300 ease-out flex flex-col items-center"
              style={{ left: `calc(${progressPercent}% - 24px)` }}
            >
              <div className="text-3xl filter drop-shadow-[0_4px_6px_rgba(255,255,255,0.15)] animate-bounce" style={{ animationDuration: isStarted && !isFinished ? '0.6s' : '0s' }}>
                {activeVehicle.emoji}
              </div>
              {/* Leaderboard player name tag */}
              <div className="absolute top-8 bg-cyan-500 text-slate-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shadow-md border border-cyan-400 whitespace-nowrap">
                {nickname || 'Тоглогч'} ({progressPercent}%)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Game Display (Word Promenade + Input Box) */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800/80 shadow-2xl p-6 md:p-8 mb-6">
        
        {/* Typing Statistics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Хурд (WPM)</span>
            <div className="flex items-center gap-1 mt-1 text-slate-100">
              <Flame className="w-5 h-5 text-orange-400 fill-orange-400/20" />
              <span className="text-xl font-mono font-bold">{wpm}</span>
            </div>
          </div>

          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Алдаа</span>
            <div className="flex items-center gap-1 mt-1 text-red-400">
              <AlertTriangle className="w-4.5 h-4.5 text-red-400" />
              <span className="text-xl font-mono font-bold">{mistakes}</span>
            </div>
          </div>

          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Нарийвчлал</span>
            <div className="flex items-center gap-1 mt-1 text-emerald-400">
              <span className="text-xl font-mono font-bold text-emerald-400">{accuracy}%</span>
            </div>
          </div>

          <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">Хугацаа</span>
            <div className="flex items-center gap-1 mt-1 text-cyan-400">
              <Clock className="w-4.5 h-4.5 text-cyan-400" />
              <span className="text-xl font-mono font-bold">
                {selectedDuration > 0
                  ? `${Math.max(0, selectedDuration - elapsedSeconds)}с`
                  : `${elapsedSeconds}с`}
              </span>
            </div>
          </div>
        </div>

        {/* Phrase Presentation Board */}
        <div className="bg-slate-950/60 rounded-xl border border-slate-800/80 p-5 md:p-6 mb-6 min-h-[100px] flex items-center justify-center select-none shadow-inner">
          <div className="leading-relaxed text-left">
            {renderPhraseCharacters()}
          </div>
        </div>

        {/* Active Input / Keyboard interface */}
        {!isFinished ? (
          <div>
            <input
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={handleInputChange}
              placeholder="Бичиж эхлэхэд хугацаа тооцож эхэлнэ..."
              className="w-full bg-slate-950 text-white rounded-xl px-5 py-4 font-mono text-base md:text-lg focus:outline-none focus:ring-4 focus:ring-cyan-500/20 focus:border-cyan-500 border border-slate-800 shadow-inner placeholder-slate-600"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck="false"
              disabled={isFinished}
            />
            <p className="text-slate-500 text-[11px] mt-2 text-center font-mono">
              💡 Зөвлөмж: Тэмдэгтүүдийг анхааралтай, зөв бичээрэй.
            </p>
          </div>
        ) : (
          /* Finished State Banner */
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 text-center shadow-xl">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 rounded-full mb-3">
              <Trophy className="w-6 h-6 animate-bounce text-cyan-400" />
            </div>
            <h3 className="font-sans font-extrabold text-xl text-white">Баяр хүргэе! Уралдаан амжилттай дууслаа!</h3>
            <p className="text-sm text-slate-400 mt-1">Оноо тань амжилттай бүртгэгдэж Шилдгүүдийн самбарт нэмэгдлээ.</p>

            <div className="flex flex-wrap justify-center gap-6 mt-6 py-4 border-y border-slate-800 max-w-md mx-auto">
              <div>
                <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">Нийт WPM</span>
                <span className="text-2xl font-bold text-cyan-400 font-mono">{wpm}</span>
              </div>
              <div>
                <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">Нийт алдаа</span>
                <span className="text-2xl font-bold text-red-400 font-mono">{mistakes}</span>
              </div>
              <div>
                <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">Нарийвчлал</span>
                <span className="text-2xl font-bold text-emerald-400 font-mono">{accuracy}%</span>
              </div>
              <div>
                <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">Хугацаа</span>
                <span className="text-2xl font-bold text-slate-300 font-mono">{elapsedSeconds}с</span>
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={initGame}
                className="inline-flex items-center gap-2 px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-bold transition-all shadow-lg shadow-cyan-500/20"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Дахин тоглох</span>
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
