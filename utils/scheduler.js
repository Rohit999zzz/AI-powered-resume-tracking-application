const schedule = require('node-schedule');
const JobApplication = require('../models/JobApplication');
const User = require('../models/User');
const { sendMail } = require('./mailer');

function formatDate(date) {
  try {
    return new Date(date).toLocaleDateString();
  } catch (_) {
    return String(date);
  }
}

async function sendFollowUpReminders() {
  const now = new Date();
  // Find applications with followUpDate due now or earlier, and not reminded today
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const dueApplications = await JobApplication.find({
    followUpDate: { $lte: now, $ne: null },
    $or: [
      { lastReminderSentAt: null },
      { lastReminderSentAt: { $lt: startOfToday } }
    ]
  }).lean();

  if (!dueApplications.length) return 0;

  const userIds = [...new Set(dueApplications.map(a => String(a.userId)))];
  const users = await User.find({ _id: { $in: userIds } }).lean();
  const userMap = new Map(users.map(u => [String(u._id), u]));

  let sentCount = 0;

  for (const app of dueApplications) {
    const user = userMap.get(String(app.userId));
    if (!user || !user.email) continue;

    const subject = `Follow-up reminder: ${app.companyName} - ${app.jobTitle}`;
    const followUpDateText = formatDate(app.followUpDate);
    const html = `
      <p>Hi ${user.name || 'there'},</p>
      <p>This is a reminder to follow up on your application:</p>
      <ul>
        <li><strong>Company</strong>: ${app.companyName}</li>
        <li><strong>Position</strong>: ${app.jobTitle}</li>
        <li><strong>Follow-up date</strong>: ${followUpDateText}</li>
        <li><strong>Status</strong>: ${app.status}</li>
      </ul>
      <p>Notes: ${app.notes || '-'}</p>
      <p>Good luck!</p>
    `;

    try {
      const info = await sendMail({ to: user.email, subject, html, text: `Reminder to follow up on ${app.companyName} - ${app.jobTitle} (due ${followUpDateText}).` });
      // Mark as reminded
      await JobApplication.updateOne({ _id: app._id }, { $set: { lastReminderSentAt: new Date() } });
      if (!info || info.skipped) continue;
      sentCount += 1;
    } catch (err) {
      // Log and continue
      console.error('Failed to send reminder email:', err.message);
    }
  }

  return sentCount;
}

function startSchedulers() {
  // Run daily at 9 AM server time
  const rule = new schedule.RecurrenceRule();
  rule.hour = 9;
  rule.minute = 0;
  rule.tz = process.env.TZ || undefined; // allow TZ via env

  schedule.scheduleJob('daily-followup-reminders', rule, async () => {
    try {
      const count = await sendFollowUpReminders();
      console.log(`[Scheduler] Follow-up reminders processed. Emails sent: ${count}.`);
    } catch (err) {
      console.error('[Scheduler] Error sending follow-up reminders:', err.message);
    }
  });

  // Also run once on startup (non-blocking)
  sendFollowUpReminders()
    .then((count) => console.log(`[Scheduler] Startup run complete. Emails sent: ${count}.`))
    .catch((e) => console.error('[Scheduler] Startup run failed:', e.message));
}

module.exports = {
  startSchedulers,
  sendFollowUpReminders
};


