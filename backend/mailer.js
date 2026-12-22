import dotenv from "dotenv";
dotenv.config();

const RESEND_ENDPOINT = "https://api.resend.com/emails";

/**
 * Send the student's generated credentials to their email
 * using the Resend API (https://resend.com).
 */
export async function sendStudentCredentials({ to, fullName, username, password }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "MSMAS <onboarding@resend.dev>",
      to: [to],
      subject: "Your MSMAS Student Account",
      text: `Hello ${fullName},

Your student account has been created.

Username: ${username}
Password: ${password}

Please log in at MSMAS and change your password after your first login.

Regards,
MSMAS Team`,
      html: `<p>Hello <b>${fullName}</b>,</p>
<p>Your student account has been created.</p>
<p><b>Username:</b> ${username}<br/>
<b>Password:</b> ${password}</p>
<p>Please log in at MSMAS and change your password after your first login.</p>
<p>Regards,<br/>MSMAS Team</p>`,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend API error (${response.status}): ${body}`);
  }

  const result = await response.json();
  return result;
}
