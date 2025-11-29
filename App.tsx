import React, { useState, useEffect } from 'react';
import { UserRole, StudentProfile, AiAdviceResponse, AuthUser } from './types';
import { getStudentProfile, getBatchData, getSession, saveSession, clearSession } from './services/storageService';
import { generateCareerAdvice } from './services/geminiService';
import StudentDashboard from './components/StudentDashboard';
import StudentReport from './components/StudentReport';
import CoordinatorDashboard from './components/CoordinatorDashboard';
import AssessmentManager from './components/AssessmentManager';
import AiCoach from './components/AiCoach';
import AiAssistant from './components/AiAssistant';
import LoginPage from './components/LoginPage';
import SettingsPage from './components/SettingsPage';
import ReportsPage from './components/ReportsPage';
import { LayoutDashboard, Users, GraduationCap, Settings, LogOut, Compass, FileText, Moon, Sun, ClipboardList } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [batchData, setBatchData] = useState<StudentProfile[]>([]);
  
  // AI Modal (Coach) State
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<AiAdviceResponse | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  
  // AI Chat (Assistant) State
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Check for active session
    const session = getSession();
    if (session) {
      handleLoginSuccess(session);
    }
    
    // Check system preference for dark mode
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleLoginSuccess = (authUser: AuthUser) => {
    setUser(authUser);
    saveSession(authUser);
    
    // Load appropriate data based on role
    if (authUser.role === UserRole.STUDENT) {
      const student = getStudentProfile();
      setProfile(student);
    } else {
      const batch = getBatchData();
      setBatchData(batch);
    }
  };

  const handleUserUpdate = (updatedUser: AuthUser) => {
    setUser(updatedUser);
    saveSession(updatedUser);
  };

  const handleLogout = () => {
    clearSession();
    setUser(null);
    setProfile(null);
    setAiAdvice(null);
    setIsAiChatOpen(false);
    setActiveTab('dashboard');
  };

  const handleGetAdvice = async () => {
    if (!profile) return;
    setAdviceLoading(true);
    try {
      const advice = await generateCareerAdvice(profile);
      setAiAdvice(advice);
      setShowAiModal(true);
    } catch (e) {
      console.error(e);
      alert("Failed to connect to AI service. Please check your API key.");
    } finally {
      setAdviceLoading(false);
    }
  };

  const NavItem = ({ icon: Icon, id, label }: any) => (
    <button 
      onClick={() => setActiveTab(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
        activeTab === id 
        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' 
        : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
      }`}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );

  // 1. Authenticated check
  if (!user) {
    return <LoginPage onLogin={handleLoginSuccess} />;
  }

  // 2. Main Layout
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden transition-colors duration-200">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col hidden md:flex transition-colors duration-200">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800">
           <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
             <Compass className="w-8 h-8" />
             <div className="flex flex-col">
               <span className="text-xl font-bold tracking-tight leading-tight text-slate-900 dark:text-white">CareerCompass</span>
               <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{user.role} VIEW</span>
             </div>
           </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          {user.role === UserRole.STUDENT ? (
            <>
              <NavItem icon={LayoutDashboard} id="dashboard" label="My Dashboard" />
              <NavItem icon={GraduationCap} id="repository" label="Report" />
              <NavItem icon={Settings} id="settings" label="Settings" />
            </>
          ) : (
            <>
              <NavItem icon={Users} id="dashboard" label="Batch Dashboard" />
              <NavItem icon={ClipboardList} id="assessments" label="Assessments" />
              <NavItem icon={FileText} id="reports" label="Reports" />
              <NavItem icon={Settings} id="settings" label="System Settings" />
            </>
          )}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
           <div className="flex items-center gap-3 mb-4 px-2">
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-700 dark:text-indigo-400 font-bold text-xs">
                {user.name.charAt(0)}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>
           </div>
           <button 
             onClick={handleLogout}
             className="w-full flex items-center gap-2 text-slate-500 dark:text-slate-400 text-sm hover:text-rose-600 dark:hover:text-rose-400 px-2 py-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
           >
             <LogOut className="w-4 h-4" /> Sign Out
           </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Mobile Header */}
        <header className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 flex justify-between items-center transition-colors duration-200">
           <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
             <Compass className="w-6 h-6" />
             <span className="font-bold text-slate-900 dark:text-white">CareerCompass</span>
           </div>
           <button 
             onClick={handleLogout}
             className="text-xs font-medium text-slate-500 dark:text-slate-400"
           >
             Sign Out
           </button>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto">
          {user.role === UserRole.STUDENT && profile ? (
             <>
               {activeTab === 'dashboard' && (
                 <StudentDashboard 
                   profile={profile} 
                   setProfile={setProfile} 
                   onGetAdvice={handleGetAdvice}
                   adviceLoading={adviceLoading}
                   onOpenAiChat={() => setIsAiChatOpen(true)}
                 />
               )}
               {activeTab === 'repository' && (
                  <StudentReport profile={profile} />
               )}
               {activeTab === 'settings' && (
                 <SettingsPage 
                   user={user} 
                   profile={profile}
                   setProfile={setProfile}
                   darkMode={darkMode}
                   toggleTheme={() => setDarkMode(!darkMode)}
                   onLogout={handleLogout}
                   onUpdateUser={handleUserUpdate}
                 />
               )}
               {/* Floating AI Assistant for Students */}
               <AiAssistant 
                 profile={profile} 
                 isOpen={isAiChatOpen} 
                 onToggle={() => setIsAiChatOpen(!isAiChatOpen)} 
               />
             </>
          ) : user.role === UserRole.COORDINATOR ? (
             <>
                {activeTab === 'dashboard' && (
                  <CoordinatorDashboard students={batchData} setStudents={setBatchData} />
                )}
                {activeTab === 'assessments' && (
                  <AssessmentManager />
                )}
                {activeTab === 'reports' && (
                  <ReportsPage students={batchData} />
                )}
                {activeTab === 'settings' && (
                  <SettingsPage 
                    user={user} 
                    profile={null}
                    setProfile={() => {}}
                    darkMode={darkMode}
                    toggleTheme={() => setDarkMode(!darkMode)}
                    onLogout={handleLogout}
                    onUpdateUser={handleUserUpdate}
                  />
                )}
             </>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">Loading...</div>
          )}
        </div>
      </main>

      {/* Modals */}
      {showAiModal && (
        <AiCoach advice={aiAdvice} onClose={() => setShowAiModal(false)} />
      )}
    </div>
  );
};

export default App;