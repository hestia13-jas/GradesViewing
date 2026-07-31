import nodemailer, { type Transporter } from "nodemailer";

let cachedTransporter: Transporter | null = null;
let cachedMode: string | null = null;

/**
 * EMAIL_MODE=ethereal -> free fake SMTP inbox, good for local dev/testing.
 *   Every send logs a preview URL to the console — open it to "read" the email.
 * EMAIL_MODE=gmail -> sends real email via Gmail SMTP using GMAIL_USER +
 *   GMAIL_APP_PASSWORD (a 16-char Google "App Password", NOT your normal password).
 */
async function getTransporter(): Promise<Transporter> {
  const mode = process.env.EMAIL_MODE || "ethereal";

  if (cachedTransporter && cachedMode === mode) return cachedTransporter;

  if (mode === "gmail") {
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD;
    if (!user || !pass) {
      throw new Error(
        "EMAIL_MODE=gmail but GMAIL_USER / GMAIL_APP_PASSWORD are not set in the environment."
      );
    }
    cachedTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });
  } else {
    // Ethereal: spin up a disposable test account each cold start.
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }

  cachedMode = mode;
  return cachedTransporter;
}

async function send(to: string, subject: string, html: string, text: string) {
  const transporter = await getTransporter();
  const from = process.env.EMAIL_FROM || process.env.GMAIL_USER || "no-reply@example.com";

  const info = await transporter.sendMail({ from, to, subject, html, text });

  if ((process.env.EMAIL_MODE || "ethereal") === "ethereal") {
    // eslint-disable-next-line no-console
    console.log("📧 Ethereal preview URL:", nodemailer.getTestMessageUrl(info));
  }
  return info;
}

export async function sendAccountCreatedEmail(opts: {
  to: string;
  fullName: string;
  studentId: string;
  tempPassword: string;
}) {
  const { to, fullName, studentId, tempPassword } = opts;
  const subject = "Your Grade Viewing System account has been created";
  const text = `Hi ${fullName},\n\nAn account has been created for you on the Grade Viewing System.\n\nStudent ID: ${studentId}\nTemporary Password: ${tempPassword}\n\nLog in and you will be asked to set a new password before you can view your grades.\n\nDo not share this password with anyone.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
      <h2>Welcome, ${escapeHtml(fullName)}</h2>
      <p>An account has been created for you on the <strong>Grade Viewing System</strong>.</p>
      <table style="border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:4px 12px 4px 0;color:#555">Student ID</td><td style="padding:4px 0;font-weight:bold">${escapeHtml(studentId)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#555">Temporary Password</td><td style="padding:4px 0;font-weight:bold;letter-spacing:1px">${escapeHtml(tempPassword)}</td></tr>
      </table>
      <p>Log in and you'll be asked to set a new password before you can view your grades.</p>
      <p style="color:#b00">Do not share this password with anyone.</p>
    </div>`;
  return send(to, subject, html, text);
}

export async function sendPasswordResetEmail(opts: {
  to: string;
  fullName: string;
  studentId: string;
  tempPassword: string;
}) {
  const { to, fullName, studentId, tempPassword } = opts;
  const subject = "Your Grade Viewing System password has been reset";
  const text = `Hi ${fullName},\n\nYour password was reset.\n\nStudent ID: ${studentId}\nTemporary Password: ${tempPassword}\n\nYou will be asked to set a new password on your next login.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
      <h2>Password Reset</h2>
      <p>Hi ${escapeHtml(fullName)}, your password was reset.</p>
      <table style="border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:4px 12px 4px 0;color:#555">Student ID</td><td style="padding:4px 0;font-weight:bold">${escapeHtml(studentId)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#555">Temporary Password</td><td style="padding:4px 0;font-weight:bold;letter-spacing:1px">${escapeHtml(tempPassword)}</td></tr>
      </table>
      <p>You'll be asked to set a new password on your next login.</p>
    </div>`;
  return send(to, subject, html, text);
}

export async function sendGradePublishedEmail(opts: {
  to: string;
  fullName: string;
  subjectCode: string;
}) {
  const { to, fullName, subjectCode } = opts;
  const subject = `Grades released for ${subjectCode}`;
  const text = `Hi ${fullName},\n\nYour grade for ${subjectCode} has been published. Log in to the Grade Viewing System to view it.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
      <h2>Grade Released</h2>
      <p>Hi ${escapeHtml(fullName)}, your grade for <strong>${escapeHtml(subjectCode)}</strong> has been published.</p>
      <p>Log in to the Grade Viewing System to view it.</p>
    </div>`;
  return send(to, subject, html, text);
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
