import { NextResponse } from 'next/server';
import { profile } from '@/lib/data';

export const runtime = 'nodejs';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxMessageLength = 5000;

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const { name, email, subject, message } = body as Record<string, unknown>;
  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof subject !== 'string' ||
    typeof message !== 'string'
  ) {
    return NextResponse.json({ error: 'Please complete all required fields.' }, { status: 400 });
  }

  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const trimmedSubject = subject.trim();
  const trimmedMessage = message.trim();

  if (
    trimmedName.length < 2 ||
    trimmedName.length > 100 ||
    !emailPattern.test(trimmedEmail) ||
    trimmedEmail.length > 254 ||
    trimmedSubject.length > 200 ||
    trimmedMessage.length < 10 ||
    trimmedMessage.length > maxMessageLength
  ) {
    return NextResponse.json(
      { error: 'Please check your details and try again.' },
      { status: 400 }
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const to = process.env.CONTACT_EMAIL || profile.email;

  if (!apiKey || !from) {
    console.error('Contact email is not configured: set RESEND_API_KEY and RESEND_FROM_EMAIL.');
    return NextResponse.json(
      { error: 'Email is temporarily unavailable. Please try again later.' },
      { status: 503 }
    );
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: trimmedEmail,
      subject: trimmedSubject || `Portfolio message from ${trimmedName}`,
      text: `${trimmedMessage}\n\nFrom: ${trimmedName}\nEmail: ${trimmedEmail}`,
    }),
  });

  if (!response.ok) {
    console.error('Resend rejected a contact form submission.', {
      status: response.status,
    });
    return NextResponse.json(
      { error: 'Message could not be sent. Please try again later.' },
      { status: 502 }
    );
  }

  return NextResponse.json({ success: true });
}
