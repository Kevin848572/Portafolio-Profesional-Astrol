import { SkillModel } from '../models/SkillModel.js';
import { getAllCategories as fetchDbCategories } from '../lib/db/skills';

export class SkillController {
  /**
   * Obtiene la lista estructurada de habilidades desde Firestore (con fallback al modelo).
   */
  static async getCategorizedSkillsAsync() {
    const categories = await fetchDbCategories();
    return categories.map(cat => ({
      category: cat.name,
      skills: (cat.skills || []).map(s => ({
        name: s.name,
        level: s.level || 'Intermedio',
        desc: s.description || ''
      }))
    }));
  }

  /**
   * Obtiene la lista estructurada de habilidades por categorías (modelo estático).
   */
  static getCategorizedSkills() {
    return SkillModel.getCategorizedSkills();
  }

  /**
   * Obtiene la lista simple de nombres de habilidades.
   */
  static getAllSkills() {
    return SkillModel.getSkills();
  }
}

