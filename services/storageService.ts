
import { StudentProfile, AuthUser, Notification, Assessment, AssessmentResult } from '../types';
import { INITIAL_STUDENT, MOCK_BATCH_DATA } from '../constants';

const STORAGE_KEY_STUDENT = 'career_compass_student';
const STORAGE_KEY_BATCH = 'career_compass_batch';
const STORAGE_KEY_SESSION = 'career_compass_session';
const STORAGE_KEY_NOTIFICATIONS = 'career_compass_notifications';
const STORAGE_KEY_ASSESSMENTS = 'career_compass_assessments';
const STORAGE_KEY_ADMIN_PASS = 'career_compass_admin_pass';

export const getStudentProfile = (): StudentProfile => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_STUDENT);
    if (data) {
      const parsed = JSON.parse(data);
      // Schema Migration: Merge parsed data with INITIAL_STUDENT structure to prevent missing field errors
      return {
        ...INITIAL_STUDENT,
        ...parsed,
        skills: parsed.skills || [],
        projects: parsed.projects || [],
        certifications: parsed.certifications || [],
        internships: parsed.internships || [],
        password: parsed.password || INITIAL_STUDENT.password, // Ensure password exists
        linkedinLink: parsed.linkedinLink || '' // Ensure linkedinLink exists
      };
    }
  } catch (error) {
    console.error('Error reading student profile:', error);
  }
  localStorage.setItem(STORAGE_KEY_STUDENT, JSON.stringify(INITIAL_STUDENT));
  return INITIAL_STUDENT;
};

export const saveStudentProfile = (profile: StudentProfile): void => {
  try {
    localStorage.setItem(STORAGE_KEY_STUDENT, JSON.stringify(profile));
    
    // SYNC: Update this student in the batch data for the coordinator view
    const batch = getBatchData();
    const index = batch.findIndex(s => s.id === profile.id);
    if (index >= 0) {
      batch[index] = profile;
    } else {
      batch.push(profile);
    }
    saveBatchData(batch);
  } catch (error) {
    console.error('Error saving student profile:', error);
  }
};

export const getBatchData = (): StudentProfile[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_BATCH);
    if (data) {
      const parsed = JSON.parse(data);
      // Ensure every student in the batch also follows the latest schema
      return Array.isArray(parsed) ? parsed.map((s: any) => ({
        ...INITIAL_STUDENT,
        ...s,
        skills: s.skills || [],
        projects: s.projects || [],
        certifications: s.certifications || [],
        internships: s.internships || [],
        password: s.password || 'password123', // Default fallback for old data
        linkedinLink: s.linkedinLink || '' // Default fallback
      })) : MOCK_BATCH_DATA;
    }
  } catch (error) {
    console.error('Error reading batch data:', error);
  }
  localStorage.setItem(STORAGE_KEY_BATCH, JSON.stringify(MOCK_BATCH_DATA));
  return MOCK_BATCH_DATA;
};

export const saveBatchData = (data: StudentProfile[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY_BATCH, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving batch data:', error);
  }
};

// Session Management
export const saveSession = (user: AuthUser): void => {
  try {
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
  } catch (error) {
    console.error('Error saving session:', error);
  }
};

export const getSession = (): AuthUser | null => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_SESSION);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error restoring session:', error);
    localStorage.removeItem(STORAGE_KEY_SESSION);
    return null;
  }
};

export const clearSession = (): void => {
  localStorage.removeItem(STORAGE_KEY_SESSION);
};

// Coordinator Auth Management
export const getCoordinatorPassword = (): string => {
  return localStorage.getItem(STORAGE_KEY_ADMIN_PASS) || '123@Bldea';
};

export const saveCoordinatorPassword = (password: string): void => {
  localStorage.setItem(STORAGE_KEY_ADMIN_PASS, password);
};

// Notification Management
export const getNotifications = (): Notification[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const addNotification = (notif: Omit<Notification, 'id' | 'timestamp' | 'read'>): void => {
  try {
    const current = getNotifications();
    const newNotification: Notification = {
      ...notif,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      read: false
    };
    const updated = [newNotification, ...current].slice(0, 50);
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(updated));
  } catch (error) {
    console.error('Error adding notification:', error);
  }
};

export const markNotificationsRead = (): void => {
  try {
    const current = getNotifications();
    const updated = current.map(n => ({ ...n, read: true }));
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(updated));
  } catch (error) {
    console.error('Error marking notifications read:', error);
  }
};

// Assessment Management
export const getAssessments = (): Assessment[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_ASSESSMENTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const saveAssessments = (assessments: Assessment[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY_ASSESSMENTS, JSON.stringify(assessments));
  } catch (error) {
    console.error('Error saving assessments:', error);
  }
};

export const addAssessment = (assessment: Assessment): void => {
  const current = getAssessments();
  saveAssessments([assessment, ...current]);
  
  addNotification({
    studentId: 'ALL',
    studentName: 'Coordinator',
    message: `New ${assessment.type === 'ASSIGNMENT' ? 'Assignment' : assessment.type === 'QUIZ' ? 'Quiz' : 'Test'} Assigned: ${assessment.title}`,
    type: 'TEST_ASSIGNED'
  });
};

export const submitAssessmentResponse = (assessmentId: string, studentId: string, studentName: string, submissionLink: string): void => {
  const assessments = getAssessments();
  const updatedAssessments = assessments.map(a => {
    if (a.id === assessmentId) {
      const results = a.studentResults || [];
      const existingIndex = results.findIndex(r => r.studentId === studentId);
      
      const newResult: AssessmentResult = {
        studentId,
        studentName,
        score: existingIndex >= 0 ? results[existingIndex].score : 0,
        totalMarks: existingIndex >= 0 ? results[existingIndex].totalMarks : 100,
        submissionLink,
        submittedAt: new Date().toISOString(),
        status: 'SUBMITTED'
      };

      if (existingIndex >= 0) {
        results[existingIndex] = newResult;
      } else {
        results.push(newResult);
      }
      
      return { ...a, studentResults: results };
    }
    return a;
  });

  saveAssessments(updatedAssessments);
  
  addNotification({
    studentId,
    studentName,
    message: `submitted response for ${assessments.find(a => a.id === assessmentId)?.title}`,
    type: 'SUBMISSION'
  });
};

export const submitQuizResult = (assessmentId: string, studentId: string, studentName: string, score: number, totalQuestions: number): void => {
  const assessments = getAssessments();
  const updatedAssessments = assessments.map(a => {
    if (a.id === assessmentId) {
      const results = a.studentResults || [];
      const existingIndex = results.findIndex(r => r.studentId === studentId);
      
      const newResult: AssessmentResult = {
        studentId,
        studentName,
        score,
        totalMarks: totalQuestions,
        submittedAt: new Date().toISOString(),
        status: 'GRADED'
      };

      if (existingIndex >= 0) {
        results[existingIndex] = newResult;
      } else {
        results.push(newResult);
      }
      
      return { ...a, studentResults: results };
    }
    return a;
  });

  saveAssessments(updatedAssessments);
  
  addNotification({
    studentId,
    studentName,
    message: `completed quiz: ${assessments.find(a => a.id === assessmentId)?.title}`,
    type: 'SUBMISSION'
  });
};
