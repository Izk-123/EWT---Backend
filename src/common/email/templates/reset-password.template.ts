import { EmailTemplate } from '../email.interface';

export const resetPasswordTemplate: EmailTemplate = {
  subject: 'Reset Your Password - EarthWide Translations',
  html: (data: { firstName: string; resetUrl: string; frontendUrl: string }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Reset Password</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #2563eb, #1e40af); padding: 30px; border-radius: 10px; text-align: center; color: white;">
    <h1 style="margin: 0; font-size: 28px;">🔐 Reset Your Password</h1>
  </div>
  
  <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e2e8f0; border-top: none;">
    <h2 style="color: #1e293b;">Hi ${data.firstName},</h2>
    <p>We received a request to reset your password for your <strong>EarthWide Translations</strong> account.</p>
    <p>Click the button below to reset your password:</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${data.resetUrl}" style="display: inline-block; padding: 14px 32px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
        🔑 Reset Password
      </a>
    </div>
    
    <p style="font-size: 14px; color: #64748b;">This link will expire in <strong>1 hour</strong>.</p>
    <p style="font-size: 14px; color: #64748b;">If you didn't request a password reset, please ignore this email.</p>
    
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
    <p style="font-size: 12px; color: #94a3b8; text-align: center;">
      EarthWide Translations<br>
      <a href="${data.frontendUrl}" style="color: #2563eb; text-decoration: none;">${data.frontendUrl}</a>
    </p>
  </div>
</body>
</html>
  `,
};
