import crypto from "node:crypto";

const DEFAULT_FROM_ADDRESS = "noreply@quovra.chhatreshkhatri.com";
const DEFAULT_FROM_NAME = "Quovra";
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://quovra.chhatreshkhatri.com";

export function createOneTimeToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString("hex");
  const hash = hashToken(raw);
  return { raw, hash };
}

export function createOtpCode(): { otp: string; hash: string } {
  const otp = String(crypto.randomInt(100000, 1000000));
  return { otp, hash: hashToken(otp) };
}

export function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildEmailLayout({
  heading,
  body,
  ctaLabel,
  ctaUrl,
  footer,
}: {
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footer: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f6f7fb;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
          <tr>
            <td>
              <p style="margin:0 0 20px;font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#0f172a;">
                Quo<span style="color:#4f46e5;">vra</span>
              </p>
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#0f172a;">
                ${escapeHtml(heading)}
              </h1>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">
                ${escapeHtml(body)}
              </p>
              <a href="${ctaUrl}" style="display:inline-block;padding:12px 24px;border-radius:9999px;background:linear-gradient(135deg,#4f46e5,#0891b2);color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
                ${escapeHtml(ctaLabel)}
              </a>
              <p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#94a3b8;">
                ${escapeHtml(footer)}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ sent: boolean; skipped?: boolean; quotaExceeded?: boolean; error?: string }> {
  const fromAddress = process.env.EMAIL_FROM_ADDRESS || DEFAULT_FROM_ADDRESS;
  const fromName = process.env.EMAIL_FROM_NAME || DEFAULT_FROM_NAME;

  // Primary provider: Resend (free tier: 3,000 emails/mo to any recipient)
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `${fromName} <${fromAddress}>`,
          to,
          subject,
          html,
          text,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("Resend error:", res.status, errText);
        const quotaExceeded =
          res.status === 429 || /quota|limit_exceeded|rate_limit/i.test(errText);
        return {
          sent: false,
          quotaExceeded,
          error: quotaExceeded
            ? "Email sending limit temporarily reached."
            : `Email provider returned ${res.status}`,
        };
      }
      return { sent: true };
    } catch (err) {
      console.error("sendEmail (Resend) error:", err);
      return { sent: false, error: "Network error while sending email." };
    }
  }

  // Fallback provider: Cloudflare Email Sending REST API (requires Workers Paid for arbitrary recipients)
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_EMAIL_API_TOKEN;
  if (!accountId || !apiToken) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[email skipped - no email provider configured] to=${to} subject="${subject}"`
      );
    }
    return { sent: false, skipped: true };
  }

  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/email/sending/send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to,
          from: { address: fromAddress, name: fromName },
          subject,
          html,
          text,
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("Cloudflare Email Sending error:", res.status, errText);
      const quotaExceeded =
        res.status === 429 || /quota|limit_exceeded|rate_limit/i.test(errText);
      return {
        sent: false,
        quotaExceeded,
        error: quotaExceeded
          ? "Email sending limit temporarily reached."
          : `Email provider returned ${res.status}`,
      };
    }
    return { sent: true };
  } catch (err) {
    console.error("sendEmail (Cloudflare) error:", err);
    return { sent: false, error: "Network error while sending email." };
  }
}

export async function sendEmailChangeOtpEmail(
  to: string,
  name: string,
  otp: string,
  kind: "old" | "new",
  newEmail: string
) {
  const isOld = kind === "old";
  return sendEmail({
    to,
    subject: `${otp} is your Quovra email change code`,
    html: buildEmailLayout({
      heading: isOld ? "Confirm email change" : "Verify your new email",
      body: isOld
        ? `Hi ${name}, someone requested to change your Quovra email to ${newEmail}. Enter this 6-digit code to approve (expires in 15 minutes): ${otp}`
        : `Hi ${name}, enter this 6-digit code to confirm ${newEmail} as your new Quovra email (expires in 15 minutes): ${otp}`,
      ctaLabel: otp,
      ctaUrl: `${SITE_URL}/`,
      footer: isOld
        ? "If you didn't request this change, ignore this email and change your password right away."
        : "If you didn't request this change, you can safely ignore this email.",
    }),
    text: isOld
      ? `Hi ${name},\n\nSomeone requested to change your Quovra email to ${newEmail}.\nCode for your current email (expires in 15 minutes): ${otp}\n\nIf this wasn't you, ignore this email and change your password.`
      : `Hi ${name},\n\nCode for your new Quovra email ${newEmail} (expires in 15 minutes): ${otp}\n\nIf this wasn't you, you can ignore this email.`,
  });
}

export async function sendVerificationOtpEmail(to: string, name: string, otp: string) {
  return sendEmail({
    to,
    subject: `${otp} is your Quovra verification code`,
    html: buildEmailLayout({
      heading: `Verify your email, ${name}`,
      body: `Enter this 6-digit verification code on Quovra to activate your account (expires in 15 minutes): ${otp}`,
      ctaLabel: otp,
      ctaUrl: `${SITE_URL}/auth`,
      footer: "If you didn't create a Quovra account, you can safely ignore this email.",
    }),
    text: `Hi ${name},\n\nYour Quovra verification code is: ${otp}\n\nThis code expires in 15 minutes.\nIf you didn't create a Quovra account, you can safely ignore this email.`,
  });
}

export async function sendVerificationEmail(to: string, name: string, rawToken: string) {
  const url = `${SITE_URL}/auth/verify?token=${encodeURIComponent(rawToken)}`;
  return sendEmail({
    to,
    subject: "Verify your Quovra email",
    html: buildEmailLayout({
      heading: `Welcome to Quovra, ${name}!`,
      body: "Click the button below to verify your email address. This one-time link expires in 24 hours.",
      ctaLabel: "Verify email",
      ctaUrl: url,
      footer: "If you didn't create a Quovra account, you can safely ignore this email.",
    }),
    text: `Welcome to Quovra, ${name}!\n\nVerify your email (expires in 24 hours):\n${url}\n\nIf you didn't create a Quovra account, you can ignore this email.`,
  });
}

export async function sendPasswordResetEmail(to: string, name: string, rawToken: string) {
  const url = `${SITE_URL}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
  return sendEmail({
    to,
    subject: "Reset your Quovra password",
    html: buildEmailLayout({
      heading: "Reset your password",
      body: `Hi ${name}, click the button below to choose a new password for your Quovra account. This one-time link expires in 1 hour.`,
      ctaLabel: "Reset password",
      ctaUrl: url,
      footer: "If you didn't request a password reset, you can safely ignore this email.",
    }),
    text: `Hi ${name},\n\nReset your Quovra password (expires in 1 hour):\n${url}\n\nIf you didn't request this, you can ignore this email.`,
  });
}
