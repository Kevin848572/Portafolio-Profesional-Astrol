import { ProjectModel } from '../models/ProjectModel.js';
import { getAllProjects as fetchDbProjects } from '../lib/db/projects';

function normalizeProject(p) {
  return {
    id: String(p.id || p.slug || ''),
    slug: p.slug || String(p.id || ''),
    title: p.title || '',
    desc: p.description || p.desc || '',
    longDesc: p.long_description || p.longDesc || null,
    category: p.category || 'Frontend',
    tags: Array.isArray(p.tags) ? p.tags : [],
    image: p.image || '',
    demoUrl: p.demo_url || p.demoUrl || '',
    githubUrl: p.github_url || p.githubUrl || '',
    featured: Boolean(p.featured)
  };
}

export class ProjectController {
  /**
   * Obtiene la lista completa de proyectos desde Firestore (con fallback al modelo).
   */
  static async getAllProjectsAsync() {
    const projects = await fetchDbProjects();
    return projects.map(normalizeProject);
  }

  /**
   * Obtiene únicamente los proyectos destacados desde Firestore.
   */
  static async getFeaturedProjectsAsync() {
    const projects = await this.getAllProjectsAsync();
    return projects.filter(p => p.featured);
  }

  /**
   * Obtiene las categorías únicas de una lista de proyectos.
   */
  static getCategoriesFromList(projects) {
    const categories = Array.from(new Set((projects || []).map(p => p.category).filter(Boolean)));
    return ['Todos', ...categories];
  }

  /**
   * Obtiene la lista completa de proyectos (modelo estático).
   */
  static getAllProjects() {
    return ProjectModel.getProjects();
  }

  /**
   * Obtiene únicamente los proyectos marcados como destacados (modelo estático).
   */
  static getFeaturedProjects() {
    return ProjectModel.getProjects().filter(p => p.featured);
  }
  
  /**
   * Obtiene las categorías únicas de proyectos para filtros.
   */
  static getCategories() {
    return this.getCategoriesFromList(ProjectModel.getProjects());
  }

  /**
   * Filtra proyectos por categoría.
   */
  static getProjectsByCategory(category) {
    const projects = ProjectModel.getProjects();
    if (!category || category === 'Todos') return projects;
    return projects.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  /**
   * Cuenta cuántos proyectos destacados hay registrados.
   */
  static getProjectCount() {
    return ProjectModel.getProjects().length;
  }
}

