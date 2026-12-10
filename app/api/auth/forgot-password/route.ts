import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'node:crypto';
import { getDb } from '@/db';

const ForgotSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = ForgotSchema.parse(body);
    const normalized = email.trim().toLowerCase();

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalized);
    if (existing) {
      const token = crypto.randomBytes(20).toString('hex');
      console.log(
        `[FindIt Password Reset] Demo reset link for ${normalized}: http://localhost:3000/login?reset=${token}`
      );
    }

    // Generic response so we never reveal whether an email exists
    return NextResponse.json({
      message: 'If this email exists, a reset link has been sent.',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid request' },
      { status: 400 }
    );
  }
}
