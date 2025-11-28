
import { StudentProfile } from './types';

export const INITIAL_STUDENT: StudentProfile = {
  id: '1',
  name: 'Sweta K',
  password: '123', // Default password
  batch: 2023,
  department: 'Computer Science(AI & ML)',
  cgpa: 8.5,
  skills: [
    { name: 'React', level: 7, verified: true },
    { name: 'TypeScript', level: 6, verified: true },
    { name: 'Python', level: 8, verified: false },
  ],
  projects: [
    { 
      title: 'E-commerce API', 
      description: 'Built a RESTful API using Node.js for e-commerce work', 
      technologies: ['Node.js', 'Express', 'MongoDB'] 
    }
  ],
  certifications: [
    { name: 'AWS Certified Cloud Practitioner', issuer: 'Amazon Web Services', date: '2023-11-15' }
  ],
  internships: [
    {
      title: 'Frontend Intern',
      company: 'TechSolutions Inc',
      duration: '3 Months',
      description: 'Worked on the dashboard UI using React.'
    }
  ],
  resumeLink: 'https://linkedin.com/in/example',
  linkedinLink: 'https://www.linkedin.com/in/swetak',
  placementReadiness: 65,
  notes: 'Focusing on DSA and System Design.'
};

export const MOCK_BATCH_DATA: StudentProfile[] = [
  INITIAL_STUDENT,
  {
    id: '2',
    name: 'Sarah Lee',
    password: 'password123',
    batch: 2025,
    department: 'Computer Science',
    cgpa: 9.2,
    skills: [{ name: 'Java', level: 9, verified: true }, { name: 'Spring Boot', level: 8, verified: true }],
    projects: [],
    certifications: [],
    internships: [],
    resumeLink: '',
    linkedinLink: 'https://linkedin.com/in/sarahlee',
    placementReadiness: 88,
    notes: ''
  },
  {
    id: '3',
    name: 'Mike Chen',
    password: 'password123',
    batch: 2025,
    department: 'Information Tech',
    cgpa: 7.8,
    skills: [{ name: 'Python', level: 8, verified: true }, { name: 'Django', level: 7, verified: false }],
    projects: [],
    certifications: [],
    internships: [],
    resumeLink: '',
    linkedinLink: '',
    placementReadiness: 72,
    notes: ''
  },
  {
    id: '4',
    name: 'Emily Davis',
    password: 'password123',
    batch: 2025,
    department: 'Computer Science',
    cgpa: 6.9,
    skills: [{ name: 'HTML/CSS', level: 8, verified: true }],
    projects: [],
    certifications: [],
    internships: [],
    resumeLink: '',
    linkedinLink: '',
    placementReadiness: 45,
    notes: 'Needs intervention.'
  }
];
