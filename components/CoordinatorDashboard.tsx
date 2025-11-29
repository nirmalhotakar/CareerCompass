
import React, { useState, useEffect } from 'react';
import { StudentProfile, Notification, Skill, Certification } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, TrendingUp, AlertTriangle, UserPlus, X, Bell, Pencil, Key, Linkedin, Trash2 } from 'lucide-react';
import { saveBatchData, getNotifications, markNotificationsRead, saveStudentProfile } from '../services/storageService';

interface Props {
  students: StudentProfile[];
  setStudents: (students: StudentProfile[]) => void;
}

const CoordinatorDashboard: React.FC<Props> = ({ students, setStudents }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  
  // State for Creating New Student
  const [newStudent, setNewStudent] = useState({
    name: '',
    password: '',
    department: 'Computer Science',
    batch: new Date().getFullYear(),
    cgpa: 0,
    skillsInput: '',
    certificationsInput: '',
    linkedinLink: ''
  });

  // State for Editing Existing Student
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);

  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    // Load notifications on mount
    setNotifications(getNotifications());
  }, []);

  const handleMarkRead = () => {
    markNotificationsRead();
    const updated = notifications.map(n => ({ ...n, read: true }));
    setNotifications(updated);
  };

  // Compute Stats
  const totalStudents = students.length;
  const avgReadiness = totalStudents > 0 ? Math.round(students.reduce((acc, s) => acc + s.placementReadiness, 0) / totalStudents) : 0;
  const atRiskCount = students.filter(s => s.placementReadiness < 60).length;

  // Chart Data: Readiness Distribution
  const readinessDist = [
    { name: '0-50%', count: students.filter(s => s.placementReadiness <= 50).length },
    { name: '51-75%', count: students.filter(s => s.placementReadiness > 50 && s.placementReadiness <= 75).length },
    { name: '76-100%', count: students.filter(s => s.placementReadiness > 75).length },
  ];

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newStudent.password) {
      alert("Please assign a password to the student.");
      return;
    }

    // Parse Skills
    const parsedSkills: Skill[] = newStudent.skillsInput.split(',').filter(s => s.trim()).map(s => ({
      name: s.trim(),
      level: 5, // Default level
      verified: false
    }));

    // Parse Certifications
    const parsedCerts: Certification[] = newStudent.certificationsInput.split(',').filter(s => s.trim()).map(s => ({
      name: s.trim(),
      issuer: 'Unknown',
      date: new Date().toISOString().split('T')[0]
    }));

    const student: StudentProfile = {
      id: Date.now().toString(),
      name: newStudent.name,
      password: newStudent.password, // Set password
      department: newStudent.department,
      batch: newStudent.batch,
      cgpa: Number(newStudent.cgpa),
      skills: parsedSkills,
      projects: [],
      certifications: parsedCerts,
      internships: [],
      linkedinLink: newStudent.linkedinLink,
      placementReadiness: parsedSkills.length * 5, // Simple initial calculation
      notes: ''
    };

    const updatedBatch = [...students, student];
    setStudents(updatedBatch);
    saveBatchData(updatedBatch);
    setShowAddModal(false);
    setNewStudent({ name: '', password: '', department: 'Computer Science', batch: new Date().getFullYear(), cgpa: 0, skillsInput: '', certificationsInput: '', linkedinLink: '' });
  };

  const handleEditClick = (student: StudentProfile) => {
    setEditingStudent({ ...student });
    setShowEditModal(true);
  };

  const handleDeleteStudent = (studentId: string, studentName: string) => {
    if (window.confirm(`Are you sure you want to permanently delete ${studentName}'s profile? This action cannot be undone.`)) {
      const updatedBatch = students.filter(s => s.id !== studentId);
      setStudents(updatedBatch);
      saveBatchData(updatedBatch);
      // Ideally, we would also clean up individual localStorage items, but the batch list dictates access.
    }
  };

  const handleUpdateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    if (!editingStudent.password) {
       alert("Password cannot be empty.");
       return;
    }

    const updatedBatch = students.map(s => s.id === editingStudent.id ? editingStudent : s);
    setStudents(updatedBatch);
    saveBatchData(updatedBatch);
    
    // Also ensure individual profile storage is updated if this student logs in later
    saveStudentProfile(editingStudent);

    setShowEditModal(false);
    setEditingStudent(null);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const getLinkedinId = (url: string) => {
    return url.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, '').replace(/\/$/, '');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
       {/* Actions Bar */}
       <div className="lg:col-span-3 flex justify-between items-center">
         <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Batch Overview</h1>
            <p className="text-slate-500 dark:text-slate-400">Class of {students[0]?.batch || new Date().getFullYear()}</p>
         </div>
         <button 
           onClick={() => setShowAddModal(true)}
           className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-all"
         >
           <UserPlus className="w-4 h-4" />
           Add Student
         </button>
       </div>

       {/* Stats Cards */}
       <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Total Students</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalStudents}</p>
          </div>
       </div>
       <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center gap-4">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Avg Readiness</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{avgReadiness}%</p>
          </div>
       </div>
       <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center gap-4">
          <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-lg">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">At Risk</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{atRiskCount}</p>
          </div>
       </div>

       {/* Main Chart */}
       <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800">
         <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-6">Batch Readiness Distribution</h2>
         <div className="h-72">
           <ResponsiveContainer width="100%" height="100%">
             <BarChart data={readinessDist}>
               <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.1} />
               <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8'}} />
               <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={{fill: '#94a3b8'}} />
               <Tooltip 
                  cursor={{fill: 'transparent'}} 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: '#1e293b', color: '#fff' }} 
               />
               <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={50} />
             </BarChart>
           </ResponsiveContainer>
         </div>
       </div>

       {/* Recent Activity / Notifications */}
       <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col h-full">
         <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4" /> Activity Feed
            </h2>
            {unreadCount > 0 && (
              <button onClick={handleMarkRead} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
                Mark all read
              </button>
            )}
         </div>
         <div className="overflow-y-auto flex-1 space-y-3 pr-2">
           {notifications.length === 0 ? (
             <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-4">No recent activity.</p>
           ) : (
             notifications.map(n => (
               <div key={n.id} className={`p-3 rounded-lg border ${n.read ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800' : 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-900/30'}`}>
                 <div className="flex justify-between items-start">
                   <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{n.studentName}</p>
                   <span className="text-[10px] text-slate-400">{new Date(n.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                 </div>
                 <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{n.message}</p>
               </div>
             ))
           )}
         </div>
       </div>

       {/* Student Table */}
       <div className="lg:col-span-3 bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800">
         <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Student Repository</h2>
         <div className="overflow-x-auto">
           <table className="w-full text-left border-collapse">
             <thead>
               <tr className="border-b border-slate-200 dark:border-slate-700">
                 <th className="py-3 px-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Name & LinkedIn</th>
                 <th className="py-3 px-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Password</th>
                 <th className="py-3 px-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Dept</th>
                 <th className="py-3 px-4 text-sm font-semibold text-slate-600 dark:text-slate-400">CGPA</th>
                 <th className="py-3 px-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Skills</th>
                 <th className="py-3 px-4 text-sm font-semibold text-slate-600 dark:text-slate-400">Readiness</th>
                 <th className="py-3 px-4 text-sm font-semibold text-slate-600 dark:text-slate-400 text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
               {students.map((student) => (
                 <tr key={student.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 group">
                   <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-200 font-medium">
                     <div className="flex flex-col">
                       <span>{student.name}</span>
                       {student.linkedinLink ? (
                         <a href={student.linkedinLink} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-normal">
                           <Linkedin className="w-3 h-3" />
                           {getLinkedinId(student.linkedinLink)}
                         </a>
                       ) : (
                         <span className="text-xs text-slate-400 italic">No LinkedIn</span>
                       )}
                     </div>
                   </td>
                   <td className="py-3 px-4 text-sm text-slate-500 dark:text-slate-400 font-mono">{student.password}</td>
                   <td className="py-3 px-4 text-sm text-slate-500 dark:text-slate-400">{student.department}</td>
                   <td className="py-3 px-4 text-sm text-slate-900 dark:text-slate-200">{student.cgpa}</td>
                   <td className="py-3 px-4 text-sm text-slate-500 dark:text-slate-400">
                     <div className="flex flex-wrap gap-1">
                       {student.skills.slice(0, 2).map(s => (
                         <span key={s.name} className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded text-xs">{s.name}</span>
                       ))}
                       {student.skills.length > 2 && <span className="text-xs text-slate-400">+{student.skills.length - 2}</span>}
                     </div>
                   </td>
                   <td className="py-3 px-4 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${student.placementReadiness}%` }}></div>
                        </div>
                        <span className="text-xs text-slate-600 dark:text-slate-400">{student.placementReadiness}%</span>
                      </div>
                   </td>
                   <td className="py-3 px-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => handleEditClick(student)}
                          className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors p-1"
                          title="Edit Student Name & Password"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteStudent(student.id, student.name)}
                          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-500 transition-colors p-1"
                          title="Delete Student Profile"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                   </td>
                 </tr>
               ))}
             </tbody>
           </table>
         </div>
       </div>

       {/* Add Student Modal */}
       {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-lg border border-slate-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center sticky top-0 bg-white dark:bg-slate-900 z-10">
              <h2 className="font-bold text-lg text-slate-800 dark:text-white">Add New Student</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="Student Name"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={newStudent.name}
                  onChange={(e) => setNewStudent({...newStudent, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Assign Password</label>
                <div className="relative">
                  <Key className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    required
                    placeholder="Create a unique password"
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={newStudent.password}
                    onChange={(e) => setNewStudent({...newStudent, password: e.target.value})}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">This password will be required for the student to login.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Batch Year</label>
                  <input 
                    type="number" 
                    required
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={newStudent.batch}
                    onChange={(e) => setNewStudent({...newStudent, batch: Number(e.target.value)})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Current CGPA</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={newStudent.cgpa}
                    onChange={(e) => setNewStudent({...newStudent, cgpa: Number(e.target.value)})}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
                <select 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={newStudent.department}
                  onChange={(e) => setNewStudent({...newStudent, department: e.target.value})}
                >
                  <option value="Computer Science">Computer Science</option>
                  <option value="Information Tech">Information Tech</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Mechanical">Mechanical</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">LinkedIn URL</label>
                <input 
                  type="url" 
                  placeholder="https://linkedin.com/in/..."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={newStudent.linkedinLink}
                  onChange={(e) => setNewStudent({...newStudent, linkedinLink: e.target.value})}
                />
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-3 uppercase tracking-wider">Initial Repository Data</p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Skills (Comma Separated)</label>
                    <input 
                      type="text" 
                      placeholder="React, Java, Python..."
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={newStudent.skillsInput}
                      onChange={(e) => setNewStudent({...newStudent, skillsInput: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Certifications (Comma Separated)</label>
                    <textarea 
                      placeholder="AWS Cloud Practitioner, Meta Frontend Developer..."
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 h-20"
                      value={newStudent.certificationsInput}
                      onChange={(e) => setNewStudent({...newStudent, certificationsInput: e.target.value})}
                    ></textarea>
                  </div>
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-medium transition-colors mt-2"
              >
                Create Student Profile
              </button>
            </form>
          </div>
        </div>
       )}

       {/* Edit Student Modal */}
       {showEditModal && editingStudent && (
         <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
           <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl w-full max-w-md border border-slate-100 dark:border-slate-800">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <h2 className="font-bold text-lg text-slate-800 dark:text-white">Edit Student Credentials</h2>
                <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleUpdateStudent} className="p-6 space-y-4">
                 <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                   <input 
                      type="text" 
                      required
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={editingStudent.name}
                      onChange={(e) => setEditingStudent({...editingStudent, name: e.target.value})}
                    />
                 </div>
                 <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Update Password</label>
                   <div className="relative">
                      <Key className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input 
                        type="text" 
                        required
                        className="w-full pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={editingStudent.password || ''}
                        onChange={(e) => setEditingStudent({...editingStudent, password: e.target.value})}
                      />
                   </div>
                 </div>
                 <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">LinkedIn URL</label>
                   <input 
                      type="url" 
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={editingStudent.linkedinLink || ''}
                      onChange={(e) => setEditingStudent({...editingStudent, linkedinLink: e.target.value})}
                    />
                 </div>
                 <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">CGPA</label>
                   <input 
                      type="number" 
                      step="0.01"
                      required
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={editingStudent.cgpa}
                      onChange={(e) => setEditingStudent({...editingStudent, cgpa: Number(e.target.value)})}
                    />
                 </div>
                 <button 
                   type="submit"
                   className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-medium transition-colors mt-2"
                 >
                   Save Changes
                 </button>
              </form>
           </div>
         </div>
       )}
    </div>
  );
};

export default CoordinatorDashboard;
