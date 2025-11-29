
import { AuthUser, UserRole } from '../types';
import { getBatchData, saveStudentProfile, saveSession, getCoordinatorPassword } from './storageService';

export const login = async (identifier: string, password: string): Promise<AuthUser> => {
  // Mock network delay
  await new Promise(resolve => setTimeout(resolve, 800));

  const cleanIdentifier = identifier.trim();
  const cleanPass = password.trim();

  // 1. Coordinator Auth Check (Dynamic Password)
  // Check if it's the admin email OR if the name is specifically "Coordinator" or "Admin"
  const adminPassword = getCoordinatorPassword();
  
  if ((cleanIdentifier === 'admin@careercompass.edu' || cleanIdentifier.toLowerCase() === 'admin') && cleanPass === adminPassword) {
    return {
      id: 'admin',
      name: 'Coordinator',
      email: 'admin@careercompass.edu',
      role: UserRole.COORDINATOR
    };
  }

  // 2. Student Auth Check (Dynamic from Database)
  const students = getBatchData();
  
  // Find student where Name matches (case-insensitive) AND Password matches (exact)
  // We also check against email if the student puts email in the name field, just for UX flexibility
  const student = students.find(s => 
    (s.name.toLowerCase() === cleanIdentifier.toLowerCase() || s.id === cleanIdentifier) && 
    (s.password === cleanPass)
  );

  if (student) {
    // If successful, we save this student as the "current" student in local storage 
    // to ensure the StudentDashboard loads the correct profile immediately.
    saveStudentProfile(student);
    
    return {
      id: student.id,
      name: student.name,
      email: `${student.name.replace(/\s+/g, '.').toLowerCase()}@student.edu`, // Generate a dummy email for the session object
      role: UserRole.STUDENT
    };
  }

  throw new Error('Invalid credentials. Please check your Name and Password provided by the Coordinator.');
};

export const logout = async (): Promise<void> => {
  await new Promise(resolve => setTimeout(resolve, 300));
};
