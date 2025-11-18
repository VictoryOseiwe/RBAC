import nodemailer from "nodemailer";
import "dotenv/config";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendVerificationEmail = async (to, token, expires) => {
  const verificationLink = `${process.env.APP_URL}/api/auth/verify-email/${token}`;

  const mailOptions = {
    from: `"RBAC App" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Verify Your Email Address",
    html: `
            <h2>Welcome to RBAC App 🎉</h2>
            <p>Please verify your email by clicking the link below:</p>
            <a href="${verificationLink}" target="_blank" 
               style="display:inline-block; background:#007bff; color:white; 
                      padding:10px 15px; border-radius:5px; text-decoration:none;">
                 Verify Email
            </a>
            <p>This link expires in ${expires}.</p>
        `,
  };

  await transporter.sendMail(mailOptions);
  console.log(`📧 Verification email sent to ${to}`);
};
