import React, { useState, useRef } from 'react';
import { ClassRoster } from '../types';
import { Users, BookOpen, GraduationCap, Plus, FileText, Upload, ArrowRight, Trash2, FileSpreadsheet } from 'lucide-react';

interface RosterManagerProps {
  rosters: ClassRoster[];
  onAddRoster: (roster: ClassRoster) => void;
  onLoadRoster: (roster: ClassRoster, targetMode?: 'BEHAVIOR' | 'SUBJECT') => void;
  onDeleteRoster: (id: string) => void;
}

const RosterManager: React.FC<RosterManagerProps> = ({ rosters, onAddRoster, onLoadRoster, onDeleteRoster }) => {
  const [newClassName, setNewClassName] = useState('');
  const [newClassType, setNewClassType] = useState<'HOMEROOM' | 'SUBJECT'>('HOMEROOM');
  const [rawNames, setRawNames] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseStudentNames = (input: string): string[] => {
    const lines = input.split('\n').filter(line => line.trim() !== '');
    if (lines.length === 0) return [];

    // Detect delimiter (Tab for Excel, Comma for CSV)
    const firstLine = lines[0];
    let delimiter = '';
    if (firstLine.includes('\t')) delimiter = '\t';
    else if (firstLine.includes(',')) delimiter = ',';

    if (!delimiter) {
      // No delimiter found, assume simple list of names
      // Clean up headers if user pasted a single column with "이름"
      return lines
        .map(l => l.trim())
        .filter(l => l !== '이름' && l !== '성명' && l !== 'Name' && !l.includes('번호'));
    }

    // Has delimiter, try to find 'Name' column index
    const headers = lines[0].split(delimiter).map(h => h.trim());
    let nameIndex = headers.findIndex(h => ['이름', '성명', 'name', 'student name'].includes(h.toLowerCase()));
    
    let startIndex = 0;
    
    if (nameIndex !== -1) {
      // Header found, skip first line
      startIndex = 1;
    } else {
      // No explicit header found. Heuristic:
      // If 2+ columns, usually [No, Name] -> take 2nd column (index 1)
      // If 1 column, take 1st column (index 0)
      nameIndex = lines[0].split(delimiter).length >= 2 ? 1 : 0;
    }

    const names: string[] = [];
    for (let i = startIndex; i < lines.length; i++) {
      const parts = lines[i].split(delimiter);
      if (parts[nameIndex]) {
        // Remove quotes if present (common in CSV) and trim
        const name = parts[nameIndex].replace(/^["']|["']$/g, '').trim();
        // Skip if name looks like a number or empty
        if (name && isNaN(Number(name))) {
            names.push(name);
        }
      }
    }
    return names;
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim() || !rawNames.trim()) return;

    const names = parseStudentNames(rawNames);

    if (names.length === 0) {
        alert('유효한 학생 이름을 찾을 수 없습니다.');
        return;
    }

    const newRoster: ClassRoster = {
      id: Date.now().toString(),
      className: newClassName,
      type: newClassType,
      studentNames: names,
      createdAt: new Date().toLocaleDateString(),
    };

    onAddRoster(newRoster);
    
    // Reset form
    setNewClassName('');
    setRawNames('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    alert(`'${newClassName}' 명부(${names.length}명)가 등록되었습니다.`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const text = event.target?.result as string;
        setRawNames(text);
    };
    reader.readAsText(file); // Default usually UTF-8
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300 max-w-[1920px] mx-auto">
      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Left Column: Create New Roster */}
        <div className="lg:col-span-1">
          <div className="bg-white/60 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 p-6 sticky top-24">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
                <Upload className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-800">새 명부 등록</h2>
            </div>

            <form onSubmit={handleCreate} className="space-y-5">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-600 ml-1">명부 이름 (반/과목명)</label>
                <input
                  type="text"
                  placeholder="예: 3학년 5반, 심화수학 I"
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                 <label className="text-sm font-semibold text-slate-600 ml-1">유형 선택</label>
                 <div className="grid grid-cols-2 gap-2 p-1 bg-white/50 rounded-xl border border-slate-200">
                    <button
                        type="button"
                        onClick={() => setNewClassType('HOMEROOM')}
                        className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                            newClassType === 'HOMEROOM' 
                            ? 'bg-indigo-100 text-indigo-700 shadow-sm' 
                            : 'text-slate-500 hover:bg-white'
                        }`}
                    >
                        <GraduationCap className="w-4 h-4" /> 담임 (행발)
                    </button>
                    <button
                        type="button"
                        onClick={() => setNewClassType('SUBJECT')}
                        className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                            newClassType === 'SUBJECT' 
                            ? 'bg-purple-100 text-purple-700 shadow-sm' 
                            : 'text-slate-500 hover:bg-white'
                        }`}
                    >
                        <BookOpen className="w-4 h-4" /> 교과 (세특)
                    </button>
                 </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center mb-1 ml-1">
                    <label className="text-sm font-semibold text-slate-600">
                        학생 명단
                    </label>
                    <button 
                        type="button"
                        onClick={triggerFileUpload}
                        className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded-md hover:bg-indigo-50 transition-colors"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        엑셀/CSV 업로드
                    </button>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileUpload} 
                        accept=".csv,.txt" 
                        className="hidden" 
                    />
                </div>
                
                <textarea
                  placeholder={`예시:\n홍길동\n김철수\n\n또는 엑셀에서 [번호, 이름] 열을 복사하여 붙여넣으세요.\n1\t홍길동\n2\t김철수`}
                  className="w-full h-48 px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm resize-none placeholder-slate-400 font-mono"
                  value={rawNames}
                  onChange={(e) => setRawNames(e.target.value)}
                  required
                />
                <p className="text-xs text-slate-500 ml-1">
                    * [번호, 이름] 또는 [이름] 형식 지원. 헤더가 포함되어도 자동으로 인식합니다.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                명부 저장하기
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: My Rosters List */}
        <div className="lg:col-span-2 space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">나의 학생 명부</h2>
                <p className="text-slate-500">저장된 명부를 선택하여 작업을 시작하세요.</p>
            </div>

            {rosters.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 bg-white/40 border-2 border-dashed border-slate-300 rounded-2xl text-slate-400">
                    <FileText className="w-12 h-12 mb-3 opacity-50" />
                    <p>등록된 명부가 없습니다.</p>
                    <p className="text-sm mt-1">왼쪽에서 엑셀 파일 등을 업로드하여 명부를 등록해보세요.</p>
                </div>
            ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                    {rosters.map(roster => (
                        <div key={roster.id} className="group bg-white/70 hover:bg-white/90 backdrop-blur-sm p-6 rounded-2xl shadow-sm hover:shadow-xl border border-white/50 transition-all duration-300 relative overflow-hidden">
                            {/* Card Decoration */}
                            <div className={`absolute top-0 right-0 w-24 h-24 rounded-bl-full opacity-10 transition-transform group-hover:scale-110 ${roster.type === 'HOMEROOM' ? 'bg-indigo-600' : 'bg-purple-600'}`}></div>
                            
                            <div className="relative z-10">
                                <div className="flex justify-between items-start mb-4">
                                    <div className={`p-2 rounded-lg ${roster.type === 'HOMEROOM' ? 'bg-indigo-100 text-indigo-600' : 'bg-purple-100 text-purple-600'}`}>
                                        {roster.type === 'HOMEROOM' ? <GraduationCap className="w-6 h-6" /> : <BookOpen className="w-6 h-6" />}
                                    </div>
                                    <button 
                                        onClick={() => onDeleteRoster(roster.id)}
                                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                        title="삭제"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>

                                <h3 className="text-lg font-bold text-slate-800 mb-1">{roster.className}</h3>
                                <div className="flex items-center text-sm text-slate-500 mb-6">
                                    <Users className="w-4 h-4 mr-1.5" />
                                    <span>{roster.studentNames.length}명</span>
                                    <span className="mx-2">•</span>
                                    <span>{roster.createdAt}</span>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={() => onLoadRoster(roster, 'BEHAVIOR')}
                                        className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-all bg-indigo-50 text-indigo-600 hover:bg-indigo-100 hover:shadow-sm"
                                    >
                                        <GraduationCap className="w-4 h-4" />
                                        행발 작성
                                    </button>
                                    <button
                                        onClick={() => onLoadRoster(roster, 'SUBJECT')}
                                        className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-all bg-purple-50 text-purple-600 hover:bg-purple-100 hover:shadow-sm"
                                    >
                                        <BookOpen className="w-4 h-4" />
                                        세특 작성
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default RosterManager;