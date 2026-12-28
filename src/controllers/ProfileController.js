import { ProfileModel } from '../models/ProfileModel.js';
import { getProfile as fetchDbProfile } from '../lib/db/profile';

function normalizeProfile(raw) {
  const fallback = ProfileModel.getProfile();
  if (!raw) return fallback;

  return {
    name: raw.name || fallback.name,
    role: raw.role || fallback.role,
    status: raw.status || fallback.status,
    title: raw.title || fallback.title,
    subtitle: raw.subtitle || fallback.subtitle,
    imageUrl: raw.image_url || raw.imageUrl || fallback.imageUrl,
    email: raw.email || fallback.email,
    location: raw.location || fallback.location,
    cvUrl: raw.cv_url || raw.cvUrl || fallback.cvUrl,
    stats: Array.isArray(raw.stats) && raw.stats.length > 0 ? raw.stats : fallback.stats,
    socials: {
      github: raw.socials?.github || fallback.socials.github,
      linkedin: raw.socials?.linkedin || fallback.socials.linkedin,
      instagram: raw.socials?.instagram || fallback.socials.instagram,
    },
  };
}

export class ProfileController {
  /**
   * Obtiene el perfil desde Firebase Firestore (con fallback al modelo estático).
   */
  static async getProfileAsync() {
    const dbProfile = await fetchDbProfile();
    return normalizeProfile(dbProfile);
  }

  /**
   * Obtiene la información necesaria para la sección Hero.
   */
  static getHeroData(profile = ProfileModel.getProfile()) {
    return {
      name: profile.name,
      role: profile.role,
      status: profile.status,
      title: profile.title,
      subtitle: profile.subtitle,
      imageUrl: profile.imageUrl,
      email: profile.email,
      cvUrl: profile.cvUrl,
      stats: profile.stats,
      socials: profile.socials
    };
  }

  /**
   * Versión asíncrona de getHeroData conectada a Firestore.
   */
  static async getHeroDataAsync() {
    const profile = await this.getProfileAsync();
    return this.getHeroData(profile);
  }

  /**
   * Obtiene la información básica de contacto y redes sociales.
   */
  static getContactChannels(profile = ProfileModel.getProfile()) {
    return {
      email: profile.email,
      location: profile.location,
      socials: profile.socials
    };
  }

  /**
   * Versión asíncrona de getContactChannels conectada a Firestore.
   */
  static async getContactChannelsAsync() {
    const profile = await this.getProfileAsync();
    return this.getContactChannels(profile);
  }

  /**
   * Obtiene la información necesaria para el pie de página (footer).
   */
  static getFooterData(profile = ProfileModel.getProfile()) {
    return {
      year: new Date().getFullYear(),
      name: profile.name,
      copyText: `${profile.name} — Desarrollador Frontend. Todos los derechos reservados.`,
      socials: profile.socials
    };
  }

  /**
   * Versión asíncrona de getFooterData conectada a Firestore.
   */
  static async getFooterDataAsync() {
    const profile = await this.getProfileAsync();
    return this.getFooterData(profile);
  }
}

