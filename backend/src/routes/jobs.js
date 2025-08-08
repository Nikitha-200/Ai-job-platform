import express from 'express';
import Job from '../models/Job.js';
import Candidate from '../models/Candidate.js';
import { calculateATSScore } from '../utils/resumeParser.js';

const router = express.Router();

// Create a new job posting
router.post('/', async (req, res) => {
  try {
    const job = new Job(req.body);
    await job.save();
    res.status(201).json(job);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get all job postings with optional filtering
router.get('/', async (req, res) => {
  try {
    const { search, skills, type, experience } = req.query;
    const query = {};

    // Text search across multiple fields
    if (search) {
      query.$text = { $search: search };
    }

    // Filter by skills
    if (skills) {
      query.skills = { $all: skills.split(',') };
    }

    // Filter by job type
    if (type) {
      query.type = type;
    }

    // Filter by experience
    if (experience) {
      query.experience = experience;
    }

    const jobs = await Job.find(query)
      .sort({ postedDate: -1 })
      .populate({
        path: 'applications',
        select: 'name email skills status atsScore',
      });

    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get a specific job posting
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate({
        path: 'applications',
        select: 'name email skills status atsScore',
      });

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json(job);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a job posting
router.patch('/:id', async (req, res) => {
  try {
    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json(job);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete a job posting
router.delete('/:id', async (req, res) => {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Remove job reference from candidates' applications
    await Candidate.updateMany(
      { 'applications.job': req.params.id },
      { $pull: { applications: { job: req.params.id } } }
    );

    res.json({ message: 'Job deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get matching candidates for a job
router.get('/:id/matches', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Find candidates with matching skills
    const candidates = await Candidate.find({
      skills: { $in: job.skills },
    });

    // Calculate ATS score for each candidate
    const matchedCandidates = await Promise.all(
      candidates.map(async (candidate) => {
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
          candidate: {
            id: candidate._id,
            name: candidate.name,
            email: candidate.email,
            skills: candidate.skills,
            experience: candidate.experience,
          },
          scores: score,
        };
      })
    );

    // Sort candidates by total score
    matchedCandidates.sort((a, b) => b.scores.totalScore - a.scores.totalScore);

    res.json(matchedCandidates);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;