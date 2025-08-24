const express = require('express');
const multer = require('multer');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const auth = require('../middleware/auth');
const User = require('../models/User');
const { uploadFile, deleteFile } = require('../utils/storage');

const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || 
        file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Upload resume page
router.get('/upload', auth, (req, res) => {
  res.render('resume/upload', { error: null, success: null });
});

// Handle resume upload
router.post('/upload', auth, upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.render('resume/upload', { 
        error: 'Please select a file to upload', 
        success: null 
      });
    }

    let extractedText = '';
    const fileBuffer = req.file.buffer;

    if (req.file.mimetype === 'application/pdf') {
      const data = await pdfParse(fileBuffer);
      extractedText = data.text;
    } else if (req.file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      // For DOCX, we need to save temporarily
      const tempPath = path.join('/tmp', req.file.originalname);
      await fs.writeFile(tempPath, fileBuffer);
      const result = await mammoth.extractRawText({ path: tempPath });
      extractedText = result.value;
      await fs.unlink(tempPath); // Clean up temp file
    }
    
    // Generate a unique filename for Cloud Storage
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const filename = `resumes/${req.user._id}/${uniqueSuffix}-${req.file.originalname}`;
    
    // Upload to Google Cloud Storage
    try {
      const publicUrl = await uploadFile({
        ...req.file,
        filename: filename
      });

      // Save resume info to user
      await User.findByIdAndUpdate(req.user._id, {
        $push: {
          resumes: {
            filename: filename,
            originalName: req.file.originalname,
            extractedText: extractedText,
            url: publicUrl
          }
        }
      });
    } catch (uploadError) {
      console.error('Cloud Storage upload error:', uploadError);
      throw new Error('Failed to upload file to cloud storage');
    }

    res.render('resume/upload', { 
      error: null, 
      success: 'Resume uploaded and processed successfully!' 
    });
  } catch (error) {
    console.error('Resume upload error:', error);
    res.render('resume/upload', { 
      error: 'Failed to process resume. Please try again.', 
      success: null 
    });
  }
});

// View resumes
router.get('/view', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.render('resume/view', { resumes: user.resumes });
  } catch (error) {
    res.render('resume/view', { resumes: [] });
  }
});

module.exports = router;