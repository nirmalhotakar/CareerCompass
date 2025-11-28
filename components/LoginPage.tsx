
import React, { useState } from 'react';
import { Compass, ArrowRight, Loader2, Lock, Mail, X, KeyRound } from 'lucide-react';
import { login } from '../services/authService';
import { AuthUser } from '../types';

interface Props {
  onLogin: (user: AuthUser) => void;
}

const LoginPage: React.FC<Props> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Coordinator Auth Modal State
  const [showCoordinatorAuth, setShowCoordinatorAuth] = useState(false);
  const [coordinatorPass, setCoordinatorPass] = useState('');

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Trim inputs to avoid accidental whitespace errors
      const user = await login(email.trim(), password.trim());
      onLogin(user);
    } catch (err: any) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleCoordinatorDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Attempt login with the hardcoded admin email and the user-provided password
      const user = await login('admin@careercompass.edu', coordinatorPass);
      onLogin(user);
    } catch (err) {
      setError('Invalid Access Code');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden relative z-10">
        <div className="p-8 bg-gradient-to-br from-indigo-600 to-violet-600 text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-white/20 rounded-full backdrop-blur-sm">
              <Compass className="w-10 h-10 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">CareerCompass</h1>
          <p className="text-indigo-100 text-sm">Campus Placement & Tracking System</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 text-rose-600 text-sm rounded-lg flex items-center gap-2">
                <span className="font-bold">!</span> {error}
              </div>
            )}
            
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Student Name / Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="Enter Name provided by Coordinator"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white py-2.5 rounded-lg font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-6"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setShowCoordinatorAuth(true);
                  }}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-slate-50 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-100 transition-colors border border-slate-200"
                >
                  Coordinator View
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Coordinator Authentication Modal */}
      {showCoordinatorAuth && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 transform transition-all scale-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-indigo-600" />
                Coordinator Access
              </h3>
              <button 
                onClick={() => {
                  setShowCoordinatorAuth(false);
                  setCoordinatorPass('');
                  setError('');
                }}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <p className="text-sm text-slate-500 mb-4">
              Please enter the secure access code to view the Coordinator Dashboard.
            </p>

            <form onSubmit={handleCoordinatorDemoSubmit}>
              <div className="space-y-3">
                 <input 
                   type="password"
                   autoFocus
                   placeholder="Enter Access Code"
                   className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                   value={coordinatorPass}
                   onChange={(e) => setCoordinatorPass(e.target.value)}
                 />
                 {error === 'Invalid Access Code' && (
                    <p className="text-xs text-rose-600 font-medium">Incorrect password. Please try again.</p>
                 )}
                 <button 
                   type="submit"
                   disabled={loading}
                   className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-sm font-medium transition-colors flex justify-center items-center gap-2"
                 >
                   {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Access Dashboard'}
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
