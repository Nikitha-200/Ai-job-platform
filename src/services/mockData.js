// Mock data for testing the application

export const mockJobs = [
  {
    id: '1',
    title: 'Senior React Developer',
    company: 'Tech Corp',
    location: 'Remote',
    type: 'full-time',
    experience: '5+ years',
    salary: '$120k - $150k',
    description: 'We are looking for an experienced React developer to join our team...',
    requirements: 'Strong experience with React, Redux, and modern JavaScript...',
    skills: ['React', 'Redux', 'TypeScript', 'Node.js'],
    postedDate: '2024-01-15',
  },
  {
    id: '2',
    title: 'Full Stack Developer',
    company: 'Innovation Labs',
    location: 'New York, NY',
    type: 'full-time',
    experience: '3+ years',
    salary: '$90k - $120k',
    description: 'Looking for a full stack developer with experience in MERN stack...',
    requirements: 'Experience with MongoDB, Express.js, React, and Node.js...',
    skills: ['MongoDB', 'Express.js', 'React', 'Node.js'],
    postedDate: '2024-01-16',
  },
];

export const mockCandidates = [
  {
    id: '1',
    name: 'Nikitha',
    email: 'nikitha132004@gmail.com',
    phone: '7286009524',
    skills: ['React', 'Node.js', 'MongoDB', 'Express.js'],
    experience: '1 year of full stack development experience...',
    score: 85,
    status: 'pending',
  },
  {
    id: '2',
    name: 'Rishitha',
    email: 'rishitha012@gmail.com.com',
    phone: '98-765-4321',
    skills: ['React', 'Redux', 'TypeScript', 'AWS'],
    experience: '1 year of frontend development experience...',
    score: 92,
    status: 'shortlisted',
  },
];

// Mock service functions
export const mockService = {
  // Job related functions
  getJobs: () => Promise.resolve(mockJobs),
  createJob: (job) => {
    const newJob = {
      ...job,
      id: String(mockJobs.length + 1),
      postedDate: new Date().toISOString().split('T')[0],
    };
    mockJobs.push(newJob);
    return Promise.resolve(newJob);
  },

  // Candidate related functions
  getCandidates: () => Promise.resolve(mockCandidates),
  createCandidate: (candidate) => {
    const newCandidate = {
      ...candidate,
      id: String(mockCandidates.length + 1),
      score: Math.floor(Math.random() * 30) + 70, // Random score between 70-100
      status: 'pending',
    };
    mockCandidates.push(newCandidate);
    return Promise.resolve(newCandidate);
  },
  updateCandidateStatus: (candidateId, status) => {
    const candidate = mockCandidates.find((c) => c.id === candidateId);
    if (candidate) {
      candidate.status = status;
      return Promise.resolve(candidate);
    }
    return Promise.reject(new Error('Candidate not found'));
  },
};