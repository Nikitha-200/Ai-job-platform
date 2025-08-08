import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  company: {
    type: String,
    required: true,
  },
  location: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    required: true,
    enum: ['full-time', 'part-time', 'contract', 'freelance'],
  },
  experience: {
    type: String,
    required: true,
  },
  salary: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  requirements: {
    type: String,
    required: true,
  },
  skills: [{
    type: String,
    required: true,
  }],
  postedDate: {
    type: Date,
    default: Date.now,
  },
  // For tracking applications
  applications: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
  }],
});

// Create text indexes for search functionality
jobSchema.index({
  title: 'text',
  description: 'text',
  requirements: 'text',
  skills: 'text',
});

const Job = mongoose.model('Job', jobSchema);

export default Job;