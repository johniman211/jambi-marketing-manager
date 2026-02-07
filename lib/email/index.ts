import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendEmail(options: EmailOptions): Promise<void> {
  const transporter = getTransporter();
  
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
}

export function generateDailySummaryEmail(data: {
  tasks: Array<{ title: string; status: string }>;
  approvals: number;
  leads: number;
  posts: number;
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1976d2; color: white; padding: 20px; text-align: center; }
    .section { margin: 20px 0; padding: 15px; background: #f5f5f5; border-radius: 8px; }
    .stat { display: inline-block; margin: 10px; text-align: center; }
    .stat-number { font-size: 24px; font-weight: bold; color: #1976d2; }
    .stat-label { font-size: 12px; color: #666; }
    .task { padding: 8px; margin: 5px 0; background: white; border-radius: 4px; }
    .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎯 Jambi Marketing Manager</h1>
      <p>Daily Summary</p>
    </div>
    
    <div class="section">
      <h2>📊 Today's Stats</h2>
      <div class="stat">
        <div class="stat-number">${data.approvals}</div>
        <div class="stat-label">Pending Approvals</div>
      </div>
      <div class="stat">
        <div class="stat-number">${data.leads}</div>
        <div class="stat-label">New Leads</div>
      </div>
      <div class="stat">
        <div class="stat-number">${data.posts}</div>
        <div class="stat-label">Posts This Week</div>
      </div>
    </div>
    
    <div class="section">
      <h2>✅ Tasks</h2>
      ${data.tasks.map(task => `
        <div class="task">
          ${task.status === 'completed' ? '✅' : '⏳'} ${task.title}
        </div>
      `).join('')}
    </div>
    
    <div class="footer">
      <p>Jambi Marketing Manager - Your AI Marketing Assistant</p>
      <p>jambisystems.com</p>
    </div>
  </div>
</body>
</html>
  `;
}

export function generateWeeklySummaryEmail(data: {
  postsCreated: number;
  leadsGenerated: number;
  demosScheduled: number;
  followupsSent: number;
  topPerformingPost?: { content: string; engagement: number };
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1976d2; color: white; padding: 20px; text-align: center; }
    .section { margin: 20px 0; padding: 15px; background: #f5f5f5; border-radius: 8px; }
    .stat-row { display: flex; justify-content: space-around; flex-wrap: wrap; }
    .stat { text-align: center; padding: 10px; }
    .stat-number { font-size: 32px; font-weight: bold; color: #1976d2; }
    .stat-label { font-size: 14px; color: #666; }
    .highlight { background: #e3f2fd; padding: 15px; border-radius: 8px; margin: 10px 0; }
    .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📈 Weekly Report</h1>
      <p>Jambi Marketing Manager</p>
    </div>
    
    <div class="section">
      <h2>This Week's Performance</h2>
      <div class="stat-row">
        <div class="stat">
          <div class="stat-number">${data.postsCreated}</div>
          <div class="stat-label">Posts Created</div>
        </div>
        <div class="stat">
          <div class="stat-number">${data.leadsGenerated}</div>
          <div class="stat-label">Leads Generated</div>
        </div>
        <div class="stat">
          <div class="stat-number">${data.demosScheduled}</div>
          <div class="stat-label">Demos Scheduled</div>
        </div>
        <div class="stat">
          <div class="stat-number">${data.followupsSent}</div>
          <div class="stat-label">Follow-ups Sent</div>
        </div>
      </div>
    </div>
    
    ${data.topPerformingPost ? `
    <div class="section">
      <h2>🏆 Top Performing Post</h2>
      <div class="highlight">
        <p>${data.topPerformingPost.content.slice(0, 200)}...</p>
        <p><strong>Engagement: ${data.topPerformingPost.engagement}</strong></p>
      </div>
    </div>
    ` : ''}
    
    <div class="footer">
      <p>Jambi Marketing Manager - Your AI Marketing Assistant</p>
      <p>jambisystems.com</p>
    </div>
  </div>
</body>
</html>
  `;
}
