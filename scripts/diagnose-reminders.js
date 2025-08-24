require('dotenv').config();
const mongoose = require('mongoose');
const JobApplication = require('../models/JobApplication');
const User = require('../models/User');

(async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/resume-tracker';
    await mongoose.connect(uri);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const apps = await JobApplication.find({
      followUpDate: { $lte: now, $ne: null },
      $or: [
        { lastReminderSentAt: null },
        { lastReminderSentAt: { $lt: startOfToday } }
      ]
    }).lean();

    console.log('Due applications:', apps.length);
    if (apps.length) {
      const userIds = [...new Set(apps.map(a => String(a.userId)))];
      const users = await User.find({ _id: { $in: userIds } }).lean();
      const userMap = new Map(users.map(u => [String(u._id), u]));
      const rows = apps.map(a => {
        const u = userMap.get(String(a.userId));
        return {
          jobId: String(a._id),
          company: a.companyName,
          title: a.jobTitle,
          followUpDate: a.followUpDate,
          lastReminderSentAt: a.lastReminderSentAt || null,
          recipient: u ? u.email : null
        };
      });
      console.log(JSON.stringify(rows, null, 2));
    }
  } catch (e) {
    console.error(e);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
})();


