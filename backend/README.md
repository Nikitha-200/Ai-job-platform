# AI Job Platform Backend

This is the backend server for the AI-powered job platform. It provides APIs for job posting management, candidate profiles, resume parsing, and AI-powered candidate-job matching.

## Features

- Resume parsing and ATS scoring
- Job posting management
- Candidate profile management
- AI-powered candidate-job matching
- Application tracking system
- PDF resume upload and processing

## Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose ODM
- Natural Language Processing (natural)
- PDF parsing (pdf-parse)

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn package manager

## Setup

1. Clone the repository and navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Update the `.env` file with your configuration:
- Set `MONGODB_URI` to your MongoDB connection string
- Adjust `PORT` if needed (default: 5000)

5. Create uploads directory:
```bash
mkdir uploads
```

6. Start the development server:
```bash
npm run dev
```

## API Endpoints

### Jobs

- `POST /api/jobs` - Create a new job posting
- `GET /api/jobs` - Get all job postings (with optional filters)
- `GET /api/jobs/:id` - Get a specific job posting
- `PATCH /api/jobs/:id` - Update a job posting
- `DELETE /api/jobs/:id` - Delete a job posting
- `GET /api/jobs/:id/matches` - Get matching candidates for a job

### Candidates

- `POST /api/candidates` - Create a new candidate profile with resume
- `GET /api/candidates` - Get all candidates (with optional filters)
- `GET /api/candidates/:id` - Get a specific candidate
- `PATCH /api/candidates/:id` - Update candidate profile
- `POST /api/candidates/:id/apply/:jobId` - Apply for a job
- `PATCH /api/candidates/:id/applications/:jobId` - Update application status
- `GET /api/candidates/:id/matches` - Get matching jobs for a candidate

## File Upload

Resume upload endpoint accepts:
- File type: PDF only
- Max file size: 5MB
- Field name: 'resume'

## ATS Scoring

The ATS scoring system evaluates candidates based on:
- Skills match (40%)
- Experience match (30%)
- Education match (20%)
- Keyword relevance (10%)

## Error Handling

The API uses standard HTTP status codes:
- 200: Success
- 201: Created
- 400: Bad Request
- 404: Not Found
- 500: Server Error

## Development

1. Run in development mode:
```bash
npm run dev
```

2. Run in production mode:
```bash
npm start
```

## Project Structure

```
src/
├── index.js          # App entry point
├── models/           # Database models
├── routes/           # API routes
├── utils/            # Utility functions
└── uploads/          # Resume storage
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT