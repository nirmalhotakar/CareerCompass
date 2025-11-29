
import React, { useState } from 'react';
import { AuthUser, StudentProfile, UserRole } from '../types';
import { Moon, Sun, Save, LogOut, User, Lock } from 'lucide-react';
import { saveStudentProfile, addNotification, saveCoordinatorPassword } from '../services/storageService';

interface Props {
  user: AuthUser;
  profile: StudentProfile | null;
  setProfile: (p: StudentProfile) => void;
  darkMode: boolean;
  toggleTheme: () => void;
  onLogout: () => void;
  onUpdateUser: (user: AuthUser) => void;
}

const SettingsPage: React.FC<Props> = ({ user, profile, setProfile, darkMode, toggleTheme, onLogout, onUpdateUser }) => {
  const [formData, setFormData] = useState({
    name: profile?.name || user.name,
    department: profile?.department || '',
    notes: profile?.notes || '',
    batch: profile?.batch || new Date().getFullYear(),
  });
  
  const [passwordData, setPasswordData] = useState({ new: '', confirm: '' });
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    if (user.role === UserRole.STUDENT && profile) {
      const updated = {
        ...profile,
        name: formData.name,
        department: formData.department,
        notes: formData.notes,
        batch: Number(formData.batch)
      };
      setProfile(updated);
      saveStudentProfile(updated);
      
      // Notify about profile update
      addNotification({
        studentId: profile.id,
        studentName: formData.name,
        message: 'updated their profile information',
        type: 'PROFILE_UPDATE'
      });

      // Also update the AuthUser if name changed
      if (formData.name !== user.name) {
        onUpdateUser({ ...user, name: formData.name });
      }
    } else if (user.role === UserRole.COORDINATOR) {
      // Update Coordinator AuthUser
      onUpdateUser({ ...user, name: formData.name });
    }
    
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handlePasswordChange = () => {
    if (!passwordData.new) {
       alert("Please enter a new password.");
       return;
    }
    if (passwordData.new !== passwordData.confirm) {
        alert("Passwords do not match.");
        return;
    }
    
    saveCoordinatorPassword(passwordData.new);
    setPasswordData({ new: '', confirm: '' });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
    alert("Password updated successfully. Please use this new password for future logins.");
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-6">System Settings</h1>

      {/* Preferences Card */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <h2 className="font-semibold text-slate-800 dark:text-white">Preferences</h2>
        </div>
        <div className="p-6 flex items-center justify-between">
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-200">Appearance</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Switch between light and dark themes.</p>
          </div>
          <button 
            onClick={toggleTheme}
            className={`p-2 rounded-lg transition-colors flex items-center gap-2 px-4 font-medium ${
              darkMode 
              ? 'bg-slate-700 text-yellow-400 hover:bg-slate-600' 
              : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
            }`}
          >
            {darkMode ? <><Sun className="w-5 h-5" /> Light Mode</> : <><Moon className="w-5 h-5" /> Dark Mode</>}
          </button>
        </div>
      </div>

      {/* Profile Card */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <h2 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <User className="w-4 h-4" /> Profile Information
          </h2>
        </div>
        <div className="p-6 space-y-4">
           {user.role === UserRole.STUDENT ? (
             <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                    <input 
                      type="text" 
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  <div>
                     <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Batch Year</label>
                     <input 
                      type="number" 
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.batch}
                      onChange={(e) => setFormData({...formData, batch: Number(e.target.value)})}
                    />
                  </div>
                </div>
                <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
                   <select 
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      value={formData.department}
                      onChange={(e) => setFormData({...formData, department: e.target.value})}
                    >
                      <option value="Computer Science">Computer Science</option>
                      <option value="Information Tech">Information Tech</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Mechanical">Mechanical</option>
                   </select>
                </div>
                <div>
                   <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Personal Goals / Notes</label>
                   <textarea 
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 h-24"
                      value={formData.notes}
                      onChange={(e) => setFormData({...formData, notes: e.target.value})}
                   ></textarea>
                </div>
             </>
           ) : (
             <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Coordinator Name</label>
                <input 
                  type="text" 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
                <p className="text-xs text-slate-500 mt-2">Update your display name visible to students and reports.</p>
             </div>
           )}
           
           <div className="pt-4 flex items-center justify-between">
              <button 
                onClick={handleSave}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {isSaved ? 'Saved!' : 'Save Changes'}
              </button>
           </div>
        </div>
      </div>
      
      {/* Coordinator Security Settings */}
      {user.role === UserRole.COORDINATOR && (
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
            <h2 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <Lock className="w-4 h-4" /> Security Settings
            </h2>
          </div>
          <div className="p-6 space-y-4">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">New Password</label>
                  <input 
                    type="password" 
                    placeholder="Enter new password"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={passwordData.new}
                    onChange={(e) => setPasswordData({...passwordData, new: e.target.value})}
                  />
               </div>
               <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirm Password</label>
                  <input 
                    type="password" 
                    placeholder="Confirm new password"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={passwordData.confirm}
                    onChange={(e) => setPasswordData({...passwordData, confirm: e.target.value})}
                  />
               </div>
             </div>
             <div className="pt-2">
                <button 
                  onClick={handlePasswordChange}
                  className="bg-slate-900 dark:bg-slate-700 text-white px-6 py-2 rounded-lg font-medium hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors"
                >
                  Update Password
                </button>
             </div>
          </div>
        </div>
      )}

      {/* Account Actions */}
      <div className="bg-rose-50 dark:bg-rose-900/10 rounded-xl shadow-sm border border-rose-100 dark:border-rose-900/30 overflow-hidden">
        <div className="p-6 flex items-center justify-between">
          <div>
            <p className="font-bold text-rose-900 dark:text-rose-400">Account Session</p>
            <p className="text-sm text-rose-700 dark:text-rose-300">Logged in as {user.email}</p>
          </div>
          <button 
            onClick={onLogout}
            className="bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 px-4 py-2 rounded-lg font-medium hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
