import { ContactModel } from '../models/ContactModel.js';
import { ProfileModel } from '../models/ProfileModel.js';
import { ProfileController } from './ProfileController.js';
import { db, isFirebaseConfigured, collection, addDoc } from '../lib/firebase.js';

const recentSubmissions = new Map();

function isDuplicateSubmission(email, message) {
  const key = `${(email || '').toLowerCase()}:${(message || '').trim()}`;
  const now = Date.now();
  const lastTime = recentSubmissions.get(key);
  if (lastTime && (now - lastTime) < 10000) {
    return true;
  }
  recentSubmissions.set(key, now);
  if (recentSubmissions.size > 200) {
    for (const [k, time] of recentSubmissions.entries()) {
      if (now - time > 60000) recentSubmissions.delete(k);
    }
  }
  return false;
}

export class ContactController {
  /**
   * Obtiene la información de contacto desde Firestore (con fallback al modelo estático).
   */
  static async getContactInfoAsync() {
    return ProfileController.getContactChannelsAsync();
  }

  /**
   * Obtiene la información de contacto y canales sociales.
   */
  static getContactInfo() {
    const profile = ProfileModel.getProfile();
    return {
      email: profile.email,
      location: profile.location,
      socials: profile.socials
    };
  }

  /**
   * Procesa, valida y almacena un mensaje de contacto en Firebase Firestore.
   * @param {Object} formData Datos enviados desde el formulario (nombre, email, mensaje, _gotcha).
   * @returns {Promise<Object>} Resultado del procesamiento (success, errors, message).
   */
  static async handleSubmission(formData) {
    const sanitizedData = ContactModel.sanitize(formData);
    const validation = ContactModel.validate(sanitizedData);
    
    if (!validation.isValid) {
      return {
        success: false,
        errors: validation.errors
      };
    }

    // Evitar mensajes duplicados si se envía la misma solicitud en menos de 10 segundos
    if (isDuplicateSubmission(sanitizedData.email, sanitizedData.message)) {
      return {
        success: true,
        message: '¡Mensaje recibido y guardado con éxito! Me pondré en contacto contigo en breve.'
      };
    }

    let savedToFirestore = false;
    let sentEmail = false;

    // 1. Guardar vía Firebase Firestore si está configurado
    if (isFirebaseConfigured() && db) {
      try {
        await addDoc(collection(db, 'contacts'), {
          name: sanitizedData.name,
          email: sanitizedData.email,
          message: sanitizedData.message,
          created_at: new Date().toISOString()
        });
        savedToFirestore = true;
      } catch (fbError) {
        console.warn('Excepción al guardar en Firebase Firestore:', fbError);
      }
    }

    // 2. Opcional: Enviar notificación por Web3Forms al correo
    try {
      const web3FormsKey = 
        (typeof import.meta !== 'undefined' && import.meta.env?.PUBLIC_WEB3FORMS_KEY) || 
        (typeof process !== 'undefined' ? process.env?.PUBLIC_WEB3FORMS_KEY : '');

      if (web3FormsKey) {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            access_key: web3FormsKey,
            name: sanitizedData.name,
            email: sanitizedData.email,
            message: sanitizedData.message,
            subject: `Nuevo mensaje de portafolio de ${sanitizedData.name}`
          })
        });
        sentEmail = res.ok;
      }
    } catch (error) {
      console.warn('Web3Forms notification skipped or failed:', error);
    }

    if (!savedToFirestore && !sentEmail) {
      return {
        success: false,
        serverError: true,
        message: 'No se pudo guardar ni enviar el mensaje en este momento. Por favor intenta más tarde o escríbeme directamente por correo.'
      };
    }

    return {
      success: true,
      message: '¡Mensaje recibido y guardado con éxito! Me pondré en contacto contigo en breve.'
    };
  }
}
