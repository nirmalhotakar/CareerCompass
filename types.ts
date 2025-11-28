
export enum UserRole {
  STUDENT = 'STUDENT',
  COORDINATOR = 'COORDINATOR'
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Skill {
  name: string;
  level: number; // 1-10
  verified: boolean;
}

export interface Project {
  title: string;
  description: string;
  technologies: string[];
}

export interface Certification {
  name: string;
  issuer: string;
  date: string;
  link?: string;
}

export interface Internship {
  title: string;
  company: string;
  duration: string; // e.g., "Summer 2023" or "3 Months"
  description: string;
  certificateLink?: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  password?: string; // New field for authentication
  batch: number; // Graduation Year
  department: string;
  cgpa: number;
  skills: Skill[];
  projects: Project[];
  certifications: Certification[];
  internships: Internship[];
  resumeLink?: string;
  linkedinLink?: string; // New field for LinkedIn URL
  placementReadiness: number; // 0-100
  notes: string;
}

export interface DashboardStats {
  totalStudents: number;
  avgReadiness: number;
  topSkill: string;
  placementRate: number;
}

export interface AiAdviceResponse {
  analysis: string;
  recommendedSkills: string[];
  mockInterviewQuestions: string[];
}

export interface AssessmentResult {
  studentId: string;
  studentName: string;
  score: number;
  totalMarks: number;
  submissionLink?: string;
  submittedAt?: string;
  status?: 'PENDING' | 'SUBMITTED' | 'GRADED';
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number; // index 0-3
}

export interface Assessment {
  id: string;
  title: string;
  description?: string;
  type: 'TEST' | 'ASSIGNMENT' | 'QUIZ'; // TEST = External Link, ASSIGNMENT = Submission, QUIZ = In-App
  link?: string; // URL to Google Form/Sheet or Resource (Optional for QUIZ)
  questions?: Question[]; // Only for QUIZ
  date: string;
  status: 'OPEN' | 'CLOSED' | 'GRADED';
  resultsLink?: string; // Optional external link
  studentResults?: AssessmentResult[]; // Detailed results
}

export interface Notification {
  id: string;
  studentId: string;
  studentName: string;
  message: string;
  type: 'SKILL_UPDATE' | 'PROFILE_UPDATE' | 'SYSTEM' | 'TEST_ASSIGNED' | 'TEST_RESULTS' | 'SUBMISSION';
  timestamp: number;
  read: boolean;
}
