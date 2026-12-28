import type { APIRoute } from 'astro';
import { authenticateUser } from '../../../lib/db/users';
import { createAccessToken } from '../../../lib/auth';

export const prerender = false;

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || now > entry.resetAt) return false;
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    failedAttempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
  if (failedAttempts.size > 500) {
    for (const [k, v] of failedAttempts.entries()) {
      if (now > v.resetAt) failedAttempts.delete(k);
    }
  }
}

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const clientKey = getClientKey(request);
    if (isRateLimited(clientKey)) {
      return new Response(
        JSON.stringify({ detail: 'Demasiados intentos fallidos. Intenta nuevamente en unos minutos.' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const username = body.username;
    const password = body.password;
    
    if (!username || !password) {
      return new Response(
        JSON.stringify({ detail: 'El usuario y la contraseña son requeridos' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    const user = await authenticateUser(String(username).trim(), String(password));
    if (!user) {
      recordFailure(clientKey);
      return new Response(
        JSON.stringify({ detail: 'Credenciales incorrectas' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    failedAttempts.delete(clientKey);
    const token = createAccessToken(user.username);

    // Guardar token exclusivamente en cookie segura HttpOnly (no expuesto a JS / XSS)
    cookies.set('admin_token', token, {
      path: '/',
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 // 24 horas
    });

    return new Response(
      JSON.stringify({ success: true, username: user.username }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('[Login Error]:', error);
    return new Response(
      JSON.stringify({ detail: 'Error interno en el servidor al autenticar' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
