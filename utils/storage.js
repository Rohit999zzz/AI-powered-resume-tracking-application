const { Storage } = require('@google-cloud/storage');
const path = require('path');

// Function to initialize storage
function initializeStorage() {
    // Validate required environment variables
    const requiredEnvVars = {
        'GOOGLE_CLOUD_PROJECT_ID': process.env.GOOGLE_CLOUD_PROJECT_ID,
        'GOOGLE_CLOUD_BUCKET_NAME': process.env.GOOGLE_CLOUD_BUCKET_NAME
    };

    const missingVars = Object.entries(requiredEnvVars)
        .filter(([, value]) => !value)
        .map(([name]) => name);

    if (missingVars.length > 0) {
        throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
    }

    // Create storage client
    const storage = new Storage({
        projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
        // When running in Cloud Run, we use the built-in credentials
        ...(process.env.NODE_ENV === 'production' 
            ? {} 
            : { keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS }
        )
    });

    return storage.bucket(process.env.GOOGLE_CLOUD_BUCKET_NAME);
}

// Initialize bucket with error handling
let bucket;
try {
    bucket = initializeStorage();
    console.log(`Successfully initialized Cloud Storage bucket: ${process.env.GOOGLE_CLOUD_BUCKET_NAME}`);
} catch (error) {
    console.error('Failed to initialize Cloud Storage:', error);
    throw error;
}

const uploadFile = async (file) => {
    try {
        const blob = bucket.file(file.filename);
        const blobStream = blob.createWriteStream({
            resumable: false,
            metadata: {
                contentType: file.mimetype
            }
        });

        return new Promise((resolve, reject) => {
            blobStream.on('error', (err) => reject(err));
            blobStream.on('finish', () => {
                const publicUrl = `https://storage.googleapis.com/${bucket.name}/${blob.name}`;
                resolve(publicUrl);
            });
            blobStream.end(file.buffer);
        });
    } catch (error) {
        throw new Error(`Could not upload file: ${error.message}`);
    }
};

const deleteFile = async (filename) => {
    try {
        await bucket.file(filename).delete();
    } catch (error) {
        throw new Error(`Could not delete file: ${error.message}`);
    }
};

module.exports = {
    uploadFile,
    deleteFile
};
