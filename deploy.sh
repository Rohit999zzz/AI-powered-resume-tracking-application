#!/bin/bash

# Load environment variables from .env file
if [ -f .env ]; then
  export $(cat .env | grep -v '^#' | xargs)
fi

# Build and deploy to Cloud Run
gcloud run deploy resume-tracker \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars="MONGODB_URI=${MONGODB_URI},SESSION_SECRET=${SESSION_SECRET},GOOGLE_CLOUD_PROJECT_ID=${GOOGLE_CLOUD_PROJECT_ID},GOOGLE_CLOUD_BUCKET_NAME=${GOOGLE_CLOUD_BUCKET_NAME}"

# Get the service URL
gcloud run services describe resume-tracker --platform managed --region us-central1 --format 'value(status.url)'
