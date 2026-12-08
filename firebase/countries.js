// firebase/countries.js
import { getCollection, getDocument, saveDocument, deleteDocument } from './firestore.js';
import { generateSlug } from './utils.js';

const COLLECTION = 'countries';

export async function getCountries() {
  return getCollection(COLLECTION);
}

export async function getCountryBySlug(slug) {
  const list = await getCollection(COLLECTION);
  return list.find(c => c.slug === slug || c.id === slug) || null;
}

export async function saveCountry(countryId, countryData) {
  const id = countryId || generateSlug(countryData.country);
  const slug = generateSlug(countryData.country);
  const data = {
    ...countryData,
    slug
  };
  // Determine if updating or creating
  const existing = await getDocument(COLLECTION, id);
  return saveDocument(COLLECTION, id, data, !!existing);
}

export async function deleteCountry(countryId) {
  return deleteDocument(COLLECTION, countryId);
}
