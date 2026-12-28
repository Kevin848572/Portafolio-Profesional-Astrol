import type { APIRoute } from 'astro';
import { createCategory } from '../../../lib/db/skills';
import { verifyAuth, isAuthError } from '../../../lib/auth';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    await verifyAuth(request);
    
    const { name } = await request.json();
    if (!name) {
      return new Response(
        JSON.stringify({ detail: 'El nombre de la categoría es requerido' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    const category = await createCategory(name);
    return new Response(JSON.stringify(category), { status: 201, headers: { 'Content-Type': 'application/json' } });
  } catch (error: any) {
    const isAuth = isAuthError(error);
    if (!isAuth) console.error('[API skill categories POST error]:', error);
    return new Response(
      JSON.stringify({ detail: isAuth ? error.message : 'Error interno en el servidor' }),
      { status: isAuth ? 401 : 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
