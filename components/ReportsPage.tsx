
import React from 'react';
import { StudentProfile } from '../types';
import { Download, GraduationCap, Zap, CheckCircle, TrendingUp, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';

interface Props {
  students: StudentProfile[];
}

const ReportsPage: React.FC<Props> = ({ students }) => {
  // --- Data Processing for Charts ---
  
  // 1. Department Distribution
  const deptCounts: Record<string, number> = {};
  students.forEach(s => {
    deptCounts[s.department] = (deptCounts[s.department] || 0) + 1;
  });
  const deptData = Object.keys(deptCounts).map(k => ({ name: k, count: deptCounts[k] }));

  // 2. Top Skills
  const skillCounts: Record<string, number> = {};
  students.forEach(s => {
    s.skills.forEach(skill => {
      skillCounts[skill.name] = (skillCounts[skill.name] || 0) + 1;
    });
  });
  const topSkills = Object.entries(skillCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  // --- CSV Export Logic ---
  const handleExport = () => {
    if (students.length === 0) return;

    // Headers
    const headers = ['ID', 'Name', 'Batch', 'Department', 'CGPA', 'Readiness Score', 'Skills Count', 'Projects Count'];
    
    // Rows
    const rows = students.map(s => [
      s.id,
      `"${s.name}"`, // Quote strings to handle commas
      s.batch,
      `"${s.department}"`,
      s.cgpa,
      s.placementReadiness,
      s.skills.length,
      s.projects.length
    ]);

    // Combine
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    // Create Download Link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `career_compass_report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b'];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 bg-slate-50/50 dark:bg-slate-950 min-h-full">
       {/* Header Section */}
       <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
         <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
              <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg text-indigo-600 dark:text-indigo-400">
                <TrendingUp className="w-6 h-6" />
              </div>
              Institutional Report
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 ml-1">Analytical insights for Batch {students[0]?.batch || new Date().getFullYear()}</p>
         </div>
         <button 
           onClick={handleExport}
           className="bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-slate-200 dark:shadow-indigo-900/20 flex items-center justify-center gap-2 group"
         >
           <Download className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
           Export Data CSV
         </button>
       </div>

       {/* Summary Cards */}
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Avg CGPA */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
             <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
               <GraduationCap className="w-24 h-24 text-blue-600" />
             </div>
             <div className="relative z-10">
               <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg flex items-center justify-center mb-4">
                 <GraduationCap className="w-5 h-5" />
               </div>
               <p className="text-sm text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wide">Average CGPA</p>
               <div className="flex items-baseline gap-2 mt-1">
                 <p className="text-3xl font-bold text-slate-900 dark:text-white">
                    {(students.reduce((acc, s) => acc + s.cgpa, 0) / (students.length || 1)).toFixed(2)}
                 </p>
                 <span className="text-xs text-emerald-500 font-medium bg-emerald-50 dark:bg-emerald-900/20 px-1.5 py-0.5 rounded">High</span>
               </div>
             </div>
          </div>

          {/* Top Skill */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
             <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
               <Zap className="w-24 h-24 text-amber-500" />
             </div>
             <div className="relative z-10">
               <div className="w-10 h-10 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-lg flex items-center justify-center mb-4">
                 <Zap className="w-5 h-5" />
               </div>
               <p className="text-sm text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wide">Most Popular Skill</p>
               <div className="flex items-baseline gap-2 mt-1">
                 <p className="text-3xl font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                    {topSkills[0]?.name || 'N/A'}
                 </p>
               </div>
               <p className="text-xs text-slate-400 mt-1">{topSkills[0]?.count || 0} students skilled</p>
             </div>
          </div>

          {/* Placement Ready */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
             <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
               <CheckCircle className="w-24 h-24 text-violet-500" />
             </div>
             <div className="relative z-10">
               <div className="w-10 h-10 bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 rounded-lg flex items-center justify-center mb-4">
                 <CheckCircle className="w-5 h-5" />
               </div>
               <p className="text-sm text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wide">Placement Ready</p>
               <div className="flex items-baseline gap-2 mt-1">
                 <p className="text-3xl font-bold text-slate-900 dark:text-white">
                    {students.filter(s => s.placementReadiness > 75).length}
                 </p>
                 <span className="text-sm text-slate-400">/ {students.length}</span>
               </div>
               <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                 <div className="h-full bg-violet-500 rounded-full" style={{ width: `${(students.filter(s => s.placementReadiness > 75).length / (students.length || 1)) * 100}%` }}></div>
               </div>
             </div>
          </div>
       </div>

       {/* Charts Grid */}
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Department Distribution */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col">
             <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-slate-400" />
                  Department Breakdown
                </h3>
             </div>
             <div className="h-72 w-full flex-1">
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                    <Pie
                      data={deptData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="count"
                    >
                      {deptData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', backgroundColor: '#1e293b', color: '#fff' }}
                      itemStyle={{ color: '#fff' }}
                    />
                 </PieChart>
               </ResponsiveContainer>
             </div>
             <div className="flex flex-wrap justify-center gap-4 mt-4">
                {deptData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                    {d.name} ({d.count})
                  </div>
                ))}
             </div>
          </div>

          {/* Top Skills */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col">
             <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-500" />
                  Skill Proficiency Trends
                </h3>
             </div>
             <div className="h-72 w-full flex-1">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={topSkills}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.05} />
                   <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                   <YAxis hide />
                   <Tooltip 
                     cursor={{fill: 'transparent'}} 
                     contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', backgroundColor: '#1e293b', color: '#fff' }} 
                   />
                   <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 6, 6]} barSize={32}>
                      {topSkills.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? '#f59e0b' : '#3b82f6'} />
                      ))}
                   </Bar>
                 </BarChart>
               </ResponsiveContainer>
             </div>
             <p className="text-center text-xs text-slate-400 mt-4">Top 5 skills held by students in the batch</p>
          </div>
       </div>
    </div>
  );
};

export default ReportsPage;
