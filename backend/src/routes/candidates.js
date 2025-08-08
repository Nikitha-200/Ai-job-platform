import express from 'express';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Candidate from '../models/Candidate.js';
import Job from '../models/Job.js';
import { parseResume, calculateATSScore } from '../utils/resumeParser.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configure multer for resume upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = join(__dirname, '../../uploads');
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Create a new candidate profile with resume
router.post('/', upload.single('resume'), async (req, res) => {
  try {
    const candidateData = JSON.parse(req.body.candidateData);
    
    // Handle resume file
    if (req.file) {
      candidateData.resume = {
        filename: req.file.filename,
        path: req.file.path,
        contentType: req.file.mimetype,
      };

      // Parse resume
      const parsedResume = await parseResume(req.file.path);
      candidateData.parsedResume = parsedResume;
    }

    const candidate = new Candidate(candidateData);
    await candidate.save();

    res.status(201).json(candidate);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get all candidates with optional filtering
router.get('/', async (req, res) => {
  try {
    const { search, skills, status } = req.query;
    const query = {};

    if (search) {
      query.$text = { $search: search };
    }

    if (skills) {
      query.skills = { $all: skills.split(',') };
    }

    if (status) {
      query.status = status;
    }

    const candidates = await Candidate.find(query)
      .select('-parsedResume.rawText')
      .populate({
        path: 'applications.job',
        select: 'title company',
      });

    res.json(candidates);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get a specific candidate
router.get('/:id', async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id)
      .populate({
        path: 'applications.job',
        select: 'title company location type',
      });

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    res.json(candidate);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update candidate profile
router.patch('/:id', upload.single('resume'), async (req, res) => {
  try {
    const updates = req.file ? 
      { ...JSON.parse(req.body.candidateData), 
        resume: {
          filename: req.file.filename,
          path: req.file.path,
          contentType: req.file.mimetype,
        }
      } : 
      req.body;

    // If new resume uploaded, parse it
    if (req.file) {
      const parsedResume = await parseResume(req.file.path);
      updates.parsedResume = parsedResume;
    }

    const candidate = await Candidate.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    res.json(candidate);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Apply for a job
router.post('/:id/apply/:jobId', async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id);
    const job = await Job.findById(req.params.jobId);

    if (!candidate || !job) {
      return res.status(404).json({ 
        message: !candidate ? 'Candidate not found' : 'Job not found' 
      });
    }

    // Check if already applied
    const alreadyApplied = candidate.applications.some(
      app => app.job.toString() === req.params.jobId
    );

    if (alreadyApplied) {
      return res.status(400).json({ message: 'Already applied to this job' });
    }

    // Calculate ATS score
    const score = calculateATSScore(
      candidate.parsedResume,
      {
        skills: job.skills,
        experience: job.experience,
        education: job.requirements,
        description: job.description,
      }
    );

    // Add application to candidate
    candidate.applications.push({
      job: job._id,
      status: 'pending',
      score: score.totalScore,
    });

    // Update candidate's ATS scores
    candidate.atsScore = score.totalScore;
    candidate.skillsMatch = score.skillsMatch;
    candidate.experienceMatch = score.experienceMatch;
    candidate.educationMatch = score.educationMatch;

    await candidate.save();

    // Add candidate to job's applications
    job.applications.push(candidate._id);
    await job.save();

    res.json({
      message: 'Application submitted successfully',
      application: {
        job: job._id,
        status: 'pending',
        score: score,
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update application status
router.patch('/:id/applications/:jobId', async (req, res) => {
  try {
    const { status } = req.body;
    const candidate = await Candidate.findById(req.params.id);

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    // Update application status
    const application = candidate.applications.find(
      app => app.job.toString() === req.params.jobId
    );

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    application.status = status;
    await candidate.save();

    res.json({
      message: 'Application status updated successfully',
      application
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get matching jobs for a candidate
router.get('/:id/matches', async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    // Find jobs with matching skills
    const jobs = await Job.find({
      skills: { $in: candidate.skills },
    });

    // Calculate match score for each job
    const matchedJobs = jobs.map(job => {
      const score = calculateATSScore(
        candidate.parsedResume,
        {
          skills: job.skills,
          experience: job.experience,
          education: job.requirements,
          description: job.description,
        }
      );

      return {
        job: {
          id: job._id,
          title: job.title,
          company: job.company,
          location: job.location,
          type: job.type,
          skills: job.skills,
        },
        scores: score,
      };
    });

    // Sort jobs by match score
    matchedJobs.sort((a, b) => b.scores.totalScore - a.scores.totalScore);

    res.json(matchedJobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;