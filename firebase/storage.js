// firebase/storage.js
// Prescriptions go to private Cloud Storage (avoiding Firestore's 1 MiB document size limit),
// while small admin assets (logos, blog thumbnails) stay compatible as size-checked data URLs.

import { getFirebase } from './firebase-config.js';
import {
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB (matches storage.rules)
const ALLOWED = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/i;

function safeName(name) {
  return String(name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads a file.
 * - 'prescriptions' -> private Cloud Storage; returns the storage path (NOT a public URL)
 * - any other folder -> base64 data URL (max 700 KB so Firestore 1 MiB limit is never exceeded)
 */
export async function uploadFile(file, folderPath) {
  if (folderPath !== 'prescriptions') {
    if (!file || !file.size) throw new Error('No file selected.');
    if (file.size > 700 * 1024) {
      throw new Error('Image is too large (max 700 KB). Please compress it and try again.');
    }
    if (!/^image\/(jpeg|png|webp|gif|x-icon|vnd\.microsoft\.icon)$/i.test(file.type)) {
      throw new Error('Please upload a JPG, PNG, WEBP, GIF, or ICO image.');
    }
    return readAsDataUrl(file);
  }
  if (!file || !file.size) throw new Error('No file selected.');
  if (file.size > MAX_BYTES) throw new Error('File is too large. Maximum size is 10 MB.');
  if (!ALLOWED.test(file.type)) throw new Error('Please upload a JPG, PNG, WEBP, HEIC image or a PDF.');

  const { storage, useMock } = await getFirebase();
  if (useMock || !storage) throw new Error('File upload is not available right now.');

  const rand = Math.random().toString(36).slice(2, 10);
  const path = `${folderPath}/${Date.now()}_${rand}_${safeName(file.name)}`;
  await uploadBytes(ref(storage, path), file, { contentType: file.type });
  return path;
}

/**
 * Admin panel helper: turn a stored path into a viewable link.
 * Works only for a signed-in admin (enforced by storage.rules).
 */
export async function getFileUrl(path) {
  if (!path || typeof path !== 'string') return '';
  if (path.startsWith('data:image/') || path.startsWith('data:application/pdf') || /^https?:\/\//i.test(path)) {
    return path; // Backward compatibility for older enquiries
  }
  const { storage } = await getFirebase();
  if (!storage) return '';
  return getDownloadURL(ref(storage, path));
}
