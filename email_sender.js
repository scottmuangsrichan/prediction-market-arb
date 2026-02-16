const nodemailer = require('nodemailer');
const fs = require('fs');

async function sendTestEmail() {
  try {
    const creds = JSON.parse(fs.readFileSync('email-creds.json', 'utf8'));

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587, // Try 587 (STARTTLS) instead of 465
      secure: false, // false for 587
      auth: {
        user: creds.user,
        pass: creds.pass
      }
    });

    console.log(`Attempting to send email from ${creds.user} to scott@modernphase.io...`);

    const info = await transporter.sendMail({
      from: `"Larry (OpenClaw)" <${creds.user}>`,
      to: 'sean.knight@theyakgroup.com',
      subject: 'Lobster Check 🦞',
      text: 'hey look I’m wearing the lobster. Scotty made me woo hoo.',
    });

    console.log('Message sent: %s', info.messageId);
  } catch (error) {
    console.error('Error sending email:', error.message);
    if (error.code === 'EAUTH') {
        console.error('Auth failed! You may need to generate an "App Password" if 2FA is enabled, or allow "Less Secure Apps".');
    }
  }
}

sendTestEmail();
