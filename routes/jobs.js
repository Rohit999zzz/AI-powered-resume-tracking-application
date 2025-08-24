const express = require('express');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const JobApplication = require('../models/JobApplication');
const User = require('../models/User');
const { analyzeResumeMatch } = require('../utils/geminiAI');

const router = express.Router();

// Add job page
router.get('/add', auth, async (req, res) => {
  const user = await User.findById(req.user._id);
  const resumes = (user && user.resumes) ? user.resumes : [];
  res.render('jobs/add', { 
    error: null, 
    success: null,
    resumes,
    selectedResumeId: resumes.length ? String(resumes[resumes.length - 1]._id) : null,
    analysis: null
  });
});

// Handle job application
router.post('/add', auth, [
  body('companyName').trim().isLength({ min: 1 }).withMessage('Company name is required'),
  body('jobTitle').trim().isLength({ min: 1 }).withMessage('Job title is required'),
  body('jobDescription').trim().isLength({ min: 10 }).withMessage('Job description must be at least 10 characters'),
  body('resumeId').optional().isString(),
  body('followUpDate').optional().isISO8601().withMessage('Invalid follow-up date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const userForErrors = await User.findById(req.user._id);
      return res.render('jobs/add', { 
        error: errors.array()[0].msg, 
        success: null,
        resumes: userForErrors ? userForErrors.resumes : [],
        selectedResumeId: req.body.resumeId || null,
        analysis: null
      });
    }

    const { companyName, jobTitle, jobDescription, followUpDate, notes, resumeId } = req.body;

    const user = await User.findById(req.user._id);
    if (!user.resumes || user.resumes.length === 0) {
      return res.render('jobs/add', { 
        error: 'Please upload a resume first', 
        success: null,
        resumes: [],
        selectedResumeId: null,
        analysis: null
      });
    }

    let chosenResume = null;
    if (resumeId) {
      chosenResume = user.resumes.find(r => String(r._id) === String(resumeId));
      if (!chosenResume) {
        return res.render('jobs/add', {
          error: 'Invalid resume selection',
          success: null,
          resumes: user.resumes,
          selectedResumeId: resumeId,
          analysis: null
        });
      }
    } else {
      chosenResume = user.resumes[user.resumes.length - 1];
    }

    // Analyze resume match using AI
    const analysis = await analyzeResumeMatch(chosenResume.extractedText, jobDescription);

    const jobApplication = new JobApplication({
      userId: req.user._id,
      companyName,
      jobTitle,
      jobDescription,
      followUpDate: followUpDate || null,
      notes: notes || '',
      matchScore: analysis.matchScore,
      missingKeywords: analysis.missingKeywords,
      suggestions: analysis.suggestions
    });

    await jobApplication.save();

    const userForRender = await User.findById(req.user._id);
    res.render('jobs/add', { 
      error: null, 
      success: 'Job application added successfully!',
      analysis: analysis,
      resumes: userForRender ? userForRender.resumes : [],
      selectedResumeId: chosenResume ? String(chosenResume._id) : null
    });
  } catch (error) {
    console.error('Job application error:', error);
    const userForErrors = await User.findById(req.user._id);
    res.render('jobs/add', { 
      error: 'Failed to add job application. Please try again.', 
      success: null,
      resumes: userForErrors ? userForErrors.resumes : [],
      selectedResumeId: req.body.resumeId || null,
      analysis: null
    });
  }
});

// View all jobs
router.get('/', auth, async (req, res) => {
  try {
    const jobs = await JobApplication.find({ userId: req.user._id })
      .sort({ applicationDate: -1 });
    
    res.render('jobs/list', { jobs });
  } catch (error) {
    res.render('jobs/list', { jobs: [] });
  }
});

// View job details
router.get('/:id', auth, async (req, res) => {
  try {
    const job = await JobApplication.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });
    
    if (!job) {
      return res.redirect('/jobs');
    }
    
    res.render('jobs/detail', { job });
  } catch (error) {
    res.redirect('/jobs');
  }
});

// Update job status
router.post('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    await JobApplication.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { status }
    );
    res.redirect(`/jobs/${req.params.id}`);
  } catch (error) {
    res.redirect('/jobs');
  }
});

// Edit job application page
router.get('/:id/edit', auth, async (req, res) => {
  try {
    const job = await JobApplication.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });
    
    if (!job) {
      return res.redirect('/jobs');
    }

    const user = await User.findById(req.user._id);
    const resumes = (user && user.resumes) ? user.resumes : [];
    
    res.render('jobs/edit', { 
      job,
      error: null, 
      success: null,
      resumes,
      selectedResumeId: resumes.length ? String(resumes[resumes.length - 1]._id) : null
    });
  } catch (error) {
    res.redirect('/jobs');
  }
});

// Update job application
router.post('/:id/edit', auth, [
  body('companyName').trim().isLength({ min: 1 }).withMessage('Company name is required'),
  body('jobTitle').trim().isLength({ min: 1 }).withMessage('Job title is required'),
  body('jobDescription').trim().isLength({ min: 10 }).withMessage('Job description must be at least 10 characters'),
  body('resumeId').optional().isString(),
  body('followUpDate').optional().isISO8601().withMessage('Invalid follow-up date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const job = await JobApplication.findOne({ 
        _id: req.params.id, 
        userId: req.user._id 
      });
      const user = await User.findById(req.user._id);
      const resumes = (user && user.resumes) ? user.resumes : [];
      
      return res.render('jobs/edit', { 
        job,
        error: errors.array()[0].msg, 
        success: null,
        resumes,
        selectedResumeId: req.body.resumeId || null
      });
    }

    const { companyName, jobTitle, jobDescription, followUpDate, notes, resumeId, status } = req.body;

    const user = await User.findById(req.user._id);
    if (!user.resumes || user.resumes.length === 0) {
      const job = await JobApplication.findOne({ 
        _id: req.params.id, 
        userId: req.user._id 
      });
      return res.render('jobs/edit', { 
        job,
        error: 'Please upload a resume first', 
        success: null,
        resumes: [],
        selectedResumeId: null
      });
    }

    let chosenResume = null;
    if (resumeId) {
      chosenResume = user.resumes.find(r => String(r._id) === String(resumeId));
      if (!chosenResume) {
        const job = await JobApplication.findOne({ 
          _id: req.params.id, 
          userId: req.user._id 
        });
        return res.render('jobs/edit', {
          job,
          error: 'Invalid resume selection',
          success: null,
          resumes: user.resumes,
          selectedResumeId: resumeId
        });
      }
    } else {
      chosenResume = user.resumes[user.resumes.length - 1];
    }

    // Analyze resume match using AI
    const analysis = await analyzeResumeMatch(chosenResume.extractedText, jobDescription);

    await JobApplication.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        companyName,
        jobTitle,
        jobDescription,
        followUpDate: followUpDate || null,
        notes: notes || '',
        status: status || 'Applied',
        matchScore: analysis.matchScore,
        missingKeywords: analysis.missingKeywords,
        suggestions: analysis.suggestions
      }
    );

    res.redirect(`/jobs/${req.params.id}`);
  } catch (error) {
    console.error('Job update error:', error);
    const job = await JobApplication.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });
    const user = await User.findById(req.user._id);
    const resumes = (user && user.resumes) ? user.resumes : [];
    
    res.render('jobs/edit', { 
      job,
      error: 'Failed to update job application. Please try again.', 
      success: null,
      resumes,
      selectedResumeId: req.body.resumeId || null
    });
  }
});

// Delete job application
router.post('/:id/delete', auth, async (req, res) => {
  try {
    await JobApplication.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.user._id 
    });
    res.redirect('/jobs');
  } catch (error) {
    res.redirect('/jobs');
  }
});

module.exports = router;