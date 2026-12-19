import nodemailer from 'nodemailer';

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

export const sendMail = async ({ to, subject, html }) => {
  if (!process.env.SMTP_USER) {
    console.log('📧 [DEV] Email simulé:', { to, subject });
    return;
  }
  return transporter.sendMail({
    from: `"Chorus App" <${process.env.SMTP_USER}>`,
    to, subject, html
  });
};