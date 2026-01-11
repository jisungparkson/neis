import React, { useEffect, useState, useCallback } from 'react';
import { Student, TabType } from '../types';
import { calculateNeisBytes } from '../utils/byteCount';
import { Loader2, AlertCircle, Zap, Bot, X, Check, Send } from 'lucide-react';

interface StudentRowProps {
  student: Student;
  mode: TabType;
  onUpdate: (id: number, field: keyof Student, value: string) => void;
  onGenerate: (id: number) => void;
  onCheckSpelling: (id: number) => void;
  onRefine: (id: number, instruction?: string) => void;
}

const StudentRow: React.FC<StudentRowProps> = ({ 
  student, 
  mode, 
  onUpdate, 
  onGenerate,
  onCheckSpelling,
  onRefine
}) => {
  const [byteCount, setByteCount] = useState(0);
  const [isRefineMode, setIsRefineMode] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState('');

  useEffect(() => {
    setByteCount(calculateNeisBytes(student.opinion));
  }, [student.opinion]);

  // Reset refine mode when student is updating or finishes loading
  useEffect(() => {
    if (!student.isRefining) {
        setIsRefineMode(false);
        setRefineInstruction('');
    }
  }, [student.isRefining]);

  const handleChange = useCallback((field: keyof Student, value: string) => {
    onUpdate(student.id, field, value);
  }, [student.id, onUpdate]);

  const handleRefineSubmit = () => {
      if (!refineInstruction.trim()) return;
      onRefine(student.id, refineInstruction);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleRefineSubmit();
      }
  };

  const baseTextareaClass = "w-full h-full min-h-[120px] p-2 bg-transparent border-none resize-none focus:ring-2 focus:ring-indigo-400/50 focus:bg-white/60 transition-all duration-200 rounded-sm text-sm leading-relaxed placeholder-slate-400";
  
  // Validation for enabling the button
  const isValid = mode === 'BEHAVIOR' 
    ? (student.characteristics || student.observation)
    : (student.activity || student.observation);

  const isAnyLoading = student.isGenerating || student.isCheckingSpelling || student.isRefining;

  return (
    <div className="contents group">
      {/* ID */}
      <div className="border-b border-r border-white/40 bg-white/30 p-2 flex items-center justify-center font-medium text-slate-500 text-sm backdrop-blur-sm">
        {student.id}
      </div>

      {/* Name */}
      <div className="border-b border-r border-white/40 bg-white/40 p-0 relative backdrop-blur-sm">
        <textarea
          className={`${baseTextareaClass} text-center font-medium`}
          placeholder="이름"
          value={student.name}
          onChange={(e) => handleChange('name', e.target.value)}
        />
      </div>

      {/* Input Column 1: Characteristics (Behavior) OR Activity (Subject) */}
      <div className="border-b border-r border-white/40 bg-white/40 p-0 relative backdrop-blur-sm">
        {mode === 'BEHAVIOR' ? (
          <textarea
            className={baseTextareaClass}
            placeholder="예: 성실함, 리더십, 배려심..."
            value={student.characteristics}
            onChange={(e) => handleChange('characteristics', e.target.value)}
          />
        ) : (
          <textarea
            className={baseTextareaClass}
            placeholder="과목명 및 학습 주제/활동 (예: 수학I - 미분 탐구 발표)"
            value={student.activity || ''}
            onChange={(e) => handleChange('activity', e.target.value)}
          />
        )}
      </div>

      {/* Input Column 2: Observation */}
      <div className="border-b border-r border-white/40 bg-white/40 p-0 relative backdrop-blur-sm">
        <textarea
          className={baseTextareaClass}
          placeholder={mode === 'BEHAVIOR' ? "구체적인 관찰 내용나 에피소드..." : "성취 수준, 수행 태도, 세부 관찰 내용..."}
          value={student.observation}
          onChange={(e) => handleChange('observation', e.target.value)}
        />
      </div>

      {/* Opinion (AI Result) & Actions Merged */}
      <div className="border-b border-white/40 p-0 relative bg-indigo-50/40 backdrop-blur-sm flex flex-col">
        {/* Textarea Area */}
        <div className="relative flex-1 min-h-[160px]">
          <textarea
            className={`${baseTextareaClass} pb-8`} // Add some padding bottom to separate from footer visually if needed
            placeholder={student.isGenerating ? "AI가 생성 중입니다..." : "AI 생성 결과가 여기에 표시됩니다."}
            value={student.opinion}
            onChange={(e) => handleChange('opinion', e.target.value)}
            readOnly={isAnyLoading}
          />
          {isAnyLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/30 backdrop-blur-[2px] z-10">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            </div>
          )}
          {student.error && (
              <div className="absolute top-2 right-2 flex items-center text-red-500 text-xs bg-white/80 backdrop-blur-md px-2 py-1 rounded shadow-sm border border-red-100 z-10">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  오류
              </div>
          )}
        </div>

        {/* Toolbar Footer */}
        <div className="flex flex-col border-t border-indigo-100/50 bg-white/30 backdrop-blur-sm">
            {/* Conditional Rendering: Refine Input Mode vs Button Mode */}
            {isRefineMode ? (
                <div className="flex items-center gap-2 p-2 bg-indigo-50/80 animate-in slide-in-from-bottom-2 duration-200">
                    <Bot className="w-4 h-4 text-indigo-600 ml-1" />
                    <input
                        type="text"
                        className="flex-1 px-3 py-1.5 text-xs border border-indigo-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500/30 bg-white"
                        placeholder="어떻게 수정할까요? (예: 좀 더 구체적으로, 분량을 줄여줘)"
                        value={refineInstruction}
                        onChange={(e) => setRefineInstruction(e.target.value)}
                        onKeyDown={handleKeyDown}
                        autoFocus
                    />
                    <button
                        onClick={handleRefineSubmit}
                        className="p-1.5 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors shadow-sm"
                        title="수정 실행"
                    >
                        <Send className="w-3.5 h-3.5" />
                    </button>
                    <button
                        onClick={() => setIsRefineMode(false)}
                        className="p-1.5 bg-white text-slate-500 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
                        title="취소"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            ) : (
                <div className="flex items-center justify-end gap-2 p-3">
                    {/* Byte Count Info - Left Aligned */}
                    <div className="mr-auto text-xs text-slate-500 font-medium flex items-center gap-1">
                        <span className={byteCount > 1500 ? 'text-red-600 font-bold' : ''}>{byteCount} 바이트</span>
                        <span className="text-slate-300">/</span>
                        <span>{student.opinion ? student.opinion.length : 0} 자</span>
                    </div>

                    {/* Action Buttons - Right Aligned */}
                    {!student.opinion ? (
                        /* Initial Generate Button */
                        <button
                            onClick={() => onGenerate(student.id)}
                            disabled={isAnyLoading || !isValid}
                            className={`
                            px-4 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all duration-200 flex items-center justify-center gap-2
                            ${isAnyLoading 
                                ? 'bg-indigo-200 text-white cursor-not-allowed' 
                                : 'bg-indigo-300 hover:bg-indigo-400 text-white shadow-indigo-200'}
                            ${!isValid ? 'opacity-60 cursor-not-allowed' : ''}
                            `}
                        >
                            {student.isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <>생성하기</>}
                        </button>
                    ) : (
                        /* Edit/Regenerate Buttons */
                        <>
                            {/* Spell Check */}
                            <button
                                onClick={() => onCheckSpelling(student.id)}
                                disabled={isAnyLoading}
                                className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-md shadow-sm text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors disabled:opacity-50 whitespace-nowrap"
                            >
                                {student.isCheckingSpelling ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <Zap className="w-3.5 h-3.5" />
                                )}
                                맞춤법 검사하기
                            </button>

                            {/* AI Refine Trigger */}
                            <button
                                onClick={() => setIsRefineMode(true)}
                                disabled={isAnyLoading}
                                className={`
                                    flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-md shadow-sm text-xs font-medium text-slate-700 
                                    hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors disabled:opacity-50 whitespace-nowrap
                                    ${isRefineMode ? 'ring-2 ring-indigo-500/50 border-indigo-500' : ''}
                                `}
                            >
                                {student.isRefining ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <Bot className="w-3.5 h-3.5" />
                                )}
                                AI로 수정하기
                            </button>

                            {/* Regenerate */}
                            <button
                                onClick={() => onGenerate(student.id)}
                                disabled={isAnyLoading}
                                className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 border border-transparent rounded-md shadow-sm text-xs font-medium text-white hover:bg-indigo-700 hover:shadow-indigo-500/30 transition-all disabled:opacity-50 whitespace-nowrap"
                            >
                                {student.isGenerating ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <>다시 생성하기</>
                                )}
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default React.memo(StudentRow);