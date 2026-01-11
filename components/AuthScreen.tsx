import React, { useState } from 'react';
import { TabType } from '../types';
import { Mail, Lock, User, School, ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '../services/supabaseClient'; // Supabase 연결

interface AuthScreenProps {
  type: 'LOGIN' | 'SIGNUP';
  onNavigate: (tab: TabType) => void;
  onLoginSuccess: () => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ type, onNavigate, onLoginSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    schoolName: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (type === 'SIGNUP') {
        // 회원가입 (Supabase)
        const { error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              full_name: formData.name,
              school_name: formData.schoolName,
            },
          },
        });
        if (error) throw error;
        alert('가입 확인 이메일을 보냈습니다. 이메일을 확인해주세요!');
        onNavigate('LOGIN');
      } else {
        // 로그인 (Supabase)
        const { error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });
        if (error) throw error;
        onLoginSuccess();
      }
    } catch (error: any) {
      alert(error.message || '오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const isLogin = type === 'LOGIN';

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-140px)] p-6 animate-in fade-in duration-500">
      <div className="w-full max-w-md relative">
        <div className="absolute top-[-50px] left-[-50px] w-32 h-32 bg-indigo-300 rounded-full mix-blend-multiply filter blur-xl opacity-60 animate-pulse"></div>
        <div className="absolute bottom-[-50px] right-[-50px] w-32 h-32 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-60"></div>

        <div className="bg-white/50 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/60 relative z-10">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-800 mb-2">
              {isLogin ? '환영합니다!' : '회원가입'}
            </h2>
            <p className="text-slate-500 text-sm">
              {isLogin 
                ? 'NEIS 생기부 생성 도우미에 로그인하세요.' 
                : '선생님의 업무를 도와드릴 계정을 생성하세요.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 ml-1">이름</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      name="name"
                      placeholder="홍길동"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 py-2.5 bg-white/60 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all placeholder-slate-400 text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 ml-1">학교명</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <School className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      name="schoolName"
                      placeholder="OO고등학교"
                      value={formData.schoolName}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 py-2.5 bg-white/60 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all placeholder-slate-400 text-sm"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 ml-1">이메일</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  name="email"
                  placeholder="teacher@school.kr"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 bg-white/60 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all placeholder-slate-400 text-sm"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 ml-1">비밀번호</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 bg-white/60 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all placeholder-slate-400 text-sm"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/30 transition-all duration-200 flex items-center justify-center gap-2 mt-6 disabled:opacity-70 disabled:cursor-wait"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  {isLogin ? '로그인' : '가입하기'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              {isLogin ? '계정이 없으신가요?' : '이미 계정이 있으신가요?'}
              <button
                onClick={() => onNavigate(isLogin ? 'SIGNUP' : 'LOGIN')}
                className="ml-2 font-semibold text-indigo-600 hover:text-indigo-700 hover:underline focus:outline-none"
              >
                {isLogin ? '회원가입' : '로그인'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthScreen;