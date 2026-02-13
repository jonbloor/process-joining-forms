import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
}

export async function sendAcknowledgement({ to, childFirstName }) {
  const tx = getTransporter();

  await tx.sendMail({
    from: process.env.SMTP_FROM,
    to,
    replyTo: process.env.SMTP_REPLY_TO,   // 👈 goes to Jon
    subject: `We’ve received your Scouts enquiry`,
    text:
`Hello,

Thanks for your enquiry about joining Scouts.

We’ve received the details and added them to our waiting list. A volunteer will be in touch.

If you need to add anything, just reply to this email.

Best regards,
4th Ashby Scout Group`,
  });
}
