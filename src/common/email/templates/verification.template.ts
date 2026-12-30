import { EmailTemplate } from '../email.interface';

export const verificationTemplate: EmailTemplate = {
  subject: 'Verify Your Email - EarthWide Translations',
  html: (data: { firstName: string; verificationUrl: string; frontendUrl: string }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #2563eb, #1e40af); padding: 30px; border-radius: 10px; text-align: center; color: white;">
    <h1 style="margin: 0; font-size: 28px;">🌍 EarthWide Translations</h1>
    <p style="margin: 5px 0 0; opacity: 0.9;">Verify Your Email Address</p>
  </div>
  
  <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e2e8f0; border-top: none;">
    <h2 style="color: #1e293b;">Hi ${data.firstName},</h2>
    <p>Thank you for signing up for <strong>EarthWide Translations</strong>!</p>
    <p>Please click the button below to verify your email address:</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${data.verificationUrl}" style="display: inline-block; padding: 14px 32px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
        ✅ Verify Email
      </a>
    </div>
    
    <p style="font-size: 14px; color: #64748b;">This link will expire in <strong>24 hours</strong>.</p>
    <p style="font-size: 14px; color: #64748b;">If you didn't create an account, please ignore this email.</p>
    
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
