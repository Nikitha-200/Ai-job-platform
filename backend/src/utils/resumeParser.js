import pdfParse from 'pdf-parse';
import natural from 'natural';
import fs from 'fs/promises';

// Initialize NLP tools
const tokenizer = new natural.WordTokenizer();
const TfIdf = natural.TfIdf;

// Common education keywords
const educationKeywords = ['bachelor', 'master', 'phd', 'degree', 'university', 'college', 'certification'];

// Common work experience keywords
const experienceKeywords = ['experience', 'work', 'job', 'position', 'company', 'role', 'years'];

export async function parseResume(filePath) {
  try {
    const dataBuffer = await fs.readFile(filePath);
    const pdfData = await pdfParse(dataBuffer);
    const text = pdfData.text;

    // Tokenize the text
    const tokens = tokenizer.tokenize(text.toLowerCase());

    // Extract education information
    const education = extractEducation(text);

    // Extract work experience
    const workExperience = extractWorkExperience(text);

    // Extract keywords using TF-IDF
    const keywords = extractKeywords(text);

    return {
      rawText: text,
      keywords,
      education,
      workExperience,
    };
  } catch (error) {
    console.error('Error parsing resume:', error);
    throw error;
  }
}

function extractEducation(text) {
  // Simple education extraction logic
  // This can be enhanced with more sophisticated NLP or regex patterns
  const education = [];
  const lines = text.split('\n');

  let inEducationSection = false;
  let currentEducation = {};

  lines.forEach(line => {
    const lowerLine = line.toLowerCase();
    
    // Check if this line indicates an education section
    if (educationKeywords.some(keyword => lowerLine.includes(keyword))) {
      inEducationSection = true;
      
      if (Object.keys(currentEducation).length > 0) {
        education.push({ ...currentEducation });
        currentEducation = {};
      }

      // Try to extract degree and institution
      const degreeMatch = line.match(/([A-Za-z]+\s)?degree|bachelor|master|phd/i);
      const institutionMatch = line.match(/(?:at|from)\s+([A-Za-z\s]+)/i);
      const yearMatch = line.match(/(19|20)\d{2}/);

      if (degreeMatch) currentEducation.degree = degreeMatch[0].trim();
      if (institutionMatch) currentEducation.institution = institutionMatch[1].trim();
      if (yearMatch) currentEducation.year = yearMatch[0];
    }
  });

  // Add the last education entry if exists
  if (Object.keys(currentEducation).length > 0) {
    education.push(currentEducation);
  }

  return education;
}

function extractWorkExperience(text) {
  const experience = [];
  const lines = text.split('\n');

  let currentExperience = {};
  let inExperienceSection = false;

  lines.forEach(line => {
    const lowerLine = line.toLowerCase();

    // Check if this line indicates a work experience section
    if (experienceKeywords.some(keyword => lowerLine.includes(keyword))) {
      inExperienceSection = true;

      if (Object.keys(currentExperience).length > 0) {
        experience.push({ ...currentExperience });
        currentExperience = {};
      }

      // Try to extract company and position
      const companyMatch = line.match(/(?:at|with)\s+([A-Za-z\s]+)/i);
      const positionMatch = line.match(/([A-Za-z]+\s)?engineer|developer|manager|consultant/i);
      const durationMatch = line.match(/(\d+)\s*(?:year|yr|month|mo)/i);

      if (companyMatch) currentExperience.company = companyMatch[1].trim();
      if (positionMatch) currentExperience.position = positionMatch[0].trim();
      if (durationMatch) currentExperience.duration = durationMatch[0];
      currentExperience.description = line.trim();
    } else if (inExperienceSection && line.trim()) {
      // Add description to current experience
      currentExperience.description = (currentExperience.description || '') + ' ' + line.trim();
    }
  });

  // Add the last experience entry if exists
  if (Object.keys(currentExperience).length > 0) {
    experience.push(currentExperience);
  }

  return experience;
}

function extractKeywords(text) {
  const tfidf = new TfIdf();
  
  // Add the document
  tfidf.addDocument(text);
  
  // Extract top keywords
  const keywords = [];
  tfidf.listTerms(0 /* document index */).forEach(item => {
    if (item.term.length > 2) { // Filter out short terms
      keywords.push(item.term);
    }
  });

  return keywords.slice(0, 20); // Return top 20 keywords
}

export function calculateATSScore(parsedResume, jobRequirements) {
  let score = 0;
  const maxScore = 100;

  // Calculate skills match (40% of total score)
  const skillsMatch = calculateSkillsMatch(parsedResume.keywords, jobRequirements.skills);
  score += skillsMatch * 0.4;

  // Calculate experience match (30% of total score)
  const experienceMatch = calculateExperienceMatch(parsedResume.workExperience, jobRequirements.experience);
  score += experienceMatch * 0.3;

  // Calculate education match (20% of total score)
  const educationMatch = calculateEducationMatch(parsedResume.education, jobRequirements.education);
  score += educationMatch * 0.2;

  // Calculate keyword relevance (10% of total score)
  const keywordMatch = calculateKeywordRelevance(parsedResume.rawText, jobRequirements.description);
  score += keywordMatch * 0.1;

  return {
    totalScore: Math.round(score),
    skillsMatch: Math.round(skillsMatch),
    experienceMatch: Math.round(experienceMatch),
    educationMatch: Math.round(educationMatch),
    keywordMatch: Math.round(keywordMatch),
  };
}

function calculateSkillsMatch(candidateSkills, requiredSkills) {
  if (!requiredSkills || requiredSkills.length === 0) return 0;
  
  const matchedSkills = requiredSkills.filter(skill =>
    candidateSkills.some(candidateSkill =>
      candidateSkill.toLowerCase().includes(skill.toLowerCase())
    )
  );

  return (matchedSkills.length / requiredSkills.length) * 100;
}

function calculateExperienceMatch(candidateExperience, requiredExperience) {
  if (!candidateExperience || candidateExperience.length === 0) return 0;
  
  // Simple matching based on years of experience
  const totalYears = candidateExperience.reduce((total, exp) => {
    const years = parseInt(exp.duration) || 0;
    return total + years;
  }, 0);

  const requiredYears = parseInt(requiredExperience) || 0;
  
  if (totalYears >= requiredYears) return 100;
  return (totalYears / requiredYears) * 100;
}

function calculateEducationMatch(candidateEducation, requiredEducation) {
  if (!candidateEducation || candidateEducation.length === 0) return 0;
  
  // Simple matching based on degree level
  const educationLevels = {
    'phd': 4,
    'master': 3,
    'bachelor': 2,
    'associate': 1,
  };

  const candidateLevel = Math.max(
    ...candidateEducation.map(edu =>
      Object.entries(educationLevels).reduce((highest, [level, score]) =>
        edu.degree.toLowerCase().includes(level) ? score : highest, 0
      )
    )
  );

  const requiredLevel = Object.entries(educationLevels).reduce((highest, [level, score]) =>
    requiredEducation.toLowerCase().includes(level) ? score : highest, 0
  );

  if (candidateLevel >= requiredLevel) return 100;
  return (candidateLevel / requiredLevel) * 100;
}

function calculateKeywordRelevance(candidateText, jobDescription) {
  if (!candidateText || !jobDescription) return 0;

  const tfidf = new TfIdf();
  
  // Add the job description and candidate text as documents
  tfidf.addDocument(jobDescription);
  tfidf.addDocument(candidateText);

  // Calculate similarity score
  let similarity = 0;
  let totalTerms = 0;

  tfidf.listTerms(0 /* job description */).forEach(term => {
    const jobScore = tfidf.tfidf(term.term, 0);
    const candidateScore = tfidf.tfidf(term.term, 1);
    similarity += Math.min(jobScore, candidateScore);
    totalTerms += 1;
  });

  return totalTerms > 0 ? (similarity / totalTerms) * 100 : 0;
}