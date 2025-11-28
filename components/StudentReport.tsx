
import React from 'react';
import { StudentProfile } from '../types';
import { Download, GraduationCap, Award, Briefcase, BookOpen, User, Calendar, ExternalLink, Linkedin } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface Props {
  profile: StudentProfile;
}

const StudentReport: React.FC<Props> = ({ profile }) => {
  // Logic for charts
  const skillData = profile.skills.map(s => ({ subject: s.name, level: s.level }));

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-8 max-w-5xl mx-auto bg-slate-50 dark:bg-slate-950 min-h-full">
      {/* Header Actions */}
      <div className="flex justify-between items-center mb-8 print:hidden">
        <div>
           <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Student Performance Report</h1>
           <p className="text-slate-500 dark:text-slate-400">Generated on {new Date().toLocaleDateString()}</p>
        </div>
        <button 
          onClick={handlePrint}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-colors"
        >
          <Download className="w-4 h-4" /> Print / Save PDF
        </button>
      </div>

      {/* Report Paper */}
      <div className="bg-white dark:bg-slate-900 shadow-lg rounded-xl p-8 border border-slate-200 dark:border-slate-800 print:shadow-none print:border-none print:p-0">
         
         {/* Profile Header */}
         <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-6 mb-6">
            <div className="flex gap-6">
               <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-400 print:border print:border-slate-300">
                  <User className="w-10 h-10" />
               </div>
               <div>
                  <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{profile.name}</h2>
                  <div className="space-y-1">
                     <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                        <span className="font-semibold text-slate-800 dark:text-white">Student ID:</span> {profile.id}
                     </p>
                     <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-slate-400" /> {profile.department}
                     </p>
                     <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" /> Batch of {profile.batch}
                     </p>
                     {profile.linkedinLink && (
                        <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
                           <Linkedin className="w-4 h-4 text-slate-400" /> 
                           <a href={profile.linkedinLink} target="_blank" rel="noreferrer" className="hover:underline text-blue-600 dark:text-blue-400 print:text-slate-600 print:no-underline">
                              {profile.linkedinLink.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, '')}
                           </a>
                        </p>
                     )}
                  </div>
               </div>
            </div>
            <div className="text-right flex flex-col items-end gap-3">
               <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl border border-indigo-100 dark:border-indigo-900/50 min-w-[140px]">
                  <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wide mb-1">Cumulative GPA</p>
                  <p className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{profile.cgpa}</p>
               </div>
               <div className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${profile.placementReadiness > 70 ? 'bg-emerald-50 border-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-900' : 'bg-amber-50 border-amber-100 text-amber-700 dark:bg-amber-900/20 dark:border-amber-900'}`}>
                  Placement Readiness: {profile.placementReadiness}%
               </div>
            </div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 print:grid-cols-2">
            {/* Skill Chart */}
            <div>
               <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2 border-b pb-2 border-slate-100 dark:border-slate-800">
                  <BookOpen className="w-5 h-5 text-indigo-500" /> Skill Proficiency
               </h3>
               <div className="h-64 w-full border border-slate-50 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 rounded-lg p-2">
                  <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={skillData} layout="vertical" margin={{left: 0, right: 30, top: 10, bottom: 10}}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} strokeOpacity={0.1} />
                        <XAxis type="number" domain={[0, 10]} hide />
                        <YAxis dataKey="subject" type="category" width={100} tick={{fontSize: 12, fill: '#64748b'}} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Bar dataKey="level" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={24} name="Proficiency (1-10)" />
                     </BarChart>
                  </ResponsiveContainer>
               </div>
               <p className="text-xs text-slate-400 mt-2 text-center">Self-assessed skill levels on a scale of 1-10</p>
            </div>

            {/* Certifications List */}
            <div>
               <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2 border-b pb-2 border-slate-100 dark:border-slate-800">
                  <Award className="w-5 h-5 text-amber-500" /> Verified Certifications
               </h3>
               {profile.certifications.length > 0 ? (
                  <ul className="space-y-3">
                     {profile.certifications.map((c, i) => (
                        <li key={i} className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30">
                           <Award className="w-5 h-5 text-amber-600 dark:text-amber-500 mt-0.5 shrink-0" />
                           <div className="flex-1">
                              <div className="flex justify-between items-start">
                                 <p className="text-sm font-semibold text-slate-800 dark:text-white">{c.name}</p>
                                 {c.link && <a href={c.link} target="_blank" rel="noreferrer" className="print:hidden"><ExternalLink className="w-3 h-3 text-slate-400 hover:text-indigo-500" /></a>}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400">{c.issuer} • {c.date}</p>
                           </div>
                        </li>
                     ))}
                  </ul>
               ) : (
                  <p className="text-sm text-slate-400 italic py-4 text-center border border-dashed border-slate-200 rounded-lg">No certifications listed.</p>
               )}
            </div>
         </div>
         
         {/* Internships & Projects */}
         <div className="mb-6">
            <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2 border-b pb-2 border-slate-100 dark:border-slate-800">
               <Briefcase className="w-5 h-5 text-emerald-500" /> Professional Experience & Projects
            </h3>
            
            <div className="space-y-6">
               {profile.internships.length > 0 && (
                  <div>
                     <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Internships
                     </h4>
                     <div className="grid grid-cols-1 gap-3">
                        {profile.internships.map((int, i) => (
                           <div key={i} className="p-4 border-l-4 border-emerald-500 bg-slate-50 dark:bg-slate-800/30 rounded-r-lg">
                              <div className="flex justify-between items-start mb-1">
                                 <p className="font-semibold text-slate-900 dark:text-white">{int.title} <span className="font-normal text-slate-500">at</span> {int.company}</p>
                                 <span className="text-xs bg-white dark:bg-slate-700 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-600">{int.duration}</span>
                              </div>
                              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{int.description}</p>
                           </div>
                        ))}
                     </div>
                  </div>
               )}

               {profile.projects.length > 0 && (
                  <div>
                     <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> Academic Projects
                     </h4>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {profile.projects.map((p, i) => (
                           <div key={i} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors">
                              <p className="font-medium text-slate-900 dark:text-white mb-1">{p.title}</p>
                              <p className="text-sm text-slate-600 dark:text-slate-300 mb-3 min-h-[40px]">{p.description}</p>
                              <div className="flex flex-wrap gap-1">
                                 {p.technologies.map(t => (
                                    <span key={t} className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-full text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">{t}</span>
                                 ))}
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
               )}
            </div>
         </div>

         <div className="mt-12 pt-6 border-t border-slate-100 dark:border-slate-800 text-center print:mt-auto">
            <p className="text-xs text-slate-400 font-medium">CareerCompass System • Official Student Record</p>
            <p className="text-[10px] text-slate-300 dark:text-slate-600 mt-1">This document is computer generated and valid for placement purposes.</p>
         </div>

      </div>
    </div>
  );
};

export default StudentReport;
