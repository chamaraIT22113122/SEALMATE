import { NextResponse } from "next/server";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import nodemailer from "nodemailer";

export const runtime = "nodejs";

function getAdminApp(): App | null {
  if (getApps().length > 0) {
    return getApps()[0]!;
  }

  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return initializeApp({
          credential: cert({
            projectId: parsed.project_id,
            clientEmail: parsed.client_email,
            privateKey: parsed.private_key.replace(/\\n/g, "\n"),
          }),
        });
      }
    } catch {
      return null;
    }
  }

  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ??
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(
    /\\n/g,
    "\n"
  );

  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  }

  return null;
}

function buildBrandedResetEmailHtml(resetUrl: string, email: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your SealMate password</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f2f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#0c2d5c 0%,#0f3d5e 100%);padding:28px 24px;text-align:center;">
              <img src="https://sealmate.vercel.app/images/logos/sealmate-logo.png" alt="SealMate" width="64" height="64" style="display:block;margin:0 auto 12px;border-radius:50%;background:#ffffff;padding:3px;border:2px solid #f5b800;" />
              <div style="font-size:24px;font-weight:900;letter-spacing:-0.02em;color:#ffffff;">
                SEAL<span style="color:#f5b800;">MATE</span>
              </div>
              <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#cbd5e1;margin-top:4px;">
                Connect • Hire • Build Better
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px;">
              <h1 style="margin:0 0 12px;font-size:20px;font-weight:800;color:#0f172a;">
                Reset your password
              </h1>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
                We received a request to reset the password for your SealMate account (<strong>${email}</strong>).
              </p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">
                Click the button below to choose a new password on SealMate:
              </p>
              <div style="text-align:center;margin:28px 0;">
                <a href="${resetUrl}" style="display:inline-block;background:#0c2d5c;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:14px 32px;border-radius:999px;">
                  Reset My Password
                </a>
              </div>
              <p style="margin:0 0 8px;font-size:12px;line-height:1.5;color:#64748b;">
                If you didn&apos;t request this password reset, you can safely ignore this email — your account remains secure.
              </p>
              <p style="margin:12px 0 0;font-size:11px;line-height:1.5;color:#94a3b8;word-break:break-all;">
                Button not working? Copy and paste this link into your browser:<br />
                <a href="${resetUrl}" style="color:#0f766e;">${resetUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 24px;text-align:center;font-size:11px;color:#94a3b8;">
              © 2026 SealMate Sri Lanka · Developed by Eflash
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = (body.email ?? "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const gmailUser = process.env.GMAIL_USER?.trim();
    const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const adminApp = getAdminApp();
    if ((!gmailUser || !gmailPass) && !resendKey) {
      return NextResponse.json({ ok: false, fallback: true }, { status: 200 });
    }
    if (!adminApp) {
      return NextResponse.json({ ok: false, fallback: true }, { status: 200 });
    }

    const adminAuth = getAuth(adminApp);
    const rawLink = await adminAuth.generatePasswordResetLink(email, {
      url: "https://sealmate.vercel.app/login",
    });

    const parsedUrl = new URL(rawLink);
    const oobCode = parsedUrl.searchParams.get("oobCode");
    if (!oobCode) {
      return NextResponse.json({ ok: false, fallback: true }, { status: 200 });
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ?? "https://sealmate.vercel.app";
    const brandedResetUrl = `${origin}/reset-password?oobCode=${encodeURIComponent(oobCode)}`;
    const html = buildBrandedResetEmailHtml(brandedResetUrl, email);

    // 1. Prefer Gmail SMTP (100% free, sends to ANY email address without custom domain)
    if (gmailUser && gmailPass) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });
      await transporter.sendMail({
        from: `"SealMate" <${gmailUser}>`,
        to: email,
        subject: "Reset your SealMate password",
        html,
      });
      return NextResponse.json({
        ok: true,
        message: `Password reset link sent to ${email}. Please check your inbox and spam folder.`,
      });
    }

    // 2. Fallback to Resend API (works for verified domains or Resend account owner)
    if (resendKey) {
      const fromEmail =
        process.env.RESEND_FROM_EMAIL ?? "SealMate <onboarding@resend.dev>";

      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject: "Reset your SealMate password",
          html,
        }),
      });

      if (resendRes.ok) {
        return NextResponse.json({
          ok: true,
          message: `Password reset link sent to ${email}. Please check your inbox and spam folder.`,
        });
      }
    }

    return NextResponse.json({ ok: false, fallback: true }, { status: 200 });
  } catch (err: unknown) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/user-not-found") {
      return NextResponse.json(
        { ok: false, message: "No account found with that email address." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: false, fallback: true }, { status: 200 });
  }
}
