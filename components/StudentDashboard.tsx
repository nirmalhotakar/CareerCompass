
import React, { useState, useEffect } from 'react';
import { StudentProfile, Assessment, Notification } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { GraduationCap, Trophy, AlertCircle, CheckCircle, BrainCircuit, FileText, Briefcase, Award, Upload, Linkedin, Loader2, ExternalLink, ClipboardList, Send, Link as LinkIcon, PlayCircle, HelpCircle, X, Bell, CalendarClock, ChevronRight, PlusCircle, Pencil, Save } from 'lucide-react';
import { saveStudentProfile, addNotification, getAssessments, submitAssessmentResponse, submitQuizResult, getNotifications } from '../services/storageService';
import { fetchLinkedInCertifications } from '../services/geminiService';

interface Props {
  profile: StudentProfile;
  setProfile: React.Dispatch<React.SetStateAction<StudentProfile>>;
  onGetAdvice: () => void;
  adviceLoading: boolean;
}

const StudentDashboard: React.FC<Props> = ({ profile, setProfile, onGetAdvice, adviceLoading }) => {
  const [activeTab, setActiveTab] = useState<'skills' | 'certs' | 'internships' | 'resume'>('skills');
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // Inputs
  const [skillInput, setSkillInput] = useState({ name: '', level: 5 });
  const [certInput, setCertInput] = useState({ name: '', issuer: '', date: '', link: '' });
  const [internInput, setInternInput] = useState({ title: '', company: '', duration: '', description: '', certificateLink: '' });
  const [resumeUrl, setResumeUrl] = useState(profile.resumeLink || '');
  const [linkedinInput, setLinkedinInput] = useState(profile.linkedinLink || '');
  
  // Submission State
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [submissionLink, setSubmissionLink] = useState('');
  
  // Quiz State
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  
  // LinkedIn Sync State
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinLink || '');
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    // Load assessments & notifications
    setAssessments(getAssessments());
    
    // Filter notifications for this student or broadcast (ALL)
    const allNotifs = getNotifications();
    const myNotifs = allNotifs.filter(n => n.studentId === 'ALL' || n.studentId === profile.id);
    setNotifications(myNotifs);
    
    // Update local inputs if profile changes externally
    setResumeUrl(profile.resumeLink || '');
    setLinkedinInput(profile.linkedinLink || '');
    setLinkedinUrl(profile.linkedinLink || ''); // Keep sync input updated
  }, [profile, submittingId, activeQuizId]); 

  // Handlers
  const handleAddSkill = () => {
    if (skillInput.name) {
      const newProfile = {
        ...profile,
        skills: [...profile.skills, { ...skillInput, verified: false }]
      };
      setProfile(newProfile);
      saveStudentProfile(newProfile);
      addNotification({ studentId: profile.id, studentName: profile.name, message: `added a new skill: ${skillInput.name}`, type: 'SKILL_UPDATE' });
      setSkillInput({ name: '', level: 5 });
    }
  };

  const handleAddCert = () => {
    if (certInput.name && certInput.issuer) {
      const newProfile = {
        ...profile,
        certifications: [...profile.certifications, { ...certInput }]
      };
      setProfile(newProfile);
      saveStudentProfile(newProfile);
      addNotification({ studentId: profile.id, studentName: profile.name, message: `added a new certification: ${certInput.name}`, type: 'PROFILE_UPDATE' });
      setCertInput({ name: '', issuer: '', date: '', link: '' });
    }
  };
  
  const handleLinkedInSync = async () => {
    if (!linkedinUrl.includes('linkedin.com/')) {
      alert("Please enter a valid LinkedIn URL (e.g., https://www.linkedin.com/in/username)");
      return;
    }
    
    setIsSyncing(true);
    try {
      const newCerts = await fetchLinkedInCertifications(profile, linkedinUrl);
      if (newCerts.length > 0) {
        const newProfile = {
          ...profile,
          linkedinLink: linkedinUrl, // Also save the URL
          certifications: [...profile.certifications, ...newCerts]
        };
        setProfile(newProfile);
        saveStudentProfile(newProfile);
        setLinkedinInput(linkedinUrl); // Update the other input too
        addNotification({ 
          studentId: profile.id, 
          studentName: profile.name, 
          message: `synced ${newCerts.length} certifications from LinkedIn`, 
          type: 'PROFILE_UPDATE' 
        });
        alert(`Successfully imported ${newCerts.length} certifications from your profile!`);
        // Don't clear URL, user might want to see it
      } else {
        alert("No new certifications found to import.");
      }
    } catch (error) {
      alert("Failed to sync with LinkedIn. Please try again.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddInternship = () => {
    if (internInput.title && internInput.company) {
      const newProfile = {
        ...profile,
        internships: [...profile.internships, { ...internInput }]
      };
      setProfile(newProfile);
      saveStudentProfile(newProfile);
      addNotification({ studentId: profile.id, studentName: profile.name, message: `added a new internship at ${internInput.company}`, type: 'PROFILE_UPDATE' });
      setInternInput({ title: '', company: '', duration: '', description: '', certificateLink: '' });
    }
  };

  const handleUpdateResume = () => {
    const newProfile = { 
      ...profile, 
      resumeLink: resumeUrl 
    };
    setProfile(newProfile);
    saveStudentProfile(newProfile);
    addNotification({ studentId: profile.id, studentName: profile.name, message: `updated resume link`, type: 'PROFILE_UPDATE' });
    alert("Resume Link Updated Successfully!");
  };

  const handleUpdateLinkedin = () => {
    if (linkedinInput && !linkedinInput.toLowerCase().includes('linkedin.com/')) {
      alert("Please enter a valid LinkedIn URL.");
      return;
    }
    const newProfile = { 
      ...profile, 
      linkedinLink: linkedinInput 
    };
    setProfile(newProfile);
    saveStudentProfile(newProfile);
    setLinkedinUrl(linkedinInput);
    addNotification({ studentId: profile.id, studentName: profile.name, message: `updated LinkedIn profile link`, type: 'PROFILE_UPDATE' });
    alert("LinkedIn URL Updated Successfully!");
  };

  const handleSubmitAssessment = (id: string) => {
    if (!submissionLink) {
      alert("Please enter a link to your work.");
      return;
    }
    submitAssessmentResponse(id, profile.id, profile.name, submissionLink);
    setSubmissionLink('');
    setSubmittingId(null);
    setAssessments(getAssessments()); // Refresh
    alert("Assignment Submitted Successfully!");
  };
  
  const handleSubmitQuiz = () => {
    if (!activeQuizId) return;
    const quiz = assessments.find(a => a.id === activeQuizId);
    if (!quiz || !quiz.questions) return;
    
    // Calculate Score
    let score = 0;
    quiz.questions.forEach((q, idx) => {
       if (quizAnswers[q.id] === q.correctAnswer) {
         score++;
       }
    });
    
    submitQuizResult(activeQuizId, profile.id, profile.name, score, quiz.questions.length);
    setActiveQuizId(null);
    setQuizAnswers({});
    setAssessments(getAssessments()); // Refresh
    alert(`Quiz Submitted! You scored ${score}/${quiz.questions.length}`);
  };

  // Charts & Data
  const readinessData = [
    { name: 'Ready', value: profile.placementReadiness },
    { name: 'Remaining', value: 100 - profile.placementReadiness }
  ];
  const COLORS = ['#4f46e5', '#e2e8f0'];
  const skillData = profile.skills.map(s => ({ name: s.name, level: s.level }));

  const activeQuiz = assessments.find(a => a.id === activeQuizId);

  // Compute Reminders: Open assessments not submitted
  const reminders = assessments.filter(a => {
    const myResult = a.studentResults?.find(r => r.studentId === profile.id);
    return a.status === 'OPEN' && (!myResult || (myResult.status !== 'SUBMITTED' && myResult.status !== 'GRADED'));
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
      {/* Welcome Section */}
      <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl shadow-sm p-6 border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-colors">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Welcome back, {profile.name} 👋</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Batch of {profile.batch} • {profile.department}</p>
        </div>
        <div className="flex items-center gap-6">
           <div className="text-right hidden sm:block">
             <span className="block text-sm text-slate-500 dark:text-slate-400">Current CGPA</span>
             <span className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{profile.cgpa}</span>
           </div>
           
           {/* LinkedIn Quick Action */}
           {profile.linkedinLink ? (
             <div className="flex items-center gap-2">
               <a 
                 href={profile.linkedinLink} 
                 target="_blank" 
                 rel="noreferrer"
                 className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors flex items-center gap-2"
                 title="View your LinkedIn Profile"
               >
                 <Linkedin className="w-5 h-5" />
                 <span className="font-medium text-sm hidden sm:inline">
                   {profile.linkedinLink.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, '').replace(/\/$/, '')}
                 </span>
               </a>
               <button 
                 onClick={() => setActiveTab('resume')}
                 className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                 title="Edit LinkedIn URL"
               >
                 <Pencil className="w-4 h-4" />
               </button>
             </div>
           ) : (
             <button 
               onClick={() => setActiveTab('resume')}
               className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors flex flex-col items-center justify-center gap-1 min-w-[80px]"
               title="Add LinkedIn Profile"
             >
               <PlusCircle className="w-5 h-5" />
               <span className="text-[10px] font-medium">Add LinkedIn</span>
             </button>
           )}
        </div>
      </div>

      {/* LEFT COLUMN */}
      <div className="space-y-6">
        {/* Reminders & Alerts (Left Corner) */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center gap-2">
            <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-semibold text-slate-800 dark:text-white text-sm">Reminders & Alerts</h3>
          </div>
          <div className="p-2 max-h-64 overflow-y-auto">
             {reminders.length === 0 && notifications.length === 0 ? (
               <p className="text-xs text-slate-400 text-center py-4">No new notifications.</p>
             ) : (
               <div className="space-y-1">
                 {/* Urgent Reminders */}
                 {reminders.map(r => (
                   <div key={r.id} className="p-2 bg-amber-50 dark:bg-amber-900/20 border-l-2 border-amber-500 rounded-r flex items-start gap-2">
                     <CalendarClock className="w-3 h-3 text-amber-600 mt-0.5" />
                     <div>
                       <p className="text-xs font-medium text-amber-900 dark:text-amber-200">Due Soon: {r.title}</p>
                       <p className="text-[10px] text-amber-700 dark:text-amber-400">{r.date}</p>
                     </div>
                   </div>
                 ))}
                 
                 {/* Recent Notifications */}
                 {notifications.slice(0, 3).map((n, i) => (
                   <div key={i} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded flex items-start gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                     <div>
                       <p className="text-xs text-slate-700 dark:text-slate-300">{n.message}</p>
                       <p className="text-[10px] text-slate-400">{new Date(n.timestamp).toLocaleDateString()}</p>
                     </div>
                   </div>
                 ))}
               </div>
             )}
          </div>
        </div>

        {/* Readiness Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm p-6 border border-slate-100 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-indigo-500" />
            Placement Readiness
          </h2>
          <div className="h-48 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={readinessData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" startAngle={90} endAngle={-270} stroke="none">
                  {readinessData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? COLORS[0] : (document.documentElement.classList.contains('dark') ? '#334155' : COLORS[1])} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
              <span className="text-3xl font-bold text-slate-800 dark:text-white">{profile.placementReadiness}%</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide">Ready</span>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN */}
      <div className="lg:col-span-2 space-y-6">
        {/* Active Assessments */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm p-6 border border-slate-100 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-indigo-500" />
            Assessments & Tasks
          </h2>
          <div className="space-y-3">
            {assessments.length === 0 ? (
              <p className="text-sm text-slate-400 italic text-center py-8">No active assessments.</p>
            ) : (
              assessments.map(test => {
                const myResult = test.studentResults?.find(r => r.studentId === profile.id);
                const isGraded = (test.status === 'GRADED' && myResult && myResult.status !== 'SUBMITTED') || (test.type === 'QUIZ' && myResult?.status === 'GRADED');
                const isSubmitted = myResult?.status === 'SUBMITTED' || myResult?.submissionLink;
                const percentage = isGraded ? Math.round((myResult.score / myResult.totalMarks) * 100) : 0;
                
                if (submittingId === test.id) {
                  return (
                    <div key={test.id} className="p-3 border border-indigo-100 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                      <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 mb-2">Submit Assignment</p>
                      <input 
                        type="url" 
                        placeholder="Paste link (Github/Drive)..."
                        className="w-full text-xs p-2 rounded border border-indigo-200 dark:border-indigo-700 dark:bg-slate-800 dark:text-white mb-2"
                        value={submissionLink}
                        onChange={(e) => setSubmissionLink(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <button onClick={() => setSubmittingId(null)} className="flex-1 text-xs py-1.5 text-slate-500 hover:bg-white rounded">Cancel</button>
                        <button onClick={() => handleSubmitAssessment(test.id)} className="flex-1 text-xs py-1.5 bg-indigo-600 text-white rounded hover:bg-indigo-700">Submit</button>
                      </div>
                    </div>
                  )
                }

                return (
                  <div key={test.id} className="p-3 border border-slate-100 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-800/30 flex items-center justify-between group">
                    <div>
                      <div className="flex items-center gap-2">
                         <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">{test.title}</h4>
                         {isGraded ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : isSubmitted ? <CheckCircle className="w-4 h-4 text-blue-500" /> : null}
                      </div>
                      <p className="text-xs text-slate-500">Due: {test.date} • <span className="uppercase text-[10px]">{test.type}</span></p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {isGraded ? (
                        <div className="text-right">
                           <div className="text-sm font-bold text-slate-800 dark:text-white">
                             {myResult.score}/{myResult.totalMarks}
                           </div>
                           <div className={`text-[10px] font-bold px-1.5 rounded ${percentage >= 40 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                             {percentage}%
                           </div>
                        </div>
                      ) : isSubmitted ? (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">Submitted</span>
                      ) : (
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          {test.type === 'QUIZ' ? (
                             <button onClick={() => setActiveQuizId(test.id)} className="bg-violet-600 hover:bg-violet-700 text-white text-xs px-3 py-1.5 rounded flex items-center gap-1">
                                <PlayCircle className="w-3 h-3" /> Start
                             </button>
                          ) : (
                            <>
                              <a href={test.link} target="_blank" rel="noreferrer" className="text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded text-xs border border-indigo-200">
                                View
                              </a>
                              {test.type === 'ASSIGNMENT' && (
                                <button onClick={() => setSubmittingId(test.id)} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3 py-1.5 rounded">
                                   Submit
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Skills Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm p-6 border border-slate-100 dark:border-slate-800">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-indigo-500" />
              Skill Proficiency
            </h2>
            <button 
               onClick={onGetAdvice}
               disabled={adviceLoading}
               className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shadow-sm disabled:opacity-70"
            >
              {adviceLoading ? 'Analyzing...' : 'Ask AI Coach'}
            </button>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#334155" opacity={0.1} />
                <XAxis type="number" domain={[0, 10]} hide />
                <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12, fill: '#94a3b8'}} />
                <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: '#1e293b', color: '#fff' }} />
                <Bar dataKey="level" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* PORTFOLIO MANAGER - TABS */}
      <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="border-b border-slate-100 dark:border-slate-800 flex overflow-x-auto">
          <button onClick={() => setActiveTab('skills')} className={`px-6 py-4 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${activeTab === 'skills' ? 'border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600'}`}>
            <BrainCircuit className="w-4 h-4" /> Skills
          </button>
          <button onClick={() => setActiveTab('certs')} className={`px-6 py-4 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${activeTab === 'certs' ? 'border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600'}`}>
            <Award className="w-4 h-4" /> Certifications
          </button>
          <button onClick={() => setActiveTab('internships')} className={`px-6 py-4 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${activeTab === 'internships' ? 'border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600'}`}>
            <Briefcase className="w-4 h-4" /> Internships
          </button>
          <button onClick={() => setActiveTab('resume')} className={`px-6 py-4 text-sm font-medium flex items-center gap-2 whitespace-nowrap transition-colors ${activeTab === 'resume' ? 'border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600'}`}>
            <FileText className="w-4 h-4" /> Resume & Docs
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'skills' && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase">Add New Skill</h3>
              <div className="flex gap-2 max-w-xl">
                <input 
                  type="text" placeholder="Skill name (e.g. Docker)" 
                  className="flex-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={skillInput.name} onChange={(e) => setSkillInput(prev => ({ ...prev, name: e.target.value }))}
                />
                <select 
                  className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={skillInput.level} onChange={(e) => setSkillInput(prev => ({ ...prev, level: Number(e.target.value) }))}
                >
                  {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>Lvl {n}</option>)}
                </select>
                <button onClick={handleAddSkill} className="bg-indigo-600 text-white px-4 rounded-lg text-sm font-medium hover:bg-indigo-700">Add</button>
              </div>
            </div>
          )}

          {activeTab === 'certs' && (
            <div className="space-y-6">
              {/* LinkedIn Sync Section */}
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800">
                <div className="flex items-start gap-3">
                  <div className="bg-blue-600 p-2 rounded-lg text-white mt-1">
                    <Linkedin className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-blue-900 dark:text-blue-100">Sync with LinkedIn</h3>
                    <p className="text-xs text-blue-700 dark:text-blue-300 mt-1 mb-3">
                      Automatically import your certifications. {profile.linkedinLink ? "Uses your linked profile." : "Enter your profile URL below."}
                    </p>
                    <div className="flex gap-2 max-w-lg">
                      <input 
                        type="url" 
                        placeholder="https://www.linkedin.com/in/username" 
                        className="flex-1 border border-blue-200 dark:border-blue-800 dark:bg-slate-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                      />
                      <button 
                        onClick={handleLinkedInSync}
                        disabled={isSyncing}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm disabled:opacity-70 flex items-center gap-2"
                      >
                        {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sync'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 my-4"></div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {profile.certifications.length > 0 ? profile.certifications.map((c, i) => (
                    <div key={i} className="p-4 border border-slate-100 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex flex-col justify-between">
                       <div>
                          <h4 className="font-medium text-slate-900 dark:text-white line-clamp-2">{c.name}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{c.issuer} • {c.date}</p>
                       </div>
                       {c.link && (
                          <a href={c.link} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline mt-3 flex items-center gap-1.5 font-medium">
                            View Certificate <ExternalLink className="w-3 h-3" />
                          </a>
                       )}
                    </div>
                 )) : <p className="text-sm text-slate-500 italic">No certifications added yet.</p>}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                 <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase mb-3">Add Certification Manually</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl">
                    <input type="text" placeholder="Certification Name" className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm" value={certInput.name} onChange={e => setCertInput({...certInput, name: e.target.value})} />
                    <input type="text" placeholder="Issuer (e.g. AWS)" className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm" value={certInput.issuer} onChange={e => setCertInput({...certInput, issuer: e.target.value})} />
                    <input type="date" className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm" value={certInput.date} onChange={e => setCertInput({...certInput, date: e.target.value})} />
                    <input type="text" placeholder="Credential URL (Optional)" className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm" value={certInput.link} onChange={e => setCertInput({...certInput, link: e.target.value})} />
                    <button onClick={handleAddCert} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 md:col-span-2">Save Certification</button>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'internships' && (
            <div className="space-y-6">
               <div className="space-y-3">
                 {profile.internships.length > 0 ? profile.internships.map((int, i) => (
                    <div key={i} className="p-3 border border-slate-100 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                       <div className="flex justify-between">
                         <h4 className="font-medium text-slate-900 dark:text-white">{int.title} <span className="text-slate-400 font-normal">at</span> {int.company}</h4>
                         <span className="text-xs bg-white dark:bg-slate-700 px-2 py-1 rounded border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300">{int.duration}</span>
                       </div>
                       <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{int.description}</p>
                       {int.certificateLink && <a href={int.certificateLink} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline mt-2 block">View Internship Letter</a>}
                    </div>
                 )) : <p className="text-sm text-slate-500 italic">No internships added yet.</p>}
               </div>

               <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                 <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase mb-3">Add Internship Experience</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl">
                    <input type="text" placeholder="Job Title" className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm" value={internInput.title} onChange={e => setInternInput({...internInput, title: e.target.value})} />
                    <input type="text" placeholder="Company Name" className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm" value={internInput.company} onChange={e => setInternInput({...internInput, company: e.target.value})} />
                    <input type="text" placeholder="Duration (e.g. 3 Months)" className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm" value={internInput.duration} onChange={e => setInternInput({...internInput, duration: e.target.value})} />
                    <input type="text" placeholder="Certificate URL (Optional)" className="border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm" value={internInput.certificateLink} onChange={e => setInternInput({...internInput, certificateLink: e.target.value})} />
                    <textarea placeholder="Description of work..." className="md:col-span-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm h-20" value={internInput.description} onChange={e => setInternInput({...internInput, description: e.target.value})}></textarea>
                    <button onClick={handleAddInternship} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 md:col-span-2">Save Experience</button>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'resume' && (
            <div className="max-w-xl">
               <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase mb-4">Resume & Documents</h3>
               
               <div className="p-4 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/30 text-center mb-4">
                  <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600 dark:text-slate-300">Link your Resume</p>
                  <p className="text-xs text-slate-400 mb-4">Provide a Google Drive, Dropbox, or PDF link.</p>
                  
                  <div className="flex gap-2 mb-2">
                    <input 
                      type="url" 
                      placeholder="https://drive.google.com/..." 
                      className="flex-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm"
                      value={resumeUrl}
                      onChange={(e) => setResumeUrl(e.target.value)}
                    />
                    <button onClick={handleUpdateResume} className="px-4 py-2 bg-slate-900 dark:bg-indigo-600 text-white rounded-lg text-sm font-medium hover:opacity-90 transition-colors">
                       Update
                    </button>
                  </div>
                  {profile.resumeLink && (
                    <a href={profile.resumeLink} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 dark:text-indigo-400 mt-2 inline-block hover:underline">
                      Test Current Resume Link
                    </a>
                  )}
               </div>

               <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 mb-6">
                  <div className="flex items-center gap-3 mb-3">
                    <Linkedin className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">LinkedIn Profile</p>
                      <p className="text-xs text-slate-500">Visible to Coordinators.</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input 
                      type="url" 
                      placeholder="https://www.linkedin.com/in/..." 
                      className="flex-1 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg px-3 py-2 text-sm"
                      value={linkedinInput}
                      onChange={(e) => setLinkedinInput(e.target.value)}
                    />
                    <button onClick={handleUpdateLinkedin} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                       Update
                    </button>
                  </div>
                  {profile.linkedinLink && (
                    <a href={profile.linkedinLink} target="_blank" rel="noreferrer" className="text-xs text-blue-600 dark:text-blue-400 mt-2 inline-block hover:underline">
                      View LinkedIn Profile
                    </a>
                  )}
               </div>

               <div className="space-y-2 mt-6">
                  <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-900/30">
                    <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-amber-900 dark:text-amber-200">Resume Review Pending</p>
                      <p className="text-xs text-amber-700 dark:text-amber-400">Coordinator has not verified your latest resume.</p>
                    </div>
                  </div>
               </div>
            </div>
          )}
        </div>
      </div>

       {/* Project List */}
       <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm p-6 border border-slate-100 dark:border-slate-800 lg:col-span-3">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Academic Projects</h2>
            <button className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline">+ Add Project</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profile.projects.length === 0 ? (
               <p className="text-sm text-slate-500 dark:text-slate-400 italic">No projects added yet.</p>
            ) : (
              profile.projects.map((p, idx) => (
                <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                  <h4 className="font-medium text-slate-900 dark:text-white">{p.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">{p.description}</p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {p.technologies.map(t => (
                      <span key={t} className="text-[10px] bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">{t}</span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
       </div>

      {/* QUIZ MODAL */}
      {activeQuiz && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-2xl border border-slate-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto flex flex-col">
             <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center sticky top-0 bg-white dark:bg-slate-900 z-10">
               <div>
                 <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                   <HelpCircle className="w-6 h-6 text-violet-500" />
                   {activeQuiz.title}
                 </h2>
                 <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Answer all questions to complete the quiz.</p>
               </div>
               <button onClick={() => setActiveQuizId(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                 <X className="w-6 h-6" />
               </button>
             </div>
             
             <div className="p-6 space-y-8 flex-1">
               {activeQuiz.questions?.map((q, idx) => (
                 <div key={q.id} className="space-y-3">
                   <h3 className="font-medium text-slate-900 dark:text-white text-lg">{idx + 1}. {q.text}</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                     {q.options.map((opt, optIdx) => (
                       <label 
                         key={optIdx} 
                         className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                           quizAnswers[q.id] === optIdx 
                             ? 'bg-violet-50 border-violet-500 ring-1 ring-violet-500 dark:bg-violet-900/30 dark:border-violet-500' 
                             : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                         }`}
                       >
                         <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                           quizAnswers[q.id] === optIdx ? 'border-violet-600 bg-violet-600' : 'border-slate-300 dark:border-slate-600'
                         }`}>
                           {quizAnswers[q.id] === optIdx && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                         </div>
                         <span className="text-slate-700 dark:text-slate-300">{opt}</span>
                         <input 
                           type="radio" 
                           name={`q-${q.id}`} 
                           className="hidden" 
                           checked={quizAnswers[q.id] === optIdx} 
                           onChange={() => setQuizAnswers({...quizAnswers, [q.id]: optIdx})} 
                         />
                       </label>
                     ))}
                   </div>
                 </div>
               ))}
             </div>

             <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 sticky bottom-0 z-10 rounded-b-xl flex justify-between items-center">
               <span className="text-sm text-slate-500 dark:text-slate-400">
                 {Object.keys(quizAnswers).length} of {activeQuiz.questions?.length} answered
               </span>
               <button 
                 onClick={handleSubmitQuiz}
                 disabled={Object.keys(quizAnswers).length !== activeQuiz.questions?.length}
                 className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-lg font-bold shadow-lg shadow-violet-200 dark:shadow-none transition-all"
               >
                 Submit Quiz
               </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
