import { ExperienceModel } from '../models/ExperienceModel.js';
import { getAllExperiences as fetchDbExperiences } from '../lib/db/experiences';

export class ExperienceController {
  /**
   * Obtiene los hitos profesionales desde Firestore (con fallback al modelo), ordenados por año descendente.
   */
  static async getTimelineAsync() {
    const experiences = await fetchDbExperiences();
    return experiences
      .map(exp => ({
        year: exp.year || '',
        period: exp.period || '',
        role: exp.role || '',
        company: exp.company || '',
        description: exp.description || '',
        achievements: (exp.achievements || []).map(a => (typeof a === 'string' ? a : a.text || '')).filter(Boolean),
        tags: Array.isArray(exp.tags) ? exp.tags : []
      }))
      .sort((a, b) => {
        const yearA = parseInt(a.year, 10) || 0;
        const yearB = parseInt(b.year, 10) || 0;
        return yearB - yearA;
      });
  }

  /**
   * Obtiene todos los hitos y experiencias profesionales ordenadas cronológicamente (modelo estático).
   */
  static getTimeline() {
    return ExperienceModel.getExperiences();
  }
}
