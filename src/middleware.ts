import { defineMiddleware } from 'astro:middleware';
import { verifyAuth } from './lib/auth';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // 1. Cualquier ruta administrativa (/admin, /admin/*) excepto login requiere sesión válida en el servidor
  const isLoginPage = pathname === '/admin/login' || pathname === '/admin/login/';
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  if (isAdminRoute && !isLoginPage) {
    try {
      const user = await verifyAuth(context.request);
      context.locals.user = user;
    } catch {
      return context.redirect('/admin/login');
    }
  }

  const response = await next();

  // Inyectar cabeceras HTTP de seguridad
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '0');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (import.meta.env.PROD) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return response;
});
