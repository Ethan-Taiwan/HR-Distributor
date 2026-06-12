import { useState, useEffect, useRef } from 'react';
import { Member, Winner } from '../types';
import { 
  Gift, Play, RotateCcw, Award, CheckCircle, 
  HelpCircle, Trash2, FileSpreadsheet, Eye, UserCheck 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PrizeDrawProps {
  members: Member[];
  winners: Winner[];
  onWinnersChange: (newWinners: Winner[]) => void;
  onRemoveMembers?: (memberIds: string[]) => void;
}

export default function PrizeDraw({ 
  members, 
  winners, 
  onWinnersChange,
  onRemoveMembers 
}: PrizeDrawProps) {
  // Config States
  const [prizeName, setPrizeName] = useState('特等獎');
  const [drawCount, setDrawCount] = useState<number>(1);
  const [allowDuplicate, setAllowDuplicate] = useState<boolean>(false);

  // Drawing Animation States
  const [isDrawing, setIsDrawing] = useState(false);
  const [rollingName, setRollingName] = useState('？ ？ ？');
  const [rollingDept, setRollingDept] = useState('');
  const [currentWinnerBatch, setCurrentWinnerBatch] = useState<Member[]>([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const [drawingProgressText, setDrawingProgressText] = useState('');

  // Sounds (Web Audio API)
  const playTick = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    } catch (_) {}
  };

  const playFanfare = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
        gain.gain.setValueAtTime(0.06, ctx.currentTime + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.12);
        osc.stop(ctx.currentTime + idx * 0.12 + 0.4);
      });
    } catch (_) {}
  };

  // Run Prize Draw
  const startDraw = async () => {
    if (members.length === 0) return;
    
    // Filter available candidates
    let candidates = [...members];
    if (!allowDuplicate) {
      const luckyUserIds = new Set(winners.map(w => w.memberId));
      candidates = members.filter(m => !luckyUserIds.has(m.id));
    }

    if (candidates.length === 0) {
      alert('所有參與成員均已中獎！若要重複抽籤，請開啟「允許重複中獎」或重置中獎記錄。');
      return;
    }

    const countToDraw = Math.min(drawCount, candidates.length);
    if (countToDraw <= 0) return;

    setIsDrawing(true);
    setShowConfetti(false);
    setCurrentWinnerBatch([]);

    // Select actual winners beforehand
    const selectedWinners: Member[] = [];
    const pool = [...candidates];
    
    for (let i = 0; i < countToDraw; i++) {
      const randIdx = Math.floor(Math.random() * pool.length);
      selectedWinners.push(pool[randIdx]);
      if (!allowDuplicate) {
        pool.splice(randIdx, 1); // Remove to avoid duplicates in the same batch
      }
    }

    // Interactive sequentially drawing effect
    for (let currentStep = 0; currentStep < countToDraw; currentStep++) {
      setDrawingProgressText(`正在進行第 ${currentStep + 1} / ${countToDraw} 位抽獎...`);
      const targetWinner = selectedWinners[currentStep];

      // Custom slot rolling speed ramp up & down sequence
      let intervalMs = 30;
      const totalRolls = 20; // total name changes before landing
      
      for (let roll = 0; roll < totalRolls; roll++) {
        // Find dummy rolling display names
        const dummyMember = members[Math.floor(Math.random() * members.length)];
        setRollingName(dummyMember.name);
        setRollingDept(dummyMember.department || '未分配部門');
        playTick();

        // Calculate dynamic easing delay: slow down towards the end
        if (roll > 14) {
          intervalMs += 60;
        } else if (roll > 10) {
          intervalMs += 25;
        }

        await new Promise(resolve => setTimeout(resolve, intervalMs));
      }

      // Land on target winner
      setRollingName(targetWinner.name);
      setRollingDept(targetWinner.department || '無部門欄位');
      playFanfare();
      
      setCurrentWinnerBatch(prev => [...prev, targetWinner]);
      
      // Add the single winner to overall list
      const timestamp = new Date().toLocaleString('zh-TW', { hour12: false });
      const newWinnerObj: Winner = {
        id: `win-${Date.now()}-${currentStep}-${Math.random().toString(36).substring(2, 5)}`,
        drawTime: timestamp,
        prizeName: prizeName.trim() || '大獎',
        memberId: targetWinner.id,
        memberName: targetWinner.name,
      };
      
      onWinnersChange([newWinnerObj, ...winners]);
      
      // Delay before starting the next drawing to let user view
      if (currentStep < countToDraw - 1) {
        await new Promise(resolve => setTimeout(resolve, 1400));
      }
    }

    // Complete Batched draws
    setDrawingProgressText(`恭喜中獎！本次成功抽出 ${countToDraw} 位幸運兒！`);
    setIsDrawing(false);
    setShowConfetti(true);

    // Turn off confetti after fine time
    setTimeout(() => {
      setShowConfetti(false);
    }, 6000);
  };

  // Reset winners log
  const clearWinners = () => {
    if (window.confirm('確定要清空目前「所有」已中獎的歷史記錄嗎？')) {
      onWinnersChange([]);
      setCurrentWinnerBatch([]);
      setRollingName('？ ？ ？');
      setRollingDept('');
      setShowConfetti(false);
      setDrawingProgressText('');
    }
  };

  // Filter members that haven't won yet
  const nonWinnersCount = members.filter(
    m => !winners.some(w => w.memberId === m.id)
  ).length;

  // Export Winners to CSV File
  const exportWinnersCSV = () => {
    if (winners.length === 0) return;
    const headers = ['抽籤時間', '獎項名稱', '得獎者姓名'];
    const rows = [headers.join(',')];
    winners.forEach(w => {
      rows.push(`"${w.drawTime}","${w.prizeName.replace(/"/g, '""')}","${w.memberName.replace(/"/g, '""')}"`);
    });
    
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `中獎名單_${prizeName}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="prize-draw-container">
      {/* Configure Raffle */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 space-y-5">
          <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <Gift className="w-5 h-5 text-indigo-500" />
            1. 設定抽籤規則
          </h3>

          <div className="space-y-4">
            {/* Input Prize */}
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">
                獎項名稱 / 獎品描述
              </label>
              <input
                type="text"
                placeholder="例如：特等獎 iPhone 15"
                value={prizeName}
                onChange={(e) => setPrizeName(e.target.value)}
                disabled={isDrawing}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-slate-400 disabled:bg-slate-50 disabled:text-slate-450 font-medium"
              />
            </div>

            {/* Input Draw Count */}
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">
                預計抽出人數
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 5, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setDrawCount(num)}
                    disabled={isDrawing}
                    className={`flex-1 py-2 px-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                      drawCount === num
                        ? 'bg-indigo-500 text-white border-indigo-500 shadow-xs'
                        : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50'
                    }`}
                  >
                    {num} 人
                  </button>
                ))}
              </div>
              <div className="pt-1.5 flex items-center gap-2">
                <span className="text-xs text-slate-500 whitespace-nowrap">自訂人數:</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, allowDuplicate ? 1000 : members.length)}
                  value={drawCount}
                  onChange={(e) => setDrawCount(Math.max(1, parseInt(e.target.value) || 1))}
                  disabled={isDrawing}
                  className="w-20 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-center focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-slate-50"
                />
                <span className="text-xs text-slate-455">人</span>
              </div>
            </div>

            {/* Toggle Repeat Draw */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-slate-700 block">允許重複中獎</span>
                <span className="text-xs text-slate-400">開啟後已抽中者依然會留在名單抽籤池中</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowDuplicate}
                  onChange={(e) => setAllowDuplicate(e.target.checked)}
                  disabled={isDrawing}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>
          </div>

          <div className="text-xs text-slate-455 flex items-center gap-1.5 p-2 bg-indigo-50/50 rounded-lg text-indigo-700 border border-indigo-100/30">
            <UserCheck className="w-4 h-4 flex-shrink-0" />
            <span>
              {!allowDuplicate 
                ? `抽籤池目前尚有 ${nonWinnersCount} / ${members.length} 人符合抽籤資格` 
                : `重複抽籤模式已開啟，全體 ${members.length} 人每次均可再次被抽中`}
            </span>
          </div>

          <button
            onClick={startDraw}
            disabled={isDrawing || members.length === 0}
            className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 disabled:from-slate-100 disabled:to-slate-100 disabled:text-slate-400 text-white font-bold py-3 px-6 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 text-base"
          >
            <Play className="w-5 h-5 fill-current" />
            開始抽籤
          </button>
        </div>
      </div>

      {/* Drawing Stage & Winners Output */}
      <div className="lg:col-span-7 space-y-6">
        {/* Dynamic Display Board */}
        <div className="bg-slate-900 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center p-8 border border-slate-800 text-center min-h-[280px]">
          {/* Confetti Animation Elements */}
          {showConfetti && (
            <div className="absolute inset-0 pointer-events-none opacity-80 overflow-hidden">
              {Array.from({ length: 45 }).map((_, i) => {
                const colors = ['bg-amber-450', 'bg-red-400', 'bg-blue-400', 'bg-emerald-400', 'bg-yellow-400', 'bg-pink-400'];
                const randColor = colors[Math.floor(Math.random() * colors.length)];
                const leftSpeed = Math.random() * 100;
                const animDelay = Math.random() * 3;
                const size = Math.random() * 8 + 6;
                return (
                  <div
                    key={i}
                    className={`absolute rounded-full ${randColor}`}
                    style={{
                      width: `${size}px`,
                      height: `${size}px`,
                      left: `${leftSpeed}%`,
                      top: `-20px`,
                      animation: `fall 4.5s linear infinite`,
                      animationDelay: `${animDelay}s`
                    }}
                  />
                );
              })}
              <style>{`
                @keyframes fall {
                  0% { transform: translateY(0) rotate(0deg); opacity: 1; }
                  100% { transform: translateY(320px) rotate(360deg); opacity: 0; }
                }
              `}</style>
            </div>
          )}

          {/* Golden Ambient Glow */}
          <div className="absolute -top-16 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-16 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>

          {/* Active drawing status banner */}
          <div className="text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-2 px-3 py-1 bg-indigo-950/50 rounded-full border border-indigo-900/40">
            {isDrawing ? '正在隨機篩選名單...' : '抽籤顯示看板'}
          </div>

          {/* Large Spinning Window */}
          <div className="my-3 py-4 space-y-1">
            <motion.div 
              key={rollingName}
              initial={{ scale: 0.9, opacity: 0.8 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.08 }}
              className={`text-4xl sm:text-5xl font-extrabold tracking-wide ${
                isDrawing ? 'text-slate-200' : 'text-amber-400 font-serif drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)]'
              }`}
            >
              {rollingName}
            </motion.div>
            {rollingDept && (
              <p className="text-slate-400 text-xs font-mono tracking-wider">{rollingDept}</p>
            )}
          </div>

          <div className="text-xs text-slate-550 mt-4 min-h-[16px] font-medium">
            {drawingProgressText || (members.length === 0 ? '⚠️ 請先前往「名單管理」匯入名單' : '設定好規則後，點擊「開始抽籤」進行抽取')}
          </div>

          {/* Current Batch of Winners shown inside stage */}
          {currentWinnerBatch.length > 0 && !isDrawing && (
            <div className="mt-6 w-full max-w-md pt-4 border-t border-slate-800/80">
              <span className="text-[10px] text-slate-500 font-bold block mb-2 uppercase tracking-wider">本輪幸運中獎者</span>
              <div className="flex flex-wrap justify-center gap-2">
                {currentWinnerBatch.map((winner, idx) => (
                  <motion.div
                    key={winner.id}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: idx * 0.1, type: 'spring', stiffness: 200 }}
                    className="bg-amber-500/10 border border-amber-550/20 text-amber-300 text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>{winner.name}</span>
                    {winner.department && <span className="text-[9px] text-amber-400/70">({winner.department})</span>}
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* History of Winners Log */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              中獎歷史紀錄台 ({winners.length})
            </h4>
            {winners.length > 0 && (
              <div className="flex gap-2">
                <button
                  onClick={exportWinnersCSV}
                  className="text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-600 px-3 py-1.5 rounded-lg border border-emerald-200 font-medium transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  導出 CSV 文件
                </button>
                <button
                  onClick={clearWinners}
                  className="text-xs text-rose-500 hover:text-rose-600 font-medium transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  清除紀錄
                </button>
              </div>
            )}
          </div>

          <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1">
            {winners.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                <HelpCircle className="w-8 h-8 text-slate-200 mx-auto mb-1 stroke-[1.5]" />
                <p className="text-xs">尚無任何抽籤得獎紀錄，趕緊抽出第一位幸運兒吧！</p>
              </div>
            ) : (
              <AnimatePresence>
                {winners.map((winner, idx) => (
                  <motion.div
                    key={winner.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-50 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-amber-50 border border-amber-100 text-amber-600 rounded-lg flex items-center justify-center font-extrabold text-sm">
                        {winners.length - idx}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-700">{winner.memberName}</span>
                          <span className="text-[10px] bg-indigo-50 text-indigo-600 font-semibold px-2 py-0.5 rounded-md">
                            {winner.prizeName}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                          時間: {winner.drawTime}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
