import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  authenticateUser,
  createSessionToken,
  findDemoUser,
  getLoginLockout,
  recordFailedLogin,
  clearLoginLockout,
  SESSION_COOKIE_NAME,
  SEVEN_DAYS_SECONDS,
} from '@/lib/auth';

const LoginSchema = z.union([
  z.object({
    demoRole: z.enum(['student', 'finder', 'admin']),
  }),
  z.object({
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required'),
    rememberMe: z.boolean().optional().default(true),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.parse(body);

    const ip = req.headers.get('x-forwarded-for') || 'local';
    const isHttps =
      req.nextUrl.protocol === 'https:' ||
      req.headers.get('x-forwarded-proto') === 'https';

    if ('demoRole' in parsed) {
      const user = findDemoUser(parsed.demoRole);
      const token = await createSessionToken(user, true);
      const res = NextResponse.json({ user });
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttps,
        path: '/',
        maxAge: SEVEN_DAYS_SECONDS,
      });
      return res;
    }

    const emailKey = `login:${parsed.email.trim().toLowerCase()}:${ip}`;
    const lock = getLoginLockout(emailKey);
    if (lock.locked) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Account locked for ${lock.minutesLeft} minute(s).`,
        },
        { status: 429 }
      );
    }

    const user = await authenticateUser(parsed.email, parsed.password);
    if (!user) {
      const status = recordFailedLogin(emailKey);
      if (status.locked) {
        return NextResponse.json(
          {
            error: `Too many failed login attempts. Locked for 15 minutes.`,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error: `Invalid email or password. (${5 - status.attempts} attempt(s) remaining)`,
        },
        { status: 401 }
      );
    }

    clearLoginLockout(emailKey);
    const token = await createSessionToken(user, parsed.rememberMe);
    const res = NextResponse.json({ user });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: parsed.rememberMe ? SEVEN_DAYS_SECONDS : 60 * 60 * 12,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid login request' },
      { status: 400 }
    );
  }
}
