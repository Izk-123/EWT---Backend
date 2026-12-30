import { EmailTemplate } from '../email.interface';

export const approvalTemplate: EmailTemplate = {
  subject: '🎉 Congratulations! Your Translator Profile is Approved',
  html: (data: { firstName: string; frontendUrl: string }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Profile Approved</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #059669, #047857); padding: 30px; border-radius: 10px; text-align: center; color: white;">
    <h1 style="margin: 0; font-size: 32px;">🎉 Welcome!</h1>
  </div>
  
  <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e2e8f0; border-top: none;">
    <h2 style="color: #1e293b;">Dear ${data.firstName},</h2>
    <p>We are delighted to inform you that your translator profile has been <strong style="color: #059669;">approved</strong>!</p>
    <p>You can now:</p>
    <ul style="padding-left: 20px;">
      <li>✅ Accept translation jobs</li>
      <li>✅ Set your availability</li>
      <li>✅ Start earning money</li>
    </ul>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${data.frontendUrl}/translator/dashboard" style="display: inline-block; padding: 14px 32px; background-color: #059669; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
        🚀 Go to Dashboard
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
