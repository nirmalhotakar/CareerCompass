import React, { useState, useEffect } from 'react';
import { StudentProfile, Assessment, Notification } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Trophy, CheckCircle, Linkedin, ExternalLink, ClipboardList, PlayCircle, Bell, CalendarClock, PlusCircle, Pencil, Briefcase, BookOpen, FileText, Code, Save, X, Trash2, Award, Sparkles } from 'lucide-react';
import { saveStudentProfile, addNotification, getAssessments, submitAssessmentResponse, submitQuizResult, getNotifications } from '../services/storageService';
import { fetchLinkedInCertifications } from '../services/geminiService';

interface Props {
  profile: StudentProfile;
  setProfile: React.Dispatch<React.SetStateAction<StudentProfile>>;
  onGetAdvice: () => void;
  adviceLoading: boolean;
  onOpenAiChat: () => void;
}

const StudentDashboard: React.FC<Props> = ({ profile, setProfile, onGetAdvice, adviceLoading, onOpenAiChat }) => {
  const [activeTab, setActiveTab] = useState<'skills' | 'certs' | 'internships' | 'projects' | 'resume'>('skills');
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // Inputs
  const [skillInput, setSkillInput] = useState({ name: '', level: 5 });
  const [certInput, setCertInput] = useState({ name: '', issuer: '', date: '', link: '' });
  const [internInput, setInternInput] = useState({ title: '', company: '', duration: '', description: '', certificateLink: '' });
  const [resumeUrl, setResumeUrl] = useState(profile.resumeLink || '');
  const [linkedinInput, setLinkedinInput] = useState(profile.linkedinLink || '');
  
  // Project State
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(null);
  const [projectInput, setProjectInput] = useState({ title: '', description: '', technologies: '' });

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
    setLinkedinUrl(profile.linkedinLink || ''); 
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
          linkedinLink: linkedinUrl, 
          certifications: [...profile.certifications, ...newCerts]
        };
        setProfile(newProfile);
        saveStudentProfile(newProfile);
        setLinkedinInput(linkedinUrl); 
        addNotification({ 
          studentId: profile.id, 
          studentName: profile.name, 
          message: `synced ${newCerts.length} certifications from LinkedIn`, 
          type: 'PROFILE_UPDATE' 
        });
        alert(`Successfully imported ${newCerts.length} certifications from your profile!`);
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

  // --- Project CRUD ---
  
  const openAddProjectModal = () => {
    setEditingProjectIndex(null);
    setProjectInput({ title: '', description: '', technologies: '' });
    setShowProjectModal(true);
  };

  const openEditProjectModal = (index: number) => {
    const p = profile.projects[index];
    setEditingProjectIndex(index);
    setProjectInput({
      title: p.title,
      description: p.description,
      technologies: p.technologies.join(', ')
    });
    setShowProjectModal(true);
  };

  const handleDeleteProject = (index: number) => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      const updatedProjects = [...profile.projects];
      updatedProjects.splice(index, 1);
      const newProfile = { ...profile, projects: updatedProjects };
      setProfile(newProfile);
      saveStudentProfile(newProfile);
    }
  };

  const handleSaveProject = () => {
    if (!projectInput.title || !projectInput.description) {
      alert("Project title and description are required.");
      return;
    }

    const techs = projectInput.technologies.split(',').map(t => t.trim()).filter(t => t.length > 0);
    const newProject = {
      title: projectInput.title,
      description: projectInput.description,
      technologies: techs
    };
    
    let newProfile: StudentProfile;

    if (editingProjectIndex !== null) {
      // Update existing
      const updatedProjects = [...profile.projects];
      updatedProjects[editingProjectIndex] = newProject;
      newProfile = { ...profile, projects: updatedProjects };
      addNotification({ 
        studentId: profile.id, 
        studentName: profile.name, 
        message: `updated project: ${projectInput.title}`, 
        type: 'PROFILE_UPDATE' 
      });
    } else {
      // Add new
      newProfile = {
        ...profile,
        projects: [...profile.projects, newProject]
      };
      addNotification({ 
        studentId: profile.id, 
        studentName: profile.name, 
        message: `added a new project: ${projectInput.title}`, 
        type: 'PROFILE_UPDATE' 
      });
    }

    setProfile(newProfile);
    saveStudentProfile(newProfile);
    
    setProjectInput({ title: '', description: '', technologies: '' });
    setShowProjectModal(false);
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

  // Compute Reminders: Open assessments not submitted
  const reminders = assessments.filter(a => {
    const myResult = a.studentResults?.find(r => r.studentId === profile.id);
    return a.status === 'OPEN' && (!myResult || (myResult.status !== 'SUBMITTED' && myResult.status !== 'GRADED'));
  });

  const activeQuiz = assessments.find(a => a.id === activeQuizId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
      {/* Welcome Section */}
      <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl shadow-sm p-6 border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-colors">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Welcome back, {profile.name} 👋</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Batch of {profile.batch} • {profile.department}</p>
        </div>
        <div className="flex items-center gap-4">
           
           <button 
             onClick={onOpenAiChat}
             className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-lg shadow hover:shadow-lg transition-all flex items-center gap-2"
           >
             <Sparkles className="w-4 h-4" /> Ask AI
           </button>

           <div className="text-right hidden sm:block border-l border-slate-200 dark:border-slate-700 pl-6">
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
                )
              })
            )}
          </div>
        </div>

        {/* Portfolio Manager */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-slate-100 dark:border-slate-800 overflow-x-auto">
             <button onClick={() => setActiveTab('skills')} className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${activeTab === 'skills' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>Skills</button>
             <button onClick={() => setActiveTab('certs')} className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${activeTab === 'certs' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>Certifications</button>
             <button onClick={() => setActiveTab('internships')} className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${activeTab === 'internships' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>Internships</button>
             <button onClick={() => setActiveTab('projects')} className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${activeTab === 'projects' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>Projects</button>
             <button onClick={() => setActiveTab('resume')} className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${activeTab === 'resume' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>Resume & Docs</button>
          </div>

          <div className="p-6">
            {/* SKILLS TAB */}
            {activeTab === 'skills' && (
              <div className="space-y-4">
                 <div className="flex gap-2 mb-4">
                    <input 
                      type="text" 
                      placeholder="Add a skill (e.g. React)" 
                      className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                      value={skillInput.name}
                      onChange={(e) => setSkillInput({...skillInput, name: e.target.value})}
                    />
                    <select 
                      className="px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                      value={skillInput.level}
                      onChange={(e) => setSkillInput({...skillInput, level: Number(e.target.value)})}
                    >
                      {[1,2,3,4,5,6,7,8,9,10].map(l => <option key={l} value={l}>Lvl {l}</option>)}
                    </select>
                    <button onClick={handleAddSkill} className="bg-slate-900 dark:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm">Add</button>
                 </div>
                 <div className="flex flex-wrap gap-2">
                    {profile.skills.map((s, i) => (
                      <span key={i} className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        {s.name} <span className="text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 px-1.5 rounded">{s.level}/10</span>
                      </span>
                    ))}
                 </div>
              </div>
            )}

            {/* PROJECTS TAB */}
            {activeTab === 'projects' && (
              <div className="space-y-4">
                <button 
                  onClick={openAddProjectModal}
                  className="w-full py-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:border-indigo-500 hover:text-indigo-500 transition-colors flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-5 h-5" /> Add New Project
                </button>
                <div className="grid grid-cols-1 gap-4">
                  {profile.projects.map((p, i) => (
                    <div key={i} className="p-4 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/30 group relative">
                       <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => openEditProjectModal(i)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 bg-white dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700"
                            title="Edit Project"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button 
                            onClick={() => handleDeleteProject(i)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 bg-white dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700"
                            title="Delete Project"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                       </div>
                       <h4 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                         <Code className="w-4 h-4 text-indigo-500" />
                         {p.title}
                       </h4>
                       <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 mb-2 pr-12">{p.description}</p>
                       <div className="flex flex-wrap gap-1.5">
                         {p.technologies.map((t, idx) => (
                           <span key={idx} className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full border border-slate-200 dark:border-slate-600">
                             {t}
                           </span>
                         ))}
                       </div>
                    </div>
                  ))}
                  {profile.projects.length === 0 && (
                    <p className="text-sm text-center text-slate-400 italic">No projects added yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* CERTIFICATIONS TAB */}
            {activeTab === 'certs' && (
              <div className="space-y-4">
                 {/* LinkedIn Sync Section */}
                 <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-900/30 mb-4">
                    <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300 flex items-center gap-2 mb-2">
                      <Linkedin className="w-4 h-4" /> Sync from LinkedIn
                    </h4>
                    <div className="flex gap-2">
                       <input 
                         type="url" 
                         placeholder="https://www.linkedin.com/in/username"
                         className="flex-1 px-3 py-2 border border-blue-200 dark:border-blue-800 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                         value={linkedinUrl}
                         onChange={(e) => setLinkedinUrl(e.target.value)}
                       />
                       <button 
                         onClick={handleLinkedInSync}
                         disabled={isSyncing}
                         className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-70"
                       >
                         {isSyncing ? 'Syncing...' : 'Sync'}
                       </button>
                    </div>
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                      Automatically imports certifications listed on your public profile.
                    </p>
                 </div>

                 {/* Manual Add */}
                 <div className="grid grid-cols-2 gap-2">
                    <input 
                      type="text" 
                      placeholder="Certification Name" 
                      className="px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                      value={certInput.name}
                      onChange={(e) => setCertInput({...certInput, name: e.target.value})}
                    />
                    <input 
                      type="text" 
                      placeholder="Issuer (e.g. AWS)" 
                      className="px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                      value={certInput.issuer}
                      onChange={(e) => setCertInput({...certInput, issuer: e.target.value})}
                    />
                    <input 
                      type="date" 
                      className="px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                      value={certInput.date}
                      onChange={(e) => setCertInput({...certInput, date: e.target.value})}
                    />
                    <button onClick={handleAddCert} className="bg-slate-900 dark:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm">Add Cert</button>
                 </div>

                 {/* List */}
                 <div className="space-y-2 max-h-48 overflow-y-auto">
                    {profile.certifications.map((c, i) => (
                      <div key={i} className="flex justify-between items-center p-3 border border-slate-100 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                         <div>
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{c.name}</p>
                            <p className="text-xs text-slate-500">{c.issuer} • {c.date}</p>
                         </div>
                         {c.link && (
                           <a 
                             href={c.link} 
                             target="_blank" 
                             rel="noreferrer" 
                             className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 text-xs px-2 py-1 rounded border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all"
                           >
                             <ExternalLink className="w-3 h-3" /> View
                           </a>
                         )}
                      </div>
                    ))}
                 </div>
              </div>
            )}

            {/* INTERNSHIPS TAB */}
            {activeTab === 'internships' && (
               <div className="space-y-4">
                  <div className="space-y-2">
                     <input 
                       type="text" 
                       placeholder="Role / Title" 
                       className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                       value={internInput.title}
                       onChange={(e) => setInternInput({...internInput, title: e.target.value})}
                     />
                     <div className="flex gap-2">
                       <input 
                         type="text" 
                         placeholder="Company" 
                         className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                         value={internInput.company}
                         onChange={(e) => setInternInput({...internInput, company: e.target.value})}
                       />
                       <input 
                         type="text" 
                         placeholder="Duration" 
                         className="w-32 px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                         value={internInput.duration}
                         onChange={(e) => setInternInput({...internInput, duration: e.target.value})}
                       />
                     </div>
                     <textarea
                       placeholder="Description of responsibilities..."
                       className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm h-20"
                       value={internInput.description}
                       onChange={(e) => setInternInput({...internInput, description: e.target.value})}
                     ></textarea>
                     <button onClick={handleAddInternship} className="w-full bg-slate-900 dark:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm">Add Internship</button>
                  </div>
                  <div className="space-y-2">
                    {profile.internships.map((int, i) => (
                      <div key={i} className="p-3 border border-slate-200 dark:border-slate-700 rounded-lg">
                         <div className="flex justify-between">
                            <h4 className="text-sm font-semibold text-slate-800 dark:text-white">{int.title} @ {int.company}</h4>
                            <span className="text-xs bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">{int.duration}</span>
                         </div>
                         <p className="text-xs text-slate-500 mt-1">{int.description}</p>
                      </div>
                    ))}
                  </div>
               </div>
            )}

            {/* RESUME TAB */}
            {activeTab === 'resume' && (
              <div className="space-y-6">
                <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Resume / CV Link</label>
                   <div className="flex gap-2">
                     <input 
                       type="url" 
                       placeholder="https://drive.google.com/..." 
                       className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                       value={resumeUrl}
                       onChange={(e) => setResumeUrl(e.target.value)}
                     />
                     <button 
                        onClick={handleUpdateResume}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 flex items-center gap-2"
                     >
                        <Save className="w-4 h-4" /> Update
                     </button>
                   </div>
                   <p className="text-xs text-slate-500 mt-1">Provide a publicly accessible link (Google Drive, Dropbox, etc).</p>
                </div>

                <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">LinkedIn Profile URL</label>
                   <div className="flex gap-2">
                     <input 
                       type="url" 
                       placeholder="https://linkedin.com/in/username" 
                       className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm"
                       value={linkedinInput}
                       onChange={(e) => setLinkedinInput(e.target.value)}
                     />
                     <button 
                        onClick={handleUpdateLinkedin}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 flex items-center gap-2"
                     >
                        <Save className="w-4 h-4" /> Update
                     </button>
                   </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                   <button 
                     onClick={onGetAdvice} 
                     disabled={adviceLoading}
                     className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white py-3 rounded-xl font-medium shadow-lg shadow-indigo-200 dark:shadow-indigo-900/20 hover:shadow-xl transition-all flex items-center justify-center gap-2"
                   >
                     {adviceLoading ? 'Analyzing...' : 'Generate AI Career Analysis'}
                     {!adviceLoading && <ClipboardList className="w-4 h-4" />}
                   </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quiz Modal */}
      {activeQuizId && activeQuiz && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
           <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-2xl border border-slate-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
              <div className="p-5 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10 flex justify-between items-center">
                 <h2 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
                   <PlayCircle className="w-5 h-5 text-violet-500" />
                   {activeQuiz.title}
                 </h2>
                 <button onClick={() => setActiveQuizId(null)} className="text-slate-400 hover:text-slate-600">
                   <X className="w-5 h-5" />
                 </button>
              </div>
              <div className="p-6 space-y-6">
                 {activeQuiz.questions?.map((q, idx) => (
                   <div key={q.id} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700">
                      <p className="font-medium text-slate-800 dark:text-white mb-3">
                        <span className="text-slate-400 mr-2">{idx + 1}.</span>
                        {q.text}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => (
                           <label key={optIdx} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                              quizAnswers[q.id] === optIdx 
                                ? 'bg-violet-50 border-violet-200 text-violet-700 dark:bg-violet-900/20 dark:border-violet-800 dark:text-violet-300' 
                                : 'border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                           }`}>
                              <input 
                                type="radio" 
                                name={`question-${q.id}`} 
                                className="text-violet-600 focus:ring-violet-500"
                                checked={quizAnswers[q.id] === optIdx}
                                onChange={() => setQuizAnswers({...quizAnswers, [q.id]: optIdx})}
                              />
                              <span className="text-sm">{opt}</span>
                           </label>
                        ))}
                      </div>
                   </div>
                 ))}
                 <button 
                   onClick={handleSubmitQuiz}
                   disabled={activeQuiz.questions && Object.keys(quizAnswers).length < activeQuiz.questions.length}
                   className="w-full bg-violet-600 hover:bg-violet-700 text-white py-3 rounded-xl font-medium shadow-lg shadow-violet-200 dark:shadow-violet-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                   Submit Quiz
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Add/Edit Project Modal */}
      {showProjectModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-md border border-slate-100 dark:border-slate-800">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h2 className="font-bold text-lg text-slate-800 dark:text-white">{editingProjectIndex !== null ? 'Edit Project' : 'Add New Project'}</h2>
              <button onClick={() => setShowProjectModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
               <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Project Title</label>
                  <input 
                    type="text" 
                    placeholder="e.g. E-commerce Website"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={projectInput.title}
                    onChange={(e) => setProjectInput({...projectInput, title: e.target.value})}
                  />
               </div>
               <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Technologies Used (Comma separated)</label>
                  <input 
                    type="text" 
                    placeholder="React, Node.js, MongoDB"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={projectInput.technologies}
                    onChange={(e) => setProjectInput({...projectInput, technologies: e.target.value})}
                  />
               </div>
               <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                  <textarea 
                    placeholder="Briefly describe what you built and what you learned..."
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 h-24"
                    value={projectInput.description}
                    onChange={(e) => setProjectInput({...projectInput, description: e.target.value})}
                  ></textarea>
               </div>
               <button 
                 onClick={handleSaveProject}
                 className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-medium transition-colors"
               >
                 {editingProjectIndex !== null ? 'Update Project' : 'Save Project'}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;