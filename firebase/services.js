// firebase/services.js
import { getCollection, getDocument, saveDocument, deleteDocument } from './firestore.js';
import { generateSlug } from './utils.js';

const COLLECTION = 'services';

export async function getServices() {
  return getCollection(COLLECTION);
}

export async function getServiceBySlug(slug) {
  const list = await getCollection(COLLECTION);
  return list.find(s => s.slug === slug || s.id === slug) || null;
}

export async function saveService(serviceId, serviceData) {
  const id = serviceId || generateSlug(serviceData.title);
  const slug = generateSlug(serviceData.title);
  const data = {
    ...serviceData,
    slug
  };
  const existing = await getDocument(COLLECTION, id);
  return saveDocument(COLLECTION, id, data, !!existing);
}

export async function deleteService(serviceId) {
  return deleteDocument(COLLECTION, serviceId);
}
