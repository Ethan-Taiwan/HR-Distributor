import { useState, useEffect } from 'react';
import { Member, Winner } from './types';
import MemberManager from './components/MemberManager';
import PrizeDraw from './components/PrizeDraw';
import AutoGrouping from './components/AutoGrouping';
import { 
  Users, Gift, Layers, CheckCircle2, 
  HelpCircle, Sparkles, Database 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // 1. Initial LocalStorage Hydration
  const [members, setMembers] = useState<Member[]>(() => {
    try {
      const saved = localStorage.getItem('hr_tool_members');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });

  const [winners, setWinners] = useState<Winner[]>(() => {
    try {
      const saved = localStorage.getItem('hr_tool_winners');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });

  const [activeTab, setActiveTab] = useState<'members' | 'draw' | 'group'>('members');

  // Sync back to LocalStorage
  useEffect(() => {
    localStorage.setItem('hr_tool_members', JSON.stringify(members));
  }, [members]);

  useEffect(() => {
    localStorage.setItem('hr_tool_winners', JSON.stringify(winners));
  }, [winners]);

  // Sync functions
  const handleMembersChange = (newMembers: Member[]) => {
    setMembers(newMembers);
  };

  const handleWinnersChange = (newWinners: Winner[]) => {
    setWinners(newWinners);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans" id="app-root-container">
      {/* Top Professional Header Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
                HR 團隊抽籤與分組工具
              </h1>
              <p className="text-xs text-slate-500 font-medium">專為 HR 人事管理、團建活動與研討會設計的效率秘書</p>
            </div>
          </div>

          {/* Quick Active Members Status Capsule */}
          <div className="flex items-center gap-4">
            <div className="bg-indigo-50 border border-indigo-100 rounded-full px-4 py-1.5 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
              <span className="text-xs font-bold text-indigo-700">
                活動名單：{members.length} 人
              </span>
            </div>
            {winners.length > 0 && (
              <div className="bg-amber-50 border border-amber-100 rounded-full px-4 py-1.5 flex items-center gap-2">
                <span className="text-xs font-bold text-amber-700">
                  已中獎：{winners.length} 人
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Help Onboarding Guide Card */}
        {members.length === 0 && (
          <div className="bg-gradient-to-r from-indigo-500/5 to-purple-500/5 rounded-2xl border border-indigo-500/10 p-6 flex flex-col md:flex-row gap-5 items-start">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center flex-shrink-0">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-indigo-900 text-base">👋 歡迎使用 HR 效率小秘書！三步快速上手：</h4>
              <ul className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-indigo-850 pt-1">
                <li className="bg-white/80 p-3 rounded-xl border border-indigo-50/50">
                  <span className="font-extrabold text-indigo-600 block mb-1">Step 1：匯入名單</span>
                  在下面的「名單管理」中拖入您的 CSV 團隊表，或直接貼上多行姓名（亦可一鍵按上方測試資料載入）。
                </li>
                <li className="bg-white/80 p-3 rounded-xl border border-indigo-50/50">
                  <span className="font-extrabold text-indigo-600 block mb-1">Step 2：獎品抽籤</span>
                  前往「獎品抽籤」標籤，設定您的豐富獎項、中獎人數與是否允許重複，享受滾動抽獎動畫！
                </li>
                <li className="bg-white/80 p-3 rounded-xl border border-indigo-50/50">
                  <span className="font-extrabold text-indigo-600 block mb-1">Step 3：智慧分組</span>
                  前往「團隊分組」標籤，輸入要分組的人數，一鍵將全體隨機（或跨部門混和均勻）分組，並導出表格。
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* Navigation Tabs Header */}
        <div className="flex bg-slate-200/60 p-1.5 rounded-2xl w-full max-w-md mx-auto sm:mx-0 border border-slate-100">
          <button
            onClick={() => setActiveTab('members')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'members'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-550 hover:text-slate-900 hover:bg-slate-100/50'
            }`}
          >
            <Users className="w-4 h-4" />
            名單管理
          </button>
          <button
            onClick={() => setActiveTab('draw')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'draw'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-550 hover:text-slate-900 hover:bg-slate-100/50'
            }`}
          >
            <Gift className="w-4 h-4" />
            獎品抽籤
          </button>
          <button
            onClick={() => setActiveTab('group')}
            className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'group'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-550 hover:text-slate-900 hover:bg-slate-100/50'
            }`}
          >
            <Layers className="w-4 h-4" />
            隨機分組
          </button>
        </div>

        {/* Tab View Container */}
        <div className="min-h-[460px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'members' && (
                <MemberManager 
                  members={members} 
                  onMembersChange={handleMembersChange} 
                />
              )}

              {activeTab === 'draw' && (
                <PrizeDraw 
                  members={members} 
                  winners={winners} 
                  onWinnersChange={handleWinnersChange} 
                />
              )}

              {activeTab === 'group' && (
                <AutoGrouping 
                  members={members} 
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Clean Administrative Footer */}
      <footer className="bg-slate-100 border-t border-slate-200 mt-20 py-8 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-semibold text-slate-500">🏢 HR 團隊抽籤與分組工具</p>
          <p>所有上傳和貼上的個資僅會儲存於您當前的瀏覽器中（LocalStorage），安全且保密不外洩。</p>
        </div>
      </footer>
    </div>
  );
}
