import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Timer, RefreshCw, Info, AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react';
import confetti from 'canvas-confetti';

// --- Types ---
interface Color {
  h: number;
  s: number;
  l: number;
}

interface GameState {
  score: number;
  timeLeft: number;
  isPlaying: boolean;
  level: number;
  grid: Color[];
  targetIndex: number;
  baseColor: Color;
  targetColor: Color;
  gameOver: boolean;
}

// --- Constants ---
const GRID_SIZE = 5;
const INITIAL_TIME = 30;
const INITIAL_DELTA = 15; // Percentage difference in lightness/saturation
const MIN_DELTA = 1.5; // Hardest difficulty

// --- Utilities ---
const generateRandomColor = (): Color => ({
  h: Math.floor(Math.random() * 360),
  s: 40 + Math.floor(Math.random() * 40), // 40-80%
  l: 40 + Math.floor(Math.random() * 30), // 40-70%
});

const colorToCss = (c: Color) => `hsl(${c.h}, ${c.s}%, ${c.l}%)`;

const getTargetColor = (base: Color, delta: number): Color => {
  // Randomly decide to shift lightness or saturation
  const shiftLightness = Math.random() > 0.5;
  const direction = base.l > 50 ? -1 : 1; // Shift towards middle to avoid clipping at 0 or 100
  
  if (shiftLightness) {
    return { ...base, l: Math.max(0, Math.min(100, base.l + direction * delta)) };
  } else {
    const sDir = base.s > 50 ? -1 : 1;
    return { ...base, s: Math.max(0, Math.min(100, base.s + sDir * delta)) };
  }
};

export default function App() {
  const [state, setState] = useState<GameState>({
    score: 0,
    timeLeft: INITIAL_TIME,
    isPlaying: false,
    level: 1,
    grid: [],
    targetIndex: -1,
    baseColor: { h: 0, s: 0, l: 0 },
    targetColor: { h: 0, s: 0, l: 0 },
    gameOver: false,
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const generateLevel = useCallback((currentScore: number) => {
    const base = generateRandomColor();
    // Difficulty curve: delta decreases as score increases
    const delta = Math.max(MIN_DELTA, INITIAL_DELTA - (currentScore * 0.5));
    const target = getTargetColor(base, delta);
    const targetIdx = Math.floor(Math.random() * (GRID_SIZE * GRID_SIZE));
    
    const newGrid = Array(GRID_SIZE * GRID_SIZE).fill(null).map((_, i) => 
      i === targetIdx ? target : base
    );

    return { base, target, targetIdx, newGrid };
  }, []);

  const startGame = () => {
    const { base, target, targetIdx, newGrid } = generateLevel(0);
    setState({
      score: 0,
      timeLeft: INITIAL_TIME,
      isPlaying: true,
      level: 1,
      grid: newGrid,
      targetIndex: targetIdx,
      baseColor: base,
      targetColor: target,
      gameOver: false,
    });
  };

  const handleTileClick = (index: number) => {
    if (!state.isPlaying || state.gameOver) return;

    if (index === state.targetIndex) {
      // Correct!
      const nextScore = state.score + 1;
      const { base, target, targetIdx, newGrid } = generateLevel(nextScore);
      
      setState(prev => ({
        ...prev,
        score: nextScore,
        level: prev.level + 1,
        grid: newGrid,
        targetIndex: targetIdx,
        baseColor: base,
        targetColor: target,
        // Add a bit of time for correct answer
        timeLeft: Math.min(INITIAL_TIME, prev.timeLeft + 2),
      }));

      if (nextScore % 10 === 0) {
        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
          colors: [colorToCss(state.baseColor)]
        });
      }
    } else {
      // Wrong! Penalty
      setState(prev => ({
        ...prev,
        timeLeft: Math.max(0, prev.timeLeft - 3),
      }));
    }
  };

  useEffect(() => {
    if (state.isPlaying && state.timeLeft > 0 && !state.gameOver) {
      timerRef.current = setInterval(() => {
        setState(prev => {
          if (prev.timeLeft <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return { ...prev, timeLeft: 0, isPlaying: false, gameOver: true };
          }
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.isPlaying, state.gameOver]);

  const currentDelta = Math.max(MIN_DELTA, INITIAL_DELTA - (state.score * 0.5)).toFixed(1);

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#1A1A1A] font-sans selection:bg-emerald-100">
      {/* Navigation / Header */}
      <header className="border-b border-black/5 px-6 py-4 flex justify-between items-center sticky top-0 bg-white/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center text-white shadow-sm">
            <Trophy size={18} />
          </div>
          <h1 className="font-bold tracking-tight text-lg">Chroma Vision</h1>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest font-bold text-black/40">Score</span>
            <span className="font-mono text-xl font-medium leading-none">{state.score}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest font-bold text-black/40">Time</span>
            <span className={`font-mono text-xl font-medium leading-none ${state.timeLeft < 10 ? 'text-red-500 animate-pulse' : ''}`}>
              {state.timeLeft}s
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 flex flex-col items-center">
        {!state.isPlaying && !state.gameOver ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-8 max-w-lg"
          >
            <div className="space-y-4">
              <h2 className="text-5xl font-bold tracking-tighter leading-tight">
                Test your <span className="text-emerald-500 italic">artistic</span> eye.
              </h2>
              <p className="text-black/60 text-lg leading-relaxed">
                Find the unique color block in the grid. As you progress, the difference becomes nearly invisible.
              </p>
            </div>

            <button 
              onClick={startGame}
              className="group relative px-8 py-4 bg-black text-white rounded-full font-bold text-lg overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-xl shadow-black/10"
            >
              <span className="relative z-10 flex items-center gap-2">
                Start Challenge <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-teal-500 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            <div className="pt-8 grid grid-cols-3 gap-4">
              {[
                { icon: <Timer size={16} />, label: "30s Start" },
                { icon: <AlertCircle size={16} />, label: "Subtle Deltas" },
                { icon: <Info size={16} />, label: "Art Student Level" },
              ].map((item, i) => (
                <div key={i} className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-black/5 border border-black/5">
                  <div className="text-emerald-600">{item.icon}</div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-black/50">{item.label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        ) : (
          <div className="w-full flex flex-col items-center gap-8">
            {/* The Grid */}
            <div 
              className="grid gap-2 w-full max-w-[500px] aspect-square p-2 bg-white rounded-3xl shadow-2xl shadow-black/5 border border-black/5"
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
              }}
            >
              <AnimatePresence mode="popLayout">
                {state.grid.map((color, i) => (
                  <motion.button
                    key={`${state.level}-${i}`}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ delay: (i % GRID_SIZE) * 0.02 + Math.floor(i / GRID_SIZE) * 0.02 }}
                    onClick={() => handleTileClick(i)}
                    className="w-full h-full rounded-lg transition-transform active:scale-90 cursor-pointer shadow-sm"
                    style={{ backgroundColor: colorToCss(color) }}
                  />
                ))}
              </AnimatePresence>
            </div>

            {/* Difficulty Info */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-4 w-full max-w-md"
            >
              <div className="w-full bg-black/5 rounded-2xl p-6 border border-black/5 space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Info size={14} className="text-emerald-600" />
                    <span className="text-xs font-bold uppercase tracking-widest text-black/40">Color Analysis</span>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-1 bg-emerald-100 text-emerald-700 rounded-md">
                    Δ {currentDelta}%
                  </span>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="h-1.5 w-full bg-black/10 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-emerald-500"
                        initial={{ width: "100%" }}
                        animate={{ width: `${(parseFloat(currentDelta) / INITIAL_DELTA) * 100}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-bold text-black/30 uppercase tracking-tighter">
                      <span>Beginner</span>
                      <span>Expert</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-black/50 leading-relaxed italic">
                  The difference is currently applied to the <span className="text-black font-medium">Lightness</span> or <span className="text-black font-medium">Saturation</span> channel of the HSL color space.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </main>

      {/* Game Over Modal */}
      <AnimatePresence>
        {state.gameOver && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-white/60 backdrop-blur-xl"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              className="bg-white rounded-[40px] shadow-2xl border border-black/5 p-10 max-w-md w-full text-center space-y-8"
            >
              <div className="space-y-2">
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-4">
                  <Trophy size={40} />
                </div>
                <h2 className="text-3xl font-bold tracking-tight">Challenge Complete</h2>
                <p className="text-black/50 font-medium">Your color sensitivity is impressive.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-black/5 p-6 rounded-3xl">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-black/40 mb-1">Final Score</span>
                  <span className="text-4xl font-bold tracking-tight">{state.score}</span>
                </div>
                <div className="bg-black/5 p-6 rounded-3xl">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-black/40 mb-1">Precision</span>
                  <span className="text-4xl font-bold tracking-tight">{Math.max(0, 100 - parseFloat(currentDelta) * 5).toFixed(0)}%</span>
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={startGame}
                  className="w-full py-4 bg-black text-white rounded-2xl font-bold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <RefreshCw size={20} /> Try Again
                </button>
                <button 
                  onClick={() => setState(prev => ({ ...prev, gameOver: false, isPlaying: false }))}
                  className="w-full py-4 bg-black/5 text-black/60 rounded-2xl font-bold hover:bg-black/10 transition-all"
                >
                  Back to Menu
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background Decorative Elements */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-200 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-teal-200 blur-[120px]" />
      </div>
    </div>
  );
}
