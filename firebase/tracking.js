// firebase/tracking.js
import { getCollection, getDocument, saveDocument, deleteDocument } from './firestore.js';

const COLLECTION = 'tracking';

// Admin panel only (requires signed-in staff account under firestore.rules)
export async function getTrackingEntries() {
  return getCollection(COLLECTION);
}

// Fetch ONLY the single requested shipment by tracking number (document ID),
// instead of downloading all customer shipments to the visitor's browser.
export async function getTrackingByNumber(trackingNumber) {
  const raw = String(trackingNumber || '').trim();
  if (!raw || raw.length > 64 || raw.includes('/')) return null;
  const exact = await getDocument(COLLECTION, raw);
  if (exact) return exact;
  const upper = raw.toUpperCase();
  return upper !== raw ? getDocument(COLLECTION, upper) : null;
}

export async function createTrackingEntry(trackingData) {
  const id = String(trackingData.trackingNumber || '').trim().toUpperCase();
  if (!id || id.includes('/')) throw new Error('Valid tracking number is required');
  const data = {
    ...trackingData,
    trackingNumber: id
  };
  return saveDocument(COLLECTION, id, data, false);
}

export async function updateTracking(trackingId, trackingData) {
  const cleanData = { ...trackingData };
  delete cleanData.id;
  return saveDocument(COLLECTION, trackingId, cleanData, true);
}

export async function addTimelineEvent(trackingId, event) {
  const entry = await getDocument(COLLECTION, trackingId);
  if (!entry) throw new Error("Tracking entry not found");

  const timeline = Array.isArray(entry.timeline) ? [...entry.timeline] : [];
  timeline.push({
    date: new Date().toISOString(),
    ...event
  });

  const data = {
    timeline,
    status: event.status || entry.status
  };

  return saveDocument(COLLECTION, trackingId, data, true);
}

export async function deleteTrackingEntry(trackingId) {
  return deleteDocument(COLLECTION, trackingId);
}
