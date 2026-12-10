import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createUserAccount,
  createSessionToken,
  SESSION_COOKIE_NAME,
  SEVEN_DAYS_SECONDS,
} from '@/lib/auth';

const SignupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Please enter a valid email address').max(120),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  campusId: z.string().max(40).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SignupSchema.parse(body);

    const user = await createUserAccount({
      name: parsed.name,
      email: parsed.email,
      password: parsed.password,
      campusId: parsed.campusId,
      role: 'student',
    });

    const isHttps =
      req.nextUrl.protocol === 'https:' ||
      req.headers.get('x-forwarded-proto') === 'https';
    const token = await createSessionToken(user, true);
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: SEVEN_DAYS_SECONDS,
    });
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Signup failed';
    const status = msg.includes('already exists') ? 409 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
