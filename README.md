# AI Resume Tracker

A modern, AI-powered resume recommendation and job tracking web application. Built with Node.js, Express, MongoDB Atlas, Google Cloud Storage, and Gemini AI.

## Features
- User authentication and dashboard
- Resume upload and parsing (PDF/DOCX)
- AI-powered resume/job match analysis (Gemini AI)
- Job application tracking and statistics
- Glassmorphism dashboard UI
- File uploads stored in Google Cloud Storage
- Deployed on Google Cloud Run

## Getting Started

### Prerequisites
- Node.js 18+
- npm
- MongoDB Atlas account
- Google Cloud account (for Cloud Storage and Cloud Run)

### Local Development
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/your-repo-name.git
   cd your-repo-name
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB URI, Google Cloud info, Gemini API key, etc.
   ```
4. Start the app:
   ```bash
   npm run dev
   # or
   npm start
   ```
5. Visit [http://localhost:3000](http://localhost:3000)

### Docker
Build and run with Docker:
```bash
docker build -t resume-tracker .
docker run -p 8080:8080 --env-file .env resume-tracker
```

### Deployment (Google Cloud Run)
1. Install [Google Cloud SDK](https://cloud.google.com/sdk/docs/install)
2. Authenticate and set your project:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_PROJECT_ID
   ```
3. Deploy:
   ```bash
   gcloud run deploy resume-tracker \
     --source . \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --set-env-vars="MONGODB_URI=your_mongodb_uri,SESSION_SECRET=your_secret,GEMINI_API_KEY=your_gemini_key,GOOGLE_CLOUD_PROJECT_ID=your_project_id,GOOGLE_CLOUD_BUCKET_NAME=your_bucket_name"
   ```

## Environment Variables
- `MONGODB_URI` - MongoDB Atlas connection string
- `SESSION_SECRET` - Session secret for authentication
- `GEMINI_API_KEY` - Gemini AI API key
- `GOOGLE_CLOUD_PROJECT_ID` - Google Cloud project ID
- `GOOGLE_CLOUD_BUCKET_NAME` - Google Cloud Storage bucket name

## License
MIT
