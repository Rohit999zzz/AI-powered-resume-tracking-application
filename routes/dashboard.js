const express = require('express');
const auth = require('../middleware/auth');
const JobApplication = require('../models/JobApplication');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const jobs = await JobApplication.find({ userId: req.user._id });
    
    const stats = {
      totalApplications: jobs.length,
      interviews: jobs.filter(job => job.status === 'Interview').length,
      offers: jobs.filter(job => job.status === 'Offer').length,
      rejected: jobs.filter(job => job.status === 'Rejected').length,
      averageMatchScore: jobs.length > 0 
        ? Math.round(jobs.reduce((sum, job) => sum + (job.matchScore || 0), 0) / jobs.length)
        : 0
    };

    const recentJobs = jobs.slice(0, 5);
    const followUpDue = jobs.filter(job => 
      job.followUpDate && new Date(job.followUpDate) <= new Date()
    );

    // Build chart datasets
    const statusLabels = ['Applied', 'Interview', 'Offer', 'Rejected'];
    const statusCounts = statusLabels.map(s => jobs.filter(j => j.status === s).length);

    // Applications per month (based on applicationDate)
    const applicationsByMonthMap = new Map();
    for (const job of jobs) {
      const d = new Date(job.applicationDate || job.createdAt || Date.now());
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
      applicationsByMonthMap.set(key, (applicationsByMonthMap.get(key) || 0) + 1);
    }
    const monthKeys = Array.from(applicationsByMonthMap.keys()).sort();
    const monthlyCounts = monthKeys.map(k => applicationsByMonthMap.get(k));
    const monthlyLabels = monthKeys.map(k => {
      const [y, m] = k.split('-').map(Number);
      return new Date(y, m - 1, 1).toLocaleString(undefined, { month: 'short', year: 'numeric' });
    });

    // Match score distribution bins: 0-19, 20-39, 40-59, 60-79, 80-100
    const scoreBinEdges = [0, 20, 40, 60, 80, 101];
    const scoreBinLabels = ['0-19', '20-39', '40-59', '60-79', '80-100'];
    const scoreBinCounts = [0, 0, 0, 0, 0];
    for (const job of jobs) {
      const s = typeof job.matchScore === 'number' ? job.matchScore : 0;
      for (let i = 0; i < scoreBinEdges.length - 1; i++) {
        if (s >= scoreBinEdges[i] && s < scoreBinEdges[i + 1]) {
          scoreBinCounts[i] += 1;
          break;
        }
      }
    }

    const chartData = {
      status: { labels: statusLabels, counts: statusCounts },
      monthly: { labels: monthlyLabels, counts: monthlyCounts },
      scoreBins: { labels: scoreBinLabels, counts: scoreBinCounts }
    };

    res.render('dashboard/index', { 
      stats, 
      recentJobs, 
      followUpDue,
      chartData
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('dashboard/index', { 
      stats: { totalApplications: 0, interviews: 0, offers: 0, rejected: 0, averageMatchScore: 0 }, 
      recentJobs: [], 
      followUpDue: [],
      chartData: { status: { labels: [], counts: [] }, monthly: { labels: [], counts: [] }, scoreBins: { labels: [], counts: [] } }
    });
  }
});

module.exports = router;