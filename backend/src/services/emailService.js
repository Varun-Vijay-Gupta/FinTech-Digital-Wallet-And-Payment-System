const nodemailer = require('nodemailer');

let transporter = null;

async function getTransporter() {
  if (transporter) return transporter;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('Using Ethereal test email account:', testAccount.user);
  }

  return transporter;
}

async function sendOTPEmail(email, otp, purpose) {
  const transport = await getTransporter();
  const purposeLabels = {
    login: 'Login Verification',
    transfer: 'Transfer Verification',
    deposit: 'Deposit Verification',
  };

  const info = await transport.sendMail({
    from: process.env.EMAIL_FROM || 'FinTech Wallet <noreply@fintechwallet.com>',
    to: email,
    subject: `${purposeLabels[purpose] || 'Verification'} - Your OTP Code`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 16px;">
        <div style="background: rgba(255,255,255,0.95); padding: 32px; border-radius: 12px; text-align: center;">
          <h2 style="color: #1a1a2e; margin-bottom: 8px;">FinTech Wallet</h2>
          <p style="color: #666; margin-bottom: 24px;">${purposeLabels[purpose] || 'Verification'}</p>
          <div style="background: #f0f4ff; padding: 20px; border-radius: 8px; margin-bottom: 24px;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #667eea;">${otp}</span>
          </div>
          <p style="color: #999; font-size: 14px;">This code expires in 10 minutes. Do not share it with anyone.</p>
        </div>
      </div>
    `,
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log('OTP Email preview URL:', previewUrl);
  }

  return { messageId: info.messageId, previewUrl };
}

module.exports = { sendOTPEmail };
