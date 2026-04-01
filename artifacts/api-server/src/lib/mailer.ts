import { Resend } from "resend";

const resend = new Resend(process.env["RESEND_API_KEY"]);

export async function sendLicenseEmail(email: string, licenseKey: string): Promise<void> {
  await resend.emails.send({
    from: "onboarding@resend.dev",
    to: email,
    subject: "Your GSTCopilot License Key",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Welcome to GSTCopilot!</h2>
        <p>Thank you for your purchase. Here is your license key:</p>
        <div style="background: #f4f4f4; padding: 16px; border-radius: 8px; font-size: 20px; font-weight: bold; letter-spacing: 2px; text-align: center;">
          ${licenseKey}
        </div>
        <p style="margin-top: 24px; color: #666;">
          Keep this key safe — you'll need it to activate GSTCopilot.
        </p>
      </div>
    `,
  });
}
