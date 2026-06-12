import { useState, useEffect } from 'react';
import { Member, Group } from '../types';
import { exportGroupsToCSV } from '../utils/csv';
import { 
  Users, Layers, Sparkles, Sliders, ArrowUpDown, 
  Download, Shuffle, RefreshCw, Move, Check, X, Edit2
} from 'lucide-react';
import { motion } from 'motion/react';

interface AutoGroupingProps {
  members: Member[];
}

const CREATIVE_NAMES = [
  '破浪先鋒隊', '卓越星辰隊', '智慧夢想小組', '火箭創新隊', '同心築夢組', 
  '極速雷霆組', '黃金奇蹟隊', '跨界探索者', '不畏風雨隊', '星火相傳組', 
  '登峰攀登隊', '藍圖共創組', '先鋒開拓隊', '光速極客隊', '無限能量隊', 
  '綠色生機組', '熱血造夢小隊', '戰略智囊團', '巔峰超越組', '破密解讀者'
];

export default function AutoGrouping({ members }: AutoGroupingProps) {
  // Config States
  const [groupBasis, setGroupBasis] = useState<'bySize' | 'byCount'>('bySize');
  const [groupBasisValue, setGroupBasisValue] = useState<number>(3); // Default 3 members per group or 3 groups
  const [mixDepartment, setMixDepartment] = useState<boolean>(true);
  const [namingStyle, setNamingStyle] = useState<'numeric' | 'creative'>('numeric');

  // Grouped Results
  const [groups, setGroups] = useState<Group[]>([]);
  
  // Interactive adjustment state
  const [selectedMemberForMove, setSelectedMemberForMove] = useState<{ member: Member, sourceGroupId: string } | null>(null);
  const [isSwappingMode, setIsSwappingMode] = useState<boolean>(false);

  // Auto group recalculations
  useEffect(() => {
    // If members database is empty, reset groups
    if (members.length === 0) {
      setGroups([]);
    }
  }, [members]);

  // Helper: Fisher-Yates Shuffle
  const shuffle = <T,>(array: T[]): T[] => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // Run Grouping Engine
  const executeGrouping = () => {
    if (members.length === 0) return;

    let candidatePool = [...members];
    const totalCount = candidatePool.length;

    // Calculate target number of groups
    let targetNumGroups = 2;
    if (groupBasis === 'bySize') {
      const size = Math.max(1, groupBasisValue);
      targetNumGroups = Math.max(1, Math.ceil(totalCount / size));
    } else {
      targetNumGroups = Math.max(1, Math.min(groupBasisValue, totalCount));
    }

    // Step 1: Shuffle/Sort matching our mixDepartment setting
    let distributedPool: Member[] = [];

    if (mixDepartment) {
      // Cross-Department Smart Mixing
      const deptsMap: Record<string, Member[]> = {};
      
      candidatePool.forEach(m => {
        const d = m.department || '未分配';
        if (!deptsMap[d]) deptsMap[d] = [];
        deptsMap[d].push(m);
      });

      // Shuffle subsets
      Object.keys(deptsMap).forEach(d => {
        deptsMap[d] = shuffle(deptsMap[d]);
      });

      // Extract round-robin fashion so same departmembers are maximized separated
      const deptNames = Object.keys(deptsMap);
      let hasMore = true;
      let roundIdx = 0;
      
      while (hasMore) {
        hasMore = false;
        deptNames.forEach(d => {
          if (deptsMap[d].length > roundIdx) {
            distributedPool.push(deptsMap[d][roundIdx]);
            hasMore = true;
          }
        });
        roundIdx++;
      }
    } else {
      // Pure fully randomized
      distributedPool = shuffle(candidatePool);
    }

    // Step 2: Initialize empty target groups
    const resultGroups: Group[] = Array.from({ length: targetNumGroups }, (_, idx) => {
      let gName = '';
      if (namingStyle === 'creative') {
        gName = CREATIVE_NAMES[idx] || `戰隊 ${idx + 1} 組`;
      } else {
        gName = `第 ${idx + 1} 組`;
      }
      return {
        id: `group-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 5)}`,
        name: gName,
        members: []
      };
    });

    // Step 3: Distribute round-robin into groups to maintain size-parity
    distributedPool.forEach((member, index) => {
      const targetGroupIdx = index % targetNumGroups;
      resultGroups[targetGroupIdx].members.push(member);
    });

    setGroups(resultGroups);
    setSelectedMemberForMove(null);
  };

  // Export Results
  const triggerExportCSV = () => {
    if (groups.length === 0) return;
    const csvContent = exportGroupsToCSV(groups);
    
    // Add UTF-8 BOM so Microsoft Excel can read Traditional Chinese without garbled characters
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `分組結果_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Click adjustments: swap or move
  const startMoveFlow = (member: Member, sourceGroupId: string) => {
    setSelectedMemberForMove({ member, sourceGroupId });
    setIsSwappingMode(false);
  };

  // Move member to another group directly
  const moveMemberToGroup = (targetGroupId: string) => {
    if (!selectedMemberForMove) return;
    const { member, sourceGroupId } = selectedMemberForMove;
    if (sourceGroupId === targetGroupId) {
      setSelectedMemberForMove(null);
      return;
    }

    setGroups(prevGroups => {
      return prevGroups.map(group => {
        if (group.id === sourceGroupId) {
          return {
            ...group,
            members: group.members.filter(m => m.id !== member.id)
          };
        }
        if (group.id === targetGroupId) {
          return {
            ...group,
            members: [...group.members, member]
          };
        }
        return group;
      });
    });

    setSelectedMemberForMove(null);
  };

  // Swap members
  const executeSwapMembers = (m1: Member, g1Id: string, m2: Member, g2Id: string) => {
    if (g1Id === g2Id) {
      setSelectedMemberForMove(null);
      return;
    }

    setGroups(prevGroups => {
      return prevGroups.map(group => {
        if (group.id === g1Id) {
          // Replace m1 with m2
          return {
            ...group,
            members: group.members.map(m => m.id === m1.id ? m2 : m)
          };
        }
        if (group.id === g2Id) {
          // Replace m2 with m1
          return {
            ...group,
            members: group.members.map(m => m.id === m2.id ? m1 : m)
          };
        }
        return group;
      });
    });

    setSelectedMemberForMove(null);
  };

  return (
    <div className="space-y-6" id="auto-grouping-container">
      {/* Configuration Settings */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 space-y-6">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <Sliders className="w-5 h-5 text-indigo-500" />
          分組規則與設定
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Basis config option */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
            <span className="text-xs font-bold text-slate-500 block uppercase">分組基準</span>
            <div className="flex bg-slate-200/50 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setGroupBasis('bySize');
                  setGroupBasisValue(3);
                }}
                className={`flex-1 py-1 px-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  groupBasis === 'bySize' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                每組人數
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupBasis('byCount');
                  setGroupBasisValue(3);
                }}
                className={`flex-1 py-1 px-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  groupBasis === 'byCount' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                總共組數
              </button>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-slate-550 font-medium">
                {groupBasis === 'bySize' ? '每組指定：' : '指定分出：'}
              </span>
              <input
                type="number"
                min={1}
                max={Math.max(1, members.length)}
                value={groupBasisValue}
                onChange={(e) => setGroupBasisValue(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-16 border border-slate-200 bg-white rounded-lg px-2 py-1 text-xs text-center focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
              />
              <span className="text-xs text-slate-455">
                {groupBasis === 'bySize' ? '人' : '組'}
              </span>
            </div>
          </div>

          {/* Smart department mix option */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 block uppercase">分組演算法</span>
              <span className="text-xs text-slate-400 mt-1 block leading-relaxed">
                混和部門後能最大化分散同部門成員
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-slate-600">
                {mixDepartment ? '跨部門混和分組' : '完全隨機亂數'}
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={mixDepartment}
                  onChange={(e) => setMixDepartment(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-10 h-5.5 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>
          </div>

          {/* Creative Naming option */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 block uppercase">組別命名風格</span>
              <span className="text-xs text-slate-400 mt-1 block leading-relaxed">
                可選趣味戰隊名稱或正常第數字名稱
              </span>
            </div>
            <div className="flex bg-slate-200/50 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setNamingStyle('numeric')}
                className={`flex-1 py-1 px-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  namingStyle === 'numeric' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                第 N 組
              </button>
              <button
                type="button"
                onClick={() => setNamingStyle('creative')}
                className={`flex-1 py-1 px-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  namingStyle === 'creative' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                戰隊稱號
              </button>
            </div>
          </div>

          {/* Distribute action */}
          <div className="flex flex-col justify-end">
            <button
              onClick={executeGrouping}
              disabled={members.length === 0}
              className="w-full h-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 py-4"
            >
              <Shuffle className="w-5 h-5" />
              <span>進行一鍵分組</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Micro Actions Modal/Bar for swapping members */}
      {selectedMemberForMove && (
        <div className="bg-amber-450/10 border border-amber-300 text-amber-900 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-bounce"></div>
            <span className="text-xs sm:text-sm font-semibold">
              已選中成員「<span className="text-indigo-600 font-extrabold">{selectedMemberForMove.member.name}</span>」。
              請在下方點選目標組別【移動】他，或開啟「交換模式」與其他組成員【對調】。
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSwappingMode(!isSwappingMode)}
              className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer transition-all ${
                isSwappingMode 
                  ? 'bg-amber-550 text-white border-amber-500' 
                  : 'bg-white text-amber-700 border-amber-200 hover:bg-slate-50'
              }`}
            >
              其餘交換模式: {isSwappingMode ? 'ON (對調)' : 'OFF (僅移動)'}
            </button>
            <button
              onClick={() => setSelectedMemberForMove(null)}
              className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-705 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer transition-all flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              取消微調
            </button>
          </div>
        </div>
      )}

      {/* Visualized columns layout */}
      {groups.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-12 text-center text-slate-400">
          <Users className="w-16 h-16 text-slate-200 mx-auto mb-3 stroke-[1.2]" />
          <h4 className="font-semibold text-base text-slate-700">尚未產生分組結果</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {members.length === 0 
              ? '請先到名單管理標籤中，貼上或上傳您的 HR 團隊成員名單。' 
              : '設定好上方的分組機制（如人數或組數）後，點選「進行一鍵分組」。'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h4 className="text-base font-bold text-slate-800">
                分組結果報告 ({groups.length} 個組別)
              </h4>
              <span className="text-xs bg-slate-100 text-slate-550 font-medium px-2 py-1 rounded-md">
                成員總數 {members.length} 人，每組平均 {Math.ceil(members.length / groups.length)} 人
              </span>
            </div>
            <button
              onClick={triggerExportCSV}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-250 font-bold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              導出分組 CSV 文件
            </button>
          </div>

          {/* Group Columns Container */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {groups.map((group) => {
              const isTargetMoveDest = selectedMemberForMove && selectedMemberForMove.sourceGroupId !== group.id;
              
              return (
                <div
                  key={group.id}
                  className={`bg-white rounded-2xl shadow-xs border transition-all p-4 flex flex-col justify-between min-h-[220px] ${
                    isTargetMoveDest && !isSwappingMode
                      ? 'border-indigo-400 bg-indigo-50/20 ring-2 ring-indigo-451/20' 
                      : 'border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div>
                    {/* Header Group */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100/80 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-5 rounded-full bg-indigo-500"></div>
                        <span className="font-extrabold text-sm text-slate-800">{group.name}</span>
                      </div>
                      <span className="text-[10px] bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded-full">
                        {group.members.length} 人
                      </span>
                    </div>

                    {/* Member rows in group */}
                    <div className="space-y-2 max-h-[280px] overflow-y-auto pr-0.5">
                      {group.members.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-350 italic">
                          本組已無成員
                        </div>
                      ) : (
                        group.members.map((member) => {
                          const isBeingSwappedOrMoved = selectedMemberForMove && selectedMemberForMove.member.id === member.id;
                          
                          return (
                            <div
                              key={member.id}
                              onClick={() => {
                                if (selectedMemberForMove) {
                                  if (isSwappingMode) {
                                    // Swap
                                    executeSwapMembers(
                                      selectedMemberForMove.member, 
                                      selectedMemberForMove.sourceGroupId, 
                                      member, 
                                      group.id
                                    );
                                  } else {
                                    // Direct Click to other member inside target move
                                    if (selectedMemberForMove.sourceGroupId !== group.id) {
                                      moveMemberToGroup(group.id);
                                    } else {
                                      setSelectedMemberForMove(null);
                                    }
                                  }
                                } else {
                                  startMoveFlow(member, group.id);
                                }
                              }}
                              className={`p-2 rounded-xl text-xs flex items-center justify-between border cursor-pointer group transition-all ${
                                isBeingSwappedOrMoved
                                  ? 'bg-amber-450/20 border-amber-300 text-amber-900 font-bold'
                                  : isSwappingMode && selectedMemberForMove && selectedMemberForMove.sourceGroupId !== group.id
                                    ? 'bg-amber-50/60 border-amber-200 hover:bg-amber-100/50'
                                    : 'border-slate-50 hover:border-indigo-150 hover:bg-slate-50 bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div className={`w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${
                                  isBeingSwappedOrMoved ? 'bg-amber-500 text-white' : 'bg-indigo-50 text-indigo-600'
                                }`}>
                                  {member.name.charAt(0)}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-700 truncate">{member.name}</p>
                                  {member.department && (
                                    <span className="text-[9px] text-slate-400 block truncate">{member.department}</span>
                                  )}
                                </div>
                              </div>

                              {/* Hover adjustment indicator */}
                              <div className="flex-shrink-0">
                                {isBeingSwappedOrMoved ? (
                                  <X className="w-3.5 h-3.5 text-amber-600 hover:scale-110" />
                                ) : isSwappingMode && selectedMemberForMove && selectedMemberForMove.sourceGroupId !== group.id ? (
                                  <ArrowUpDown className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                                ) : isTargetMoveDest && !isSwappingMode ? (
                                  <Check className="w-3.5 h-3.5 text-indigo-500" />
                                ) : (
                                  <Move className="w-3.5 h-3.5 text-slate-350 opacity-0 group-hover:opacity-100 transition-opacity" />
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Direct Drop option for non-swap move */}
                  {isTargetMoveDest && !isSwappingMode && (
                    <button
                      onClick={() => moveMemberToGroup(group.id)}
                      className="mt-3 w-full bg-indigo-500 hover:bg-indigo-600 text-white text-[11px] font-bold py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      放入此組
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
