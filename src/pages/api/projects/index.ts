import type { APIRoute } from 'astro';
import { getAllProjects, createProject, getProjectBySlug } from '../../../lib/db/projects';
import { verifyAuth, isAuthError } from '../../../lib/auth';
import { isSafeUrl, sanitizeStringArray } from '../../../lib/validate';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  try {
    const category = url.searchParams.get('category');
    const projects = await getAllProjects(category);
    return new Response(JSON.stringify(projects), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (error: any) {
    return new Response(
      JSON.stringify({ detail: error.message || 'Error en el servidor' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    // Require auth
    await verifyAuth(request);
    
    const data = await request.json();

    if (!data?.slug || !data?.title || !data?.description || !data?.category) {
      return new Response(
        JSON.stringify({ detail: 'Los campos slug, title, description y category son requeridos' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!isSafeUrl(data.image) || !isSafeUrl(data.demo_url) || !isSafeUrl(data.github_url)) {
      return new Response(
        JSON.stringify({ detail: 'Una o más URLs no son válidas (solo http/https o rutas relativas)' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check if slug already exists
    const existing = await getProjectBySlug(data.slug);
    if (existing) {
      return new Response(
        JSON.stringify({ detail: 'Ya existe un proyecto con ese slug' }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    const project = await createProject({
      slug: String(data.slug).trim(),
      title: String(data.title).trim(),
      description: String(data.description).trim(),
      long_description: data.long_description ? String(data.long_description).trim() : null,
      category: String(data.category).trim(),
      tags: sanitizeStringArray(data.tags),
      image: data.image ? String(data.image).trim() : null,
      demo_url: data.demo_url ? String(data.demo_url).trim() : null,
      github_url: data.github_url ? String(data.github_url).trim() : null,
      featured: Boolean(data.featured)
    });
    return new Response(JSON.stringify(project), { status: 201, headers: { 'Content-Type': 'application/json' } });
  } catch (error: any) {
    const isAuth = isAuthError(error);
    if (!isAuth) console.error('[API projects POST error]:', error);
    return new Response(
      JSON.stringify({ detail: isAuth ? error.message : 'Error interno en el servidor' }),
      { status: isAuth ? 401 : 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
