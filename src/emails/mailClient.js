import nodemailer from "nodemailer";

let cachedTransporter = null;
let cachedTransporterKey = "";

// Escape dynamic user values before inserting into HTML templates
export function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Resolve frontend base URL from environment variables
export function getClientBaseUrl() {
  return (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");
}

// Create or reuse SMTP transporter (falls back to Ethereal in dev if SMTP creds are unset)
export async function getMailTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");

  if (user && pass) {
    const configKey = `${host}:${port}:${user}`;
    if (cachedTransporter && cachedTransporterKey === configKey) {
      return { transporter: cachedTransporter, isTestAccount: false };
    }

    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    cachedTransporterKey = configKey;
    return { transporter: cachedTransporter, isTestAccount: false };
  }

  // Dev-only fallback so email flows can still be previewed before SMTP creds are set
  if (process.env.NODE_ENV !== "production") {
    if (!cachedTransporter || cachedTransporterKey !== "ethereal") {
      const testAccount = await nodemailer.createTestAccount();
      cachedTransporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      cachedTransporterKey = "ethereal";
    }
    return { transporter: cachedTransporter, isTestAccount: true };
  }

  return null;
}

// Shared helper to send an email via configured SMTP or Ethereal test account
export async function sendMail({ to, subject, text, html, logLabel = "Email" }) {
  if (!to || (Array.isArray(to) && to.length === 0)) {
    return null;
  }

  const resolved = await getMailTransporter();
  if (!resolved) {
    console.warn(`Skipping ${logLabel}: SMTP credentials not configured.`);
    return null;
  }

  const { transporter, isTestAccount } = resolved;
  const fromName = process.env.MAIL_FROM_NAME || "MediCare";
  const fromAddress =
    process.env.SMTP_USER?.trim() || "no-reply@medicare.local";

  const info = await transporter.sendMail({
    from: `"${fromName}" <${fromAddress}>`,
    to,
    subject,
    text,
    html,
  });

  if (isTestAccount) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`${logLabel} preview (Ethereal): ${previewUrl}`);
  } else {
    console.log(`${logLabel} sent (${info.messageId})`);
  }

  return info;
}
