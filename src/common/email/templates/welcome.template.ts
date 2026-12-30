import { EmailTemplate } from '../email.interface';

export const welcomeTemplate: EmailTemplate = {
  subject: 'Welcome to EarthWide Translations!',
  html: (data: { firstName: string; frontendUrl: string }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Welcome</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #2563eb, #1e40af); padding: 30px; border-radius: 10px; text-align: center; color: white;">
    <h1 style="margin: 0; font-size: 28px;">🌍 Welcome to EarthWide Translations!</h1>
  </div>
  
  <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e2e8f0; border-top: none;">
    <h2 style="color: #1e293b;">Hi ${data.firstName},</h2>
    <p>Welcome to <strong>EarthWide Translations</strong>!</p>
    <p>We're excited to have you join our community of professional translators.</p>
    <p>Here's what you can do next:</p>
    <ul style="padding-left: 20px;">
      <li>📝 Complete your translator profile</li>
      <li>💼 Set your rates and availability</li>
      <li>📄 Upload your CV and ID proof</li>
    </ul>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${data.frontendUrl}/complete-profile" style="display: inline-block; padding: 14px 32px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
        🚀 Complete Your Profile
      </a>
    </div>
    
    <p>If you have any questions, don't hesitate to contact our support team.</p>
    <br>
    <p style="font-size: 14px; color: #475569;">Best regards,<br><strong>EarthWide Translations Team</strong></p>
  </div>
</body>
</html>
  `,
};
