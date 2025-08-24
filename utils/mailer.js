const nodemailer = require('nodemailer');

let cachedTransporter = null;

function createTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS
  } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    console.warn('Mailer disabled: missing SMTP configuration in environment variables.');
    return null;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: String(SMTP_SECURE || '').toLowerCase() === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    },
    connectionTimeout: 10000, // 10s
    greetingTimeout: 10000,   // 10s
    socketTimeout: 20000,     // 20s
    pool: true,
    maxConnections: 2,
    maxMessages: 50,
    tls: {
      servername: SMTP_HOST
    }
  });

  cachedTransporter = transporter;
  return transporter;
}

async function sendMail({ to, subject, text, html }) {
  const fromAddress = process.env.FROM_EMAIL || 'no-reply@example.com';
  const transporter = createTransporter();
  if (!transporter) {
    console.warn(`Skipping email to ${to}: transporter not configured.`);
    return { skipped: true };
  }

  const info = await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text,
    html
  });

  return info;
}

module.exports = {
  sendMail
};


