import crypto from 'node:crypto';
import { db, isFirebaseConfigured, collection, getDocs, query, where, addDoc } from '../firebase.js';

export interface User {
  id: string | number;
  username: string;
  hashed_password: string;
  is_active: boolean;
}

/**
 * Comparación segura en tiempo constante para evitar Timing Attacks.
 */
function safeCompare(input: string, secret: string): boolean {
  const bufInput = Buffer.from(input || '', 'utf8');
  const bufSecret = Buffer.from(secret || '', 'utf8');
  if (bufInput.length !== bufSecret.length) {
    crypto.timingSafeEqual(bufInput, bufInput);
    return false;
  }
  return crypto.timingSafeEqual(bufInput, bufSecret);
}

function getEnvVar(name: string): string {
  let val = '';
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      val = (import.meta.env as Record<string, string>)[name] || '';
    }
  } catch {}
  if (!val && typeof process !== 'undefined' && process.env) {
    val = process.env[name] || '';
  }
  return String(val || '').trim();
}

function isProduction(): boolean {
  const metaProd = typeof import.meta !== 'undefined' && import.meta.env?.PROD === true;
  const nodeProd = typeof process !== 'undefined' && process.env?.NODE_ENV === 'production';
  return metaProd || nodeProd;
}

function getDefaultAdminCredentials(): { username: string; password: string } | null {
  const envUser = getEnvVar('ADMIN_USERNAME');
  const envPass = getEnvVar('ADMIN_PASSWORD');

  if (envUser && envPass) {
    return { username: envUser, password: envPass };
  }

  if (isProduction()) {
    return null;
  }

  console.warn('ADVERTENCIA: ADMIN_USERNAME/ADMIN_PASSWORD no definidas en desarrollo. Usando credenciales locales por defecto.');
  return { username: envUser || 'admin', password: envPass || 'admin123' };
}

export async function getUserByUsername(username: string): Promise<User | null> {
  const defaultAdmin = getDefaultAdminCredentials();
  if (defaultAdmin && username && safeCompare(username, defaultAdmin.username)) {
    return {
      id: 'default-admin',
      username: defaultAdmin.username,
      hashed_password: '',
      is_active: true
    };
  }

  if (!isFirebaseConfigured() || !db) {
    return null;
  }

  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('username', '==', username));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) return null;

    const docSnap = querySnapshot.docs[0];
    const data = docSnap.data();

    return {
      id: docSnap.id,
      username: data.username,
      hashed_password: data.hashed_password,
      is_active: data.is_active !== false
    };
  } catch (error) {
    console.warn('Error al buscar usuario en Firestore:', error);
    return null;
  }
}

export async function authenticateUser(username: string, password: string): Promise<User | null> {
  const defaultAdmin = getDefaultAdminCredentials();

  if (defaultAdmin && safeCompare(username, defaultAdmin.username) && safeCompare(password, defaultAdmin.password)) {
    return {
      id: 'default-admin',
      username: defaultAdmin.username,
      hashed_password: '',
      is_active: true
    };
  }

  try {
    const user = await getUserByUsername(username);
    if (!user || !user.is_active || !user.hashed_password) return null;
    
    const bcryptModule = await import('bcryptjs');
    const bcrypt = bcryptModule.default || bcryptModule;
    const matches = bcrypt.compareSync(password, user.hashed_password);
    if (!matches) return null;
    
    return user;
  } catch (error) {
    console.warn('Error en authenticateUser:', error);
    return null;
  }
}

export async function createUser(username: string, password: string): Promise<User> {
  const bcryptModule = await import('bcryptjs');
  const bcrypt = bcryptModule.default || bcryptModule;
  const hashed = bcrypt.hashSync(password, 10);

  if (!isFirebaseConfigured() || !db) {
    throw new Error('Firebase no está configurado');
  }

  const usersRef = collection(db, 'users');
  const docRef = await addDoc(usersRef, {
    username,
    hashed_password: hashed,
    is_active: true,
    created_at: new Date().toISOString()
  });

  return {
    id: docRef.id,
    username,
    hashed_password: hashed,
    is_active: true
  };
}
