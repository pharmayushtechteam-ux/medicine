// admin/assets/js/admin-main.js
import { getCurrentUser, logoutUser } from '../../../firebase/auth.js';
import { getCollection, getDocument } from '../../../firebase/firestore.js';

let currentUser = null;

function safeAdminAssetUrl(value, fallback) {
  if (!value || typeof value !== 'string') return fallback;
  const v = value.trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(v)) return v;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|x-icon|vnd\.microsoft\.icon);base64,[a-z0-9+/=\s]+$/i.test(v)) return v;
  if (/^(\.\.\/|\/)?[a-z0-9_\-./]+$/i.test(v) && !v.startsWith('//')) return v;
  return fallback;
}

// Auth Guard check: Redirect to login.html if not authenticated
export async function requireAuth(allowedRoles = []) {
  try {
    currentUser = await getCurrentUser();
    if (!currentUser) {
      window.location.href = 'login.html';
      return null;
    }

    // Inject user profile details into top navbar
    const userNameEl = document.querySelector('.user-name');
    const userRoleEl = document.querySelector('.user-role');
    const userAvatarEl = document.querySelector('.user-avatar');

    if (userNameEl) userNameEl.textContent = currentUser.name || currentUser.email;
    if (userRoleEl) userRoleEl.textContent = currentUser.role;
    if (userAvatarEl && currentUser.photo) {
      userAvatarEl.src = safeAdminAssetUrl(currentUser.photo, '../assets/images/favicon.png');
    }

    // Check Role authorization
    if (allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
      if (typeof Swal !== 'undefined') {
        await Swal.fire({
          icon: 'error',
          title: 'Access Denied',
          text: 'You do not have the required permissions to view this manager.',
          confirmButtonColor: '#ef4444'
        });
      } else {
        alert("Access Denied: You do not have permissions for this page.");
      }
      window.location.href = 'dashboard.html';
      return null;
    }

    return currentUser;
  } catch (error) {
    console.error("Auth Guard check error:", error);
    window.location.href = 'login.html';
    return null;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const logoutBtns = document.querySelectorAll('.action-logout');
  logoutBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();

      const confirmLogout = () => {
        if (typeof Swal !== 'undefined') {
          return Swal.fire({
            title: 'Logout Dashboard?',
            text: 'You will need to sign in again to access managers.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#1abc9c',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Yes, Sign Out'
          });
        }
        return Promise.resolve({ isConfirmed: confirm("Confirm dashboard logout?") });
      };

      const result = await confirmLogout();
      if (result.isConfirmed || result.value) {
        await logoutUser();
        window.location.href = 'login.html';
      }
    });
  });

  // Highlight active sidebar links (treat edit-blog.html as part of blogs.html)
  const rawPath = window.location.pathname.split('/').pop() || 'dashboard.html';
  const currentPath = rawPath === 'edit-blog.html' ? 'blogs.html' : rawPath;
  document.querySelectorAll('.sidebar-link').forEach(link => {
    const linkPath = link.getAttribute('href');
    link.classList.toggle('active', linkPath === currentPath);
  });

  loadAdminLogo();
});

async function loadAdminLogo() {
  try {
    const settingsObj = await getDocument('settings', 'config');
    if (!settingsObj) return;

    document.querySelectorAll('img.logo-img, img.sidebar-logo').forEach(el => {
      let logoSrc = safeAdminAssetUrl(settingsObj.logo, 'assets/images/logo.png');
      if (!logoSrc.startsWith('http') && !logoSrc.startsWith('data:') && !logoSrc.startsWith('../') && !logoSrc.startsWith('/')) {
        logoSrc = '../' + logoSrc;
      }
      el.src = logoSrc;
    });

    let favSrc = safeAdminAssetUrl(settingsObj.favicon, 'assets/images/favicon.png');
    if (!favSrc.startsWith('http') && !favSrc.startsWith('data:') && !favSrc.startsWith('../') && !favSrc.startsWith('/')) {
      favSrc = '../' + favSrc;
    }

    const faviconEl = document.querySelector('link[rel="icon"]');
    if (faviconEl) {
      faviconEl.href = favSrc;
    }

    // Only use favicon as fallback avatar when the user profile has no custom photo
    if (!currentUser || !currentUser.photo) {
      document.querySelectorAll('img.user-avatar').forEach(el => {
        el.src = favSrc;
      });
    }
  } catch (e) {
    console.error("Error loading logo in admin:", e);
  }
}

// Load stats counters for the Dashboard overview (respects RBAC so non-admin roles don't trigger permission errors)
export async function loadDashboardStats() {
  try {
    const isAdminRole = currentUser && ['Super Admin', 'Admin'].includes(currentUser.role);

    const [blogs, countries, services, enquiries, tracking] = await Promise.all([
      getCollection('blogs'),
      getCollection('countries'),
      getCollection('services'),
      isAdminRole ? getCollection('enquiries') : Promise.resolve([]),
      getCollection('tracking')
    ]);

    const injectText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    injectText('stat-blogs', blogs.length);
    injectText('stat-countries', countries.length);
    injectText('stat-services', services.length);
    injectText('stat-enquiries', isAdminRole ? enquiries.length : '—');
    injectText('stat-pending-enquiries', isAdminRole ? enquiries.filter(e => e.status === 'new').length : '—');
    injectText('stat-tracking', tracking.filter(t => t.status !== 'delivered').length);

    return { blogs, enquiries, isAdminRole };
  } catch (error) {
    console.error("Error loading dashboard metrics:", error);
    return { blogs: [], enquiries: [], isAdminRole: false };
  }
}
