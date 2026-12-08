// firebase/blogs.js
import { getFirebase } from './firebase-config.js';
import { getCollection, getDocument, saveDocument, deleteDocument } from './firestore.js';
import { generateSlug } from './utils.js';
import { collection, query, where, getDocs, limit, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const COLLECTION = 'blogs';

function sortByCreatedDesc(list) {
  return [...list].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export async function getBlogs(statusFilter = null) {
  const { db, useMock } = await getFirebase();

  // When fetching only 'published' posts in production, filter at the Firestore query
  // level so unauthenticated requests satisfy `resource.data.status == 'published'`
  // in firestore.rules (without requiring a composite index).
  if (!useMock && statusFilter === 'published') {
    try {
      const q = query(collection(db, COLLECTION), where('status', '==', 'published'));
      const snap = await getDocs(q);
      const list = [];
      snap.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      return sortByCreatedDesc(list);
    } catch (err) {
      console.error('Error fetching published blogs:', err);
      return [];
    }
  }

  const blogs = await getCollection(COLLECTION);
  if (statusFilter) {
    return sortByCreatedDesc(blogs.filter(b => b.status === statusFilter));
  }
  return sortByCreatedDesc(blogs);
}

export async function getBlogBySlug(slug, includeDrafts = false) {
  const cleanSlug = String(slug || '').trim();
  if (!cleanSlug || cleanSlug.includes('/')) return null;

  const { db, useMock } = await getFirebase();
  if (useMock) {
    const blogs = await getCollection(COLLECTION);
    return blogs.find(b => (b.slug === cleanSlug || b.id === cleanSlug) && (includeDrafts || b.status === 'published')) || null;
  }
  try {
    // 1. Query by slug (+ status == 'published' for public readers so firestore.rules allows the query)
    const constraints = [where("slug", "==", cleanSlug)];
    if (!includeDrafts) {
      constraints.push(where("status", "==", "published"));
    }
    const q = query(collection(db, COLLECTION), ...constraints, limit(1));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      const docSnap = querySnapshot.docs[0];
      return { id: docSnap.id, ...docSnap.data() };
    }

    // 2. Fallback to doc ID matching
    const docRef = doc(db, COLLECTION, cleanSlug);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      if (includeDrafts || data.status === 'published') {
        return { id: docSnap.id, ...data };
      }
    }
  } catch (err) {
    console.error("Error fetching blog by slug:", err);
  }
  return null;
}

export async function getBlogById(id) {
  return getDocument(COLLECTION, id);
}

export async function createBlog(blogData) {
  let slug = blogData.slug ? generateSlug(blogData.slug) : generateSlug(blogData.title);
  if (!slug) slug = 'article';
  const id = `${slug}-${Date.now()}`;
  const data = {
    ...blogData,
    slug,
    status: blogData.status === 'published' ? 'published' : 'draft'
  };
  return saveDocument(COLLECTION, id, data, false);
}

export async function updateBlog(blogId, blogData) {
  let slug = blogData.slug ? generateSlug(blogData.slug) : generateSlug(blogData.title);
  if (!slug) slug = 'article';
  const data = {
    ...blogData,
    slug,
    status: blogData.status === 'published' ? 'published' : 'draft'
  };
  delete data.id;
  return saveDocument(COLLECTION, blogId, data, true);
}

export async function deleteBlog(blogId) {
  return deleteDocument(COLLECTION, blogId);
}
