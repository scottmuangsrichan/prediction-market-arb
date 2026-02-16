const imaps = require('imap-simple');
const simpleParser = require('mailparser').simpleParser;
const sanitizeHtml = require('sanitize-html');
const fs = require('fs');

async function checkEmail() {
  try {
    const creds = JSON.parse(fs.readFileSync('email-creds.json', 'utf8'));

    const config = {
      imap: {
        user: creds.user,
        password: creds.pass,
        host: 'imap.gmail.com',
        port: 993,
        tls: true,
        tlsOptions: { rejectUnauthorized: false }, // Bypass for local dev environment
        authTimeout: 3000
      }
    };

    const connection = await imaps.connect(config);
    // Open the INBOX for unread emails
    await connection.openBox('INBOX');

    // Fetch last 10 messages
    const searchCriteria = ['ALL'];
    const fetchOptions = {
      bodies: ['HEADER', 'TEXT', ''],
      markSeen: false
    };

    // Search and grab the last 5
    let messages = await connection.search(searchCriteria, fetchOptions);
    messages = messages.slice(-5); // Get last 5

    if (messages.length === 0) {
      console.log('No sent messages found.');
      connection.end();
      return;
    }

    console.log(`Found ${messages.length} sent messages.\n`);

    for (const item of messages) {
      const all = item.parts.find(part => part.which === '');
      const id = item.attributes.uid;
      const idHeader = "Imap-Id: " + id + "\r\n";
      
      const mail = await simpleParser(idHeader + all.body);

      // --- SECURITY: SANITIZE INPUT ---
      const safeSubject = sanitizeHtml(mail.subject, { allowedTags: [] });
      const safeFrom = sanitizeHtml(mail.from.text, { allowedTags: [] });
      const rawText = mail.text || 'No text content';
      
      // Strip all HTML/Scripts from body, allow only basic text
      const safeText = sanitizeHtml(rawText, {
        allowedTags: [],
        allowedAttributes: {}
      });

      console.log(`--- New Email ---`);
      console.log(`From: ${safeFrom}`);
      console.log(`Subject: ${safeSubject}`);
      console.log(`Body (Sanitized): ${safeText.substring(0, 2000)}...`); // Full content
      console.log('-----------------\n');
    }

    connection.end();

  } catch (error) {
    console.error('Error checking email:', error.message);
  }
}

checkEmail();
