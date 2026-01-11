import React, { useState, useCallback } from 'react';
import { Student, TabType, ClassRoster } from './types';
import StudentRow from './components/StudentRow';
import AuthScreen from './components/AuthScreen';
import RosterManager from './components/RosterManager';
import { generateStudentOpinion, generateSubjectOpinion, correctSpelling, refineText } from './services/openaiService';
import { Users, Sparkles, Download, Info, BookOpen, GraduationCap, Home, ArrowRight, LogIn, UserPlus, LogOut, FileText, Plus, Lock } from 'lucide-react';

const INITIAL_STUDENT_COUNT = 30;

// Dummy initial roster data for demonstration
const INITIAL_ROSTERS: ClassRoster[] = [
    {
        id: '1',
        className: '1학년 3반 (예시)',
        type: 'HOMEROOM',
        studentNames: ['김민준', '이서준', '박도윤', '최예준', '정시우'],
        createdAt: new Date().toLocaleDateString()
    },
    {
        id: '2',
        className: '심화영어 I (예시)',
        type: 'SUBJECT',
        studentNames: ['강지우', '조민수', '윤서연', '장하은', '임지훈', '한지우'],
        createdAt: new Date().toLocaleDateString()
    }
];

const createEmptyStudents = (count: number = INITIAL_STUDENT_COUNT, names: string[] = []): Student[] => 
  Array.from({ length: Math.max(count, names.length) }, (_, i) => ({
    id: i + 1,
    name: names[i] || '',
    characteristics: '',
    activity: '',
    observation: '',
    opinion: '',
    isGenerating: false,
    isCheckingSpelling: false,
    isRefining: false,
  }));

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('HOME');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  
  // Roster State
  const [rosters, setRosters] = useState<ClassRoster[]>(INITIAL_ROSTERS);

  // Maintain separate states for each tab
  const [behaviorStudents, setBehaviorStudents] = useState<Student[]>(createEmptyStudents());
  const [subjectStudents, setSubjectStudents] = useState<Student[]>(createEmptyStudents());
  
  const [isGlobalGenerating, setIsGlobalGenerating] = useState(false);

  // Helper to get current active students
  const students = activeTab === 'BEHAVIOR' ? behaviorStudents : subjectStudents;
  const setStudents = activeTab === 'BEHAVIOR' ? setBehaviorStudents : setSubjectStudents;

  const handleLoginSuccess = () => {
      setIsLoggedIn(true);
      setActiveTab('ROSTER'); // Redirect to roster management after login
  };

  const handleLogout = () => {
      setIsLoggedIn(false);
      setActiveTab('HOME');
  };

  const handleProtectedNavigation = (tab: TabType) => {
    if (isLoggedIn) {
      setActiveTab(tab);
    } else {
      setShowLoginModal(true);
    }
  };

  const handleAddRoster = (newRoster: ClassRoster) => {
      setRosters(prev => [...prev, newRoster]);
  };

  const handleDeleteRoster = (id: string) => {
      setRosters(prev => prev.filter(r => r.id !== id));
  };

  const handleLoadRoster = (roster: ClassRoster, targetMode?: 'BEHAVIOR' | 'SUBJECT') => {
      // Create new student list from roster names
      const newStudents = createEmptyStudents(30, roster.studentNames);
      
      const mode = targetMode || (roster.type === 'HOMEROOM' ? 'BEHAVIOR' : 'SUBJECT');

      if (mode === 'BEHAVIOR') {
          setBehaviorStudents(newStudents);
          setActiveTab('BEHAVIOR');
      } else {
          setSubjectStudents(newStudents);
          setActiveTab('SUBJECT');
      }
  };

  const handleUpdateStudent = useCallback((id: number, field: keyof Student, value: string) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  }, [setStudents]);

  const handleAddRow = useCallback(() => {
    setStudents(prev => {
        const nextId = prev.length > 0 ? prev[prev.length - 1].id + 1 : 1;
        return [...prev, {
            id: nextId,
            name: '',
            characteristics: '',
            activity: '',
            observation: '',
            opinion: '',
            isGenerating: false,
            isCheckingSpelling: false,
            isRefining: false,
        }];
    });
  }, [setStudents]);

  const handleGenerateOne = useCallback(async (id: number) => {
    const currentStudent = students.find(s => s.id === id);
    if (!currentStudent) return;
    
    // Validation based on tab
    const isValid = activeTab === 'BEHAVIOR' 
      ? (currentStudent.characteristics || currentStudent.observation)
      : (currentStudent.activity || currentStudent.observation);
      
    if (!isValid) return;

    setStudents(prev => prev.map(s => s.id === id ? { ...s, isGenerating: true, error: undefined } : s));

    try {
      let opinion = '';
      if (activeTab === 'BEHAVIOR') {
        opinion = await generateStudentOpinion(
          currentStudent.name,
          currentStudent.characteristics,
          currentStudent.observation
        );
      } else {
        opinion = await generateSubjectOpinion(
          currentStudent.name,
          currentStudent.activity || '',
          currentStudent.observation
        );
      }
      setStudents(prev => prev.map(s => s.id === id ? { ...s, opinion, isGenerating: false } : s));
    } catch (error) {
      setStudents(prev => prev.map(s => s.id === id ? { ...s, isGenerating: false, error: 'Failed' } : s));
    }
  }, [students, activeTab, setStudents]);

  const handleCheckSpelling = useCallback(async (id: number) => {
    const currentStudent = students.find(s => s.id === id);
    if (!currentStudent || !currentStudent.opinion) return;

    setStudents(prev => prev.map(s => s.id === id ? { ...s, isCheckingSpelling: true } : s));

    try {
      const corrected = await correctSpelling(currentStudent.opinion);
      setStudents(prev => prev.map(s => s.id === id ? { ...s, opinion: corrected, isCheckingSpelling: false } : s));
    } catch (error) {
      setStudents(prev => prev.map(s => s.id === id ? { ...s, isCheckingSpelling: false, error: 'Failed' } : s));
    }
  }, [students, setStudents]);

  const handleRefine = useCallback(async (id: number, instruction?: string) => {
    const currentStudent = students.find(s => s.id === id);
    if (!currentStudent || !currentStudent.opinion) return;

    setStudents(prev => prev.map(s => s.id === id ? { ...s, isRefining: true } : s));

    try {
      const refined = await refineText(currentStudent.opinion, instruction);
      setStudents(prev => prev.map(s => s.id === id ? { ...s, opinion: refined, isRefining: false } : s));
    } catch (error) {
      setStudents(prev => prev.map(s => s.id === id ? { ...s, isRefining: false, error: 'Failed' } : s));
    }
  }, [students, setStudents]);

  const handleGenerateAll = async () => {
    if (activeTab === 'HOME' || activeTab === 'LOGIN' || activeTab === 'SIGNUP' || activeTab === 'ROSTER') return;

    setIsGlobalGenerating(true);
    // Filter students who have at least some data
    const validStudents = students.filter(s => {
        if (activeTab === 'BEHAVIOR') {
            return (s.characteristics || s.observation) && !s.isGenerating;
        } else {
            return (s.activity) && !s.isGenerating;
        }
    });
    
    const promises = validStudents.map(student => handleGenerateOne(student.id));
    await Promise.allSettled(promises);
    setIsGlobalGenerating(false);
  };

  const handleExportCSV = () => {
    if (activeTab === 'HOME' || activeTab === 'LOGIN' || activeTab === 'SIGNUP' || activeTab === 'ROSTER') return;

    let headers: string[] = [];
    let rowMapper: (s: Student) => string = () => '';

    if (activeTab === 'BEHAVIOR') {
      headers = ['번호', '이름', '학생 특성', '교사 관찰', '종합 의견'];
      rowMapper = (s) => [
          s.id,
          `"${s.name.replace(/"/g, '""')}"`,
          `"${s.characteristics.replace(/"/g, '""')}"`,
          `"${s.observation.replace(/"/g, '""')}"`,
          `"${s.opinion.replace(/"/g, '""')}"`
        ].join(',');
    } else {
      headers = ['번호', '이름', '활동 내용', '교사 관찰', '세특 의견'];
      rowMapper = (s) => [
          s.id,
          `"${s.name.replace(/"/g, '""')}"`,
          `"${s.activity?.replace(/"/g, '""') || ''}"`,
          `"${s.observation.replace(/"/g, '""')}"`,
          `"${s.opinion.replace(/"/g, '""')}"`
        ].join(',');
    }

    const csvContent = [headers.join(','), ...students.map(rowMapper)].join('\n');
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    const fileName = activeTab === 'BEHAVIOR' ? '행동특성및종합의견.csv' : '과목별세부능력및특기사항.csv';
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderHomeScreen = () => (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-140px)] p-6 sm:p-12 text-center max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="bg-white/40 backdrop-blur-xl p-8 sm:p-16 rounded-[2.5rem] shadow-2xl border border-white/60 w-full relative overflow-hidden">
         {/* Decorative Gradients inside Home Card */}
         <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-indigo-200 rounded-full mix-blend-multiply filter blur-[80px] opacity-30 animate-pulse"></div>
         <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-pink-200 rounded-full mix-blend-multiply filter blur-[80px] opacity-30"></div>

         <div className="relative z-10">
            <div className="mb-8 flex justify-center">
              <div className="p-5 bg-indigo-600 rounded-3xl shadow-xl shadow-indigo-500/30 text-white transform hover:scale-105 transition-transform duration-300">
                  <Users className="w-16 h-16" />
              </div>
            </div>
            
            <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-800 mb-6 tracking-tight leading-tight">
                선생님의 업무를<br className="hidden sm:block" /> 더 <span className="text-indigo-600">쉽고</span>, <span className="text-purple-600">빠르게</span>
            </h2>
            <p className="text-lg text-slate-600 mb-14 max-w-2xl mx-auto leading-relaxed">
                Gemini AI 기술을 활용하여 학교생활기록부 작성을 도와드립니다.<br/>
                학생의 특성을 입력하고 버튼만 누르면, 전문적인 생기부 문구가 완성됩니다.
            </p>

            <div className="grid md:grid-cols-2 gap-6 sm:gap-10 w-full max-w-4xl mx-auto">
                {/* Behavior Card */}
                <button 
                    onClick={() => handleProtectedNavigation('BEHAVIOR')}
                    className="group relative bg-white/70 hover:bg-white/90 p-8 rounded-3xl shadow-lg border border-white/50 hover:border-indigo-300 transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-indigo-500/10 text-left focus:outline-none focus:ring-4 focus:ring-indigo-500/20"
                >
                    <div className="absolute top-6 right-6 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <GraduationCap className="w-24 h-24 text-indigo-600 rotate-12" />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-6 group-hover:scale-110 transition-transform">
                            <GraduationCap className="w-7 h-7" />
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800 mb-3">행동특성 및 종합의견</h3>
                        <p className="text-slate-500 mb-8 leading-relaxed">
                            학생의 인성, 리더십, 공동체 의식 등 행동 특성 키워드를 입력하여 종합 의견을 생성합니다.
                        </p>
                        <div className="mt-auto flex items-center text-indigo-600 font-bold group-hover:gap-2 transition-all">
                            시작하기 <ArrowRight className="w-5 h-5 ml-2" />
                        </div>
                    </div>
                </button>

                {/* Subject Card */}
                <button 
                    onClick={() => handleProtectedNavigation('SUBJECT')}
                    className="group relative bg-white/70 hover:bg-white/90 p-8 rounded-3xl shadow-lg border border-white/50 hover:border-purple-300 transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-purple-500/10 text-left focus:outline-none focus:ring-4 focus:ring-purple-500/20"
                >
                    <div className="absolute top-6 right-6 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <BookOpen className="w-24 h-24 text-purple-600 rotate-12" />
                    </div>
                    <div className="flex flex-col h-full relative z-10">
                        <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 mb-6 group-hover:scale-110 transition-transform">
                            <BookOpen className="w-7 h-7" />
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800 mb-3">과목별 세부능력 및 특기사항</h3>
                        <p className="text-slate-500 mb-8 leading-relaxed">
                             과목명, 학습 활동, 성취 수준 등을 입력하여 교과 세특을 전문적인 어조로 완성합니다.
                        </p>
                        <div className="mt-auto flex items-center text-purple-600 font-bold group-hover:gap-2 transition-all">
                            시작하기 <ArrowRight className="w-5 h-5 ml-2" />
                        </div>
                    </div>
                </button>
            </div>
         </div>
      </div>
    </div>
  );

  const isAuthTab = activeTab === 'LOGIN' || activeTab === 'SIGNUP';
  const isInputTab = activeTab === 'BEHAVIOR' || activeTab === 'SUBJECT';

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Background Decorative Blobs */}
      <div className="fixed top-[-20%] left-[-10%] w-[600px] h-[600px] bg-purple-300 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-pulse"></div>
      <div className="fixed top-[10%] right-[-10%] w-[500px] h-[500px] bg-blue-300 rounded-full mix-blend-multiply filter blur-[100px] opacity-40"></div>
      <div className="fixed bottom-[-10%] left-[20%] w-[600px] h-[600px] bg-pink-300 rounded-full mix-blend-multiply filter blur-[100px] opacity-40"></div>

      {/* Header Section */}
      <header className="sticky top-0 z-30 bg-white/40 backdrop-blur-xl border-b border-white/20 shadow-[0_4px_30px_rgba(0,0,0,0.03)]">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer group" 
            onClick={() => setActiveTab('HOME')}
          >
            <div className="p-2 bg-indigo-600/90 rounded-xl shadow-lg shadow-indigo-500/30 text-white backdrop-blur-sm group-hover:scale-105 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">NEIS 생기부 생성 도우미</h1>
              <p className="text-xs text-slate-500 font-medium">Gemini Powered AI Assistance</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Auth Buttons */}
            {!isLoggedIn ? (
                !isAuthTab && (
                <div className="flex items-center mr-2 gap-2">
                    <button
                    onClick={() => setActiveTab('LOGIN')}
                    className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors bg-white/50 hover:bg-white/80 rounded-lg border border-white/40"
                    >
                    <LogIn className="w-3.5 h-3.5 mr-1.5" />
                    로그인
                    </button>
                    <button
                    onClick={() => setActiveTab('SIGNUP')}
                    className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600/90 hover:bg-indigo-600 rounded-lg shadow-sm transition-colors"
                    >
                    <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                    회원가입
                    </button>
                </div>
                )
            ) : (
                <div className="flex items-center mr-2 gap-2">
                    <button
                    onClick={handleLogout}
                    className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors hover:bg-red-50 rounded-lg"
                    >
                    <LogOut className="w-3.5 h-3.5 mr-1.5" />
                    로그아웃
                    </button>
                </div>
            )}

            {isInputTab && (
              <>
                 <div className="h-6 w-px bg-slate-300/50 mx-1 hidden sm:block"></div>
                 <button
                  onClick={handleExportCSV}
                  className="inline-flex items-center px-4 py-2 border border-white/40 shadow-sm text-sm font-medium rounded-xl text-slate-700 bg-white/50 hover:bg-white/80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all backdrop-blur-sm"
                >
                  <Download className="w-4 h-4 mr-2" />
                  엑셀(CSV)
                </button>
                
                <button
                  onClick={handleGenerateAll}
                  disabled={isGlobalGenerating}
                  className={`
                    inline-flex items-center px-4 py-2 border border-transparent shadow-lg shadow-indigo-500/20 text-sm font-medium rounded-xl text-white 
                    ${isGlobalGenerating ? 'bg-indigo-400 cursor-wait' : 'bg-indigo-600/90 hover:bg-indigo-600 hover:shadow-indigo-500/40'}
                    focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all backdrop-blur-sm
                  `}
                >
                  {isGlobalGenerating ? (
                    <>
                      <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                      일괄 생성 중...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      일괄 생성
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 mt-2 pb-0">
            <div className="flex space-x-2 overflow-x-auto no-scrollbar">
                <button
                    onClick={() => setActiveTab('HOME')}
                    className={`
                        flex items-center px-5 py-2.5 text-sm font-semibold rounded-t-xl transition-all duration-300 relative overflow-hidden group whitespace-nowrap
                        ${activeTab === 'HOME' 
                            ? 'bg-white/60 text-indigo-700 shadow-[0_-5px_20px_rgba(255,255,255,0.4)] border-t border-x border-white/40' 
                            : 'text-slate-500 hover:text-indigo-600 hover:bg-white/30'}
                    `}
                >
                    <div className={`absolute inset-0 bg-gradient-to-t from-white/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${activeTab === 'HOME' ? 'opacity-100' : ''}`}></div>
                    <Home className="w-4 h-4 mr-2 relative z-10" />
                    <span className="relative z-10">홈으로</span>
                    {activeTab === 'HOME' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>}
                </button>

                {isLoggedIn && (
                    <button
                        onClick={() => setActiveTab('ROSTER')}
                        className={`
                            flex items-center px-5 py-2.5 text-sm font-semibold rounded-t-xl transition-all duration-300 relative overflow-hidden group whitespace-nowrap
                            ${activeTab === 'ROSTER' 
                                ? 'bg-white/60 text-indigo-700 shadow-[0_-5px_20px_rgba(255,255,255,0.4)] border-t border-x border-white/40' 
                                : 'text-slate-500 hover:text-indigo-600 hover:bg-white/30'}
                        `}
                    >
                        <div className={`absolute inset-0 bg-gradient-to-t from-white/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${activeTab === 'ROSTER' ? 'opacity-100' : ''}`}></div>
                        <FileText className="w-4 h-4 mr-2 relative z-10" />
                        <span className="relative z-10">학생 명부 관리</span>
                        {activeTab === 'ROSTER' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>}
                    </button>
                )}

                <button
                    onClick={() => handleProtectedNavigation('BEHAVIOR')}
                    className={`
                        flex items-center px-5 py-2.5 text-sm font-semibold rounded-t-xl transition-all duration-300 relative overflow-hidden group whitespace-nowrap
                        ${activeTab === 'BEHAVIOR' 
                            ? 'bg-white/60 text-indigo-700 shadow-[0_-5px_20px_rgba(255,255,255,0.4)] border-t border-x border-white/40' 
                            : 'text-slate-500 hover:text-indigo-600 hover:bg-white/30'}
                    `}
                >
                    <div className={`absolute inset-0 bg-gradient-to-t from-white/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${activeTab === 'BEHAVIOR' ? 'opacity-100' : ''}`}></div>
                    <GraduationCap className="w-4 h-4 mr-2 relative z-10" />
                    <span className="relative z-10">행동특성 및 종합의견</span>
                    {activeTab === 'BEHAVIOR' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>}
                </button>
                <button
                    onClick={() => handleProtectedNavigation('SUBJECT')}
                    className={`
                        flex items-center px-5 py-2.5 text-sm font-semibold rounded-t-xl transition-all duration-300 relative overflow-hidden group whitespace-nowrap
                        ${activeTab === 'SUBJECT' 
                            ? 'bg-white/60 text-indigo-700 shadow-[0_-5px_20px_rgba(255,255,255,0.4)] border-t border-x border-white/40' 
                            : 'text-slate-500 hover:text-indigo-600 hover:bg-white/30'}
                    `}
                >
                    <div className={`absolute inset-0 bg-gradient-to-t from-white/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${activeTab === 'SUBJECT' ? 'opacity-100' : ''}`}></div>
                    <BookOpen className="w-4 h-4 mr-2 relative z-10" />
                    <span className="relative z-10">과목별 세특</span>
                    {activeTab === 'SUBJECT' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"></div>}
                </button>
            </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto relative z-10">
        {activeTab === 'HOME' ? (
          renderHomeScreen()
        ) : isAuthTab ? (
          <AuthScreen 
            type={activeTab as 'LOGIN' | 'SIGNUP'} 
            onNavigate={setActiveTab} 
            onLoginSuccess={handleLoginSuccess}
          />
        ) : activeTab === 'ROSTER' ? (
          <RosterManager 
             rosters={rosters}
             onAddRoster={handleAddRoster}
             onLoadRoster={handleLoadRoster}
             onDeleteRoster={handleDeleteRoster}
          />
        ) : (
          <div className="p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300">
            <div className="max-w-[1920px] mx-auto bg-white/40 backdrop-blur-xl rounded-2xl shadow-[0_8px_32px_0_rgba(31,38,135,0.1)] border border-white/40 overflow-hidden ring-1 ring-white/30">
              
              {/* Grid Header - Updated columns to 5, merged last one */}
              <div className="grid grid-cols-[50px_100px_1fr_1fr_2fr] bg-white/50 backdrop-blur-md border-b border-white/30 text-xs font-bold text-slate-500 uppercase tracking-wider sticky top-0 z-20 shadow-sm">
                <div className="p-3 text-center border-r border-white/30">번호</div>
                <div className="p-3 text-center border-r border-white/30">이름</div>
                
                {/* Dynamic Header Column */}
                <div className="p-3 border-r border-white/30">
                    {activeTab === 'BEHAVIOR' ? '학생 특성 (키워드)' : '활동 내용'}
                </div>

                <div className="p-3 border-r border-white/30">교사 작성 (기초 자료)</div>
                {/* Merged Header */}
                <div className="p-3 text-center">AI 생성 결과 ({activeTab === 'BEHAVIOR' ? '종합의견' : '세특'})</div>
              </div>

              {/* Grid Body - Updated columns to 5 */}
              <div className="grid grid-cols-[50px_100px_1fr_1fr_2fr] divide-y divide-white/20">
                {students.map((student) => (
                  <StudentRow
                    key={`${activeTab}-${student.id}`}
                    mode={activeTab}
                    student={student}
                    onUpdate={handleUpdateStudent}
                    onGenerate={handleGenerateOne}
                    onCheckSpelling={handleCheckSpelling}
                    onRefine={handleRefine}
                  />
                ))}

                {/* Add Row Button */}
                <div className="col-span-5 p-2">
                   <button
                     onClick={handleAddRow}
                     className="w-full py-3 rounded-xl border-2 border-dashed border-slate-300/60 text-slate-500 hover:text-indigo-600 hover:border-indigo-400 hover:bg-white/40 transition-all duration-200 flex items-center justify-center gap-2 font-medium text-sm"
                   >
                     <Plus className="w-4 h-4" />
                     학생 추가하기
                   </button>
                </div>
              </div>
            </div>

            <div className="mt-6 text-center text-sm font-medium text-slate-500/80 drop-shadow-sm">
                {activeTab === 'BEHAVIOR' ? (
                    <p>Tip: 학생의 인성, 리더십 등 특성을 입력하면 종합 의견을 생성합니다.</p>
                ) : (
                    <p>Tip: 과목명과 수행평가, 학습 주제를 입력하면 과목별 세부능력을 생성합니다.</p>
                )}
            </div>
          </div>
        )}
      </main>

      {/* Login Required Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm" onClick={() => setShowLoginModal(false)}></div>
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/60 p-6 max-w-sm w-full relative z-10 transform scale-100 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 mb-4">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">로그인이 필요합니다</h3>
              <p className="text-slate-500 text-sm mb-6">
                이 기능을 사용하시려면<br/>먼저 로그인을 해주세요.
              </p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => setShowLoginModal(false)}
                  className="flex-1 py-2.5 px-4 bg-white border border-slate-200 rounded-xl text-slate-600 font-medium hover:bg-slate-50 transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={() => {
                    setShowLoginModal(false);
                    setActiveTab('LOGIN');
                  }}
                  className="flex-1 py-2.5 px-4 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 shadow-lg shadow-indigo-500/30 transition-colors"
                >
                  로그인하기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;