// firebase/enquiries.js
import { getCollection, saveDocument, deleteDocument } from './firestore.js';

const COLLECTION = 'enquiries';
const VALID_STATUSES = ['new', 'contacted', 'processing', 'shipped', 'delivered', 'cancelled'];

export async function getEnquiries() {
  return getCollection(COLLECTION);
}

// Collision-safe ID generator (prevents same-millisecond overwrites)
function newEnquiryId() {
  const rand = (typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
  ).replace(/-/g, '').slice(0, 10);
  return `enq_${Date.now()}_${rand}`;
}

export async function createEnquiry(enquiryData) {
  const id = newEnquiryId();
  const data = {
    ...enquiryData,
    status: 'new'
    // createdAt / updatedAt ISO strings are added by saveDocument()
  };
  return saveDocument(COLLECTION, id, data, false);
}

export async function updateEnquiryStatus(enquiryId, status) {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error('Invalid enquiry status');
  }
  return saveDocument(COLLECTION, enquiryId, { status }, true);
}

export async function deleteEnquiry(enquiryId) {
  return deleteDocument(COLLECTION, enquiryId);
}
