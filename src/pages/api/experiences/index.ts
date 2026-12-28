import type { APIRoute } from 'astro';
import { getAllExperiences, createExperience } from '../../../lib/db/experiences';
import { verifyAuth, isAuthError } from '../../../lib/auth';

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const experiences = await getAllExperiences();
    return new Response(JSON.stringify(experiences), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (error: any) {
    return new Response(
      JSON.stringify({ detail: error.message || 'Error en el servidor' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    await verifyAuth(request);
    
    const data = await request.json();
    const experience = await createExperience(data);
    return new Response(JSON.stringify(experience), { status: 201, headers: { 'Content-Type': 'application/json' } });
  } catch (error: any) {
    const isAuth = isAuthError(error);
    if (!isAuth) console.error('[API experiences POST error]:', error);
    return new Response(
      JSON.stringify({ detail: isAuth ? error.message : 'Error interno en el servidor' }),
      { status: isAuth ? 401 : 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
