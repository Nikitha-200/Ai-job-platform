import mongoose from 'mongoose';

const candidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  phone: {
    type: String,
    required: true,
  },
  skills: [{
    type: String,
    required: true,
  }],
  experience: {
    type: String,
    required: true,
  },
  resume: {
    filename: String,
    path: String,
    contentType: String,
    uploadDate: {
      type: Date,
      default: Date.now,
    },
  },
  // Parsed resume data
  parsedResume: {
    rawText: String,
    keywords: [String],
    education: [{
      degree: String,
      institution: String,
      year: String,
    }],
    workExperience: [{
      company: String,
      position: String,
      duration: String,
      description: String,
    }],
  },
  // ATS Scoring
  atsScore: {
    type: Number,
    default: 0,
  },
  skillsMatch: {
    type: Number,
    default: 0,
  },
  experienceMatch: {
    type: Number,
    default: 0,
  },
  educationMatch: {
    type: Number,
    default: 0,
  },
  // Application Status
  status: {
    type: String,
    enum: ['pending', 'shortlisted', 'interview', 'selected', 'rejected'],
    default: 'pending',
  },
  // Job Applications
  applications: [{
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['pending', 'shortlisted', 'interview', 'selected', 'rejected'],
      default: 'pending',
    },
    score: {
      type: Number,
      default: 0,
    },
  }],
}, {
  timestamps: true,
});

// Create text indexes for search functionality
candidateSchema.index({
  name: 'text',
  skills: 'text',
  experience: 'text',
  'parsedResume.rawText': 'text',
});

const Candidate = mongoose.model('Candidate', candidateSchema);

export default Candidate;