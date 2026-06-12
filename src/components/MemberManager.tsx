import { useState, useRef, ChangeEvent, KeyboardEvent, DragEvent } from 'react';
import { Member } from '../types';
import { parseCSV } from '../utils/csv';
import { 
  Upload, Trash2, Plus, Search, Users, 
  FileText, Check, AlertCircle, RefreshCw, Clipboard
} from 'lucide-react';

interface MemberManagerProps {
  members: Member[];
  onMembersChange: (newMembers: Member[]) => void;
}

export default function MemberManager({ members, onMembersChange }: MemberManagerProps) {
  const [pasteText, setPasteText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Ready-to-go HR samples
  const loadSampleData = (type: 'fun' | 'corporate') => {
    let sampleList: Member[] = [];
    if (type === 'corporate') {
      sampleList = [
        { id: '1', name: '陳冠宇', department: '工程部' },
        { id: '2', name: '林雅婷', department: '工程部' },
        { id: '3', name: '張家豪', department: '行銷部' },
        { id: '4', name: '黃詩涵', department: '行銷部' },
        { id: '5', name: '李威廷', department: '設計部' },
        { id: '6', name: '吳美玲', department: '設計部' },
        { id: '7', name: '蔡志明', department: '人資部' },
        { id: '8', name: '劉怡君', department: '人資部' },
        { id: '9', name: '楊佳蓉', department: '財務部' },
        { id: '10', name: '賴建宏', department: '財務部' },
        { id: '11', name: '郭俊傑', department: '研發部' },
        { id: '12', name: '徐淑芬', department: '研發部' },
        { id: '13', name: '周杰倫', department: '公關部' },
        { id: '14', name: '蔡依林', department: '公關部' },
        { id: '15', name: '王力宏', department: '法務部' },
      ];
    } else {
      sampleList = [
        { id: 'f1', name: '趙子龍', department: '蜀漢營' },
        { id: 'f2', name: '關羽', department: '蜀漢營' },
        { id: 'f3', name: '張飛', department: '蜀漢營' },
        { id: 'f4', name: '諸葛亮', department: '蜀漢營' },
        { id: 'f5', name: '曹操', department: '曹魏營' },
        { id: 'f6', name: '司馬懿', department: '曹魏營' },
        { id: 'f7', name: '夏侯惇', department: '曹魏營' },
        { id: 'f8', name: '孫權', department: '東吳營' },
        { id: 'f9', name: '周瑜', department: '東吳營' },
        { id: 'f10', name: '陸遜', department: '東吳營' },
      ];
    }
    onMembersChange(sampleList);
    setFileError(null);
  };

  // Parsing pasted names (separated by newline, comma, space or semicolon)
  const handlePasteImport = () => {
    if (!pasteText.trim()) return;
    
    // Parse line by line
    const lines = pasteText.split('\n');
    const parsed: Member[] = [];
    
    lines.forEach((line, index) => {
      if (!line.trim()) return;
      
      // Attempt to split by common separators for name, department
      let name = line.trim();
      let department = undefined;
      
      const separators = [',', '，', '\t', ';', '；'];
      for (const sep of separators) {
        if (line.includes(sep)) {
          const parts = line.split(sep).map(p => p.trim());
          if (parts[0]) {
            name = parts[0];
            department = parts[1] || undefined;
            break;
          }
        }
      }
      
      parsed.push({
        id: `paste-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 6)}`,
        name,
        department
      });
    });

    if (parsed.length > 0) {
      onMembersChange([...members, ...parsed]);
      setPasteText('');
      setFileError(null);
    }
  };

  // Parsing CSV File upload
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = (file: File) => {
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt')) {
      setFileError('僅支援 .csv 或 .txt 文字檔案！');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      try {
        const parsedMembers = parseCSV(text);
        if (parsedMembers.length === 0) {
          setFileError('未能從檔案中解析出任何名單，請確認檔案格式！');
        } else {
          onMembersChange([...members, ...parsedMembers]);
          setFileError(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      } catch (err) {
        setFileError('解析檔案失敗，格式可能有誤！');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  // Drag and drop handlers
  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  // Manual Add Individual Member
  const handleManualAdd = () => {
    if (!newName.trim()) return;
    const newMember: Member = {
      id: `man-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: newName.trim(),
      department: newDept.trim() || undefined
    };
    onMembersChange([...members, newMember]);
    setNewName('');
    setNewDept('');
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleManualAdd();
    }
  };

  // Delete individual member
  const deleteMember = (id: string) => {
    onMembersChange(members.filter(m => m.id !== id));
  };

  // Clear all members
  const clearAllMembers = () => {
    if (window.confirm('確定要清空目前所有的群組成員名單嗎？')) {
      onMembersChange([]);
      setFileError(null);
    }
  };

  // Filter members based on search
  const filteredMembers = members.filter(m => {
    const q = searchQuery.toLowerCase();
    return m.name.toLowerCase().includes(q) || (m.department || '').toLowerCase().includes(q);
  });

  // Calculate stats
  const deptCount = Array.from(new Set(members.filter(m => m.department).map(m => m.department))).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="member-manager-container">
      {/* CSV and Paste Import Dashboard */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <Upload className="w-5 h-5 text-indigo-500" />
              1. 匯入團隊成員名單
            </h3>
            <div className="flex gap-2">
              <button 
                onClick={() => loadSampleData('corporate')}
                className="text-xs bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-200 font-medium transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                公司樣品名單 (15人)
              </button>
              <button 
                onClick={() => loadSampleData('fun')}
                className="text-xs bg-slate-50 hover:bg-purple-50 text-slate-600 hover:text-purple-600 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-purple-200 font-medium transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                趣味三國名單 (10人)
              </button>
            </div>
          </div>

          {/* Drap-and-Drop Area */}
          <div 
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragActive 
                ? 'border-indigo-500 bg-indigo-50/50' 
                : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50/50'
            }`}
          >
            <input 
              ref={fileInputRef}
              type="file" 
              accept=".csv,.txt"
              className="hidden" 
              onChange={handleFileUpload}
            />
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-500">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="font-semibold text-sm text-slate-700">
                  點擊或拖曳 CSV / TXT 檔案至此上傳
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  支援格式：有或無標頭欄位（第一欄為姓名、第二欄為部門）。格式如：姓名, 部門
                </p>
              </div>
            </div>
          </div>

          {fileError && (
            <div className="bg-rose-550/10 text-rose-600 text-sm px-4 py-3 rounded-xl flex items-center gap-2 border border-rose-100">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{fileError}</span>
            </div>
          )}

          <div className="relative flex py-2 items-center text-xs text-slate-400 uppercase">
            <div className="flex-grow border-t border-slate-100"></div>
            <span className="flex-shrink mx-4 font-medium">或者</span>
            <div className="flex-grow border-t border-slate-100"></div>
          </div>

          {/* Paste Names Area */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700 flex items-center gap-1.5">
              <Clipboard className="w-4 h-4 text-emerald-500" />
              直接貼上姓名或名單資料
            </label>
            <textarea
              rows={4}
              placeholder="請輸入或貼上名單，每行一人。選填部門：可用逗號分隔。例如：&#10;戴資穎, 羽球部&#10;周天成, 羽球部&#10;郭婞淳, 舉重部"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-slate-400"
            ></textarea>
            <button
              onClick={handlePasteImport}
              disabled={!pasteText.trim()}
              className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-100 disabled:text-slate-400 text-white font-medium text-sm py-2.5 px-4 rounded-xl transition-all cursor-pointer shadow-sm hover:shadow flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              批次新增貼上名單
            </button>
          </div>
        </div>

        {/* Manual Add Single Member */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-500" />
            2. 手動新增個別成員
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="姓名 (例如：李洋)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={handleKeyPress}
              className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-slate-400"
            />
            <input
              type="text"
              placeholder="部門 / 組別 (選填，例如：工程部)"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              onKeyDown={handleKeyPress}
              className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-slate-400"
            />
          </div>
          <button
            onClick={handleManualAdd}
            disabled={!newName.trim()}
            className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:bg-slate-100 disabled:text-slate-400 text-white font-semibold text-sm py-2.5 rounded-xl transition-all cursor-pointer shadow-xs"
          >
            加入名單
          </button>
        </div>
      </div>

      {/* Active Members Table & Analytics */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-slate-900 text-white rounded-2xl shadow-md p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium tracking-wide uppercase">名單統計數據</p>
              <h4 className="text-lg font-bold text-slate-100">當前匯入狀態</h4>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-800">
              <span className="text-xs text-slate-400 block mb-0.5">總人數</span>
              <span className="text-3xl font-extrabold text-indigo-400 font-mono">
                {members.length}
              </span>
              <span className="text-xs text-slate-400 ml-1">人</span>
            </div>
            <div className="bg-slate-800/60 rounded-xl p-3 border border-slate-800">
              <span className="text-xs text-slate-400 block mb-0.5">部門/群組數</span>
              <span className="text-3xl font-extrabold text-emerald-400 font-mono">
                {deptCount}
              </span>
              <span className="text-xs text-slate-400 ml-1">個</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-slate-100 p-6 flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 text-base">
              成員名單清單 ({filteredMembers.length}/{members.length})
            </h3>
            {members.length > 0 && (
              <button
                onClick={clearAllMembers}
                className="text-xs text-rose-500 hover:text-rose-600 font-medium transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                清空全體
              </button>
            )}
          </div>

          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="搜尋姓名或部門..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-sm border border-slate-200 rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-slate-400"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
            {filteredMembers.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 py-10">
                <Users className="w-10 h-10 text-slate-200 mb-2 stroke-[1.5]" />
                <p className="text-sm">
                  {members.length === 0 ? '目前名單為空，請從左側匯入' : '找不到符合條件的成員'}
                </p>
              </div>
            ) : (
              filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-50 hover:border-slate-100 hover:bg-slate-50/50 transition-all group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-semibold flex items-center justify-center flex-shrink-0">
                      {member.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-700 truncate">{member.name}</p>
                      {member.department && (
                        <span className="inline-block text-[10px] bg-slate-100 text-slate-500 font-medium px-1.5 py-0.5 rounded-md mt-0.5 max-w-[120px] truncate">
                          {member.department}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteMember(member.id)}
                    className="text-slate-350 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 transition-all cursor-pointer opacity-0 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
