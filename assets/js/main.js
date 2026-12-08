// assets/js/main.js
import { getDocument } from '../../firebase/firestore.js';
import { createEnquiry } from '../../firebase/enquiries.js';
import { uploadFile } from '../../firebase/storage.js';
import { applySEO } from '../../firebase/seo.js';
import { getCountries } from '../../firebase/countries.js';

let globalSettings = null;

const defaultSettings = {
  phone: "+91 77364 89347",
  email: "medicinecourierpro@gmail.com",
  address: "Cochin, Kerala, India",
  whatsapp: "+91 77364 89347",
  logo: "assets/images/logo.png",
  favicon: "assets/images/favicon.png",
  facebook: "https://facebook.com/medicinecourierpro",
  instagram: "https://instagram.com/medicinecourierpro",
  linkedin: "https://linkedin.com/company/medicinecourierpro",
  youtube: "https://youtube.com/medicinecourierpro",
  footerText: "Global Lifeline Logistics. Delivering health and wellness globally with integrity, custom compliance, and temperature-controlled logistics."
};

// Strict URL sanitizer for external profile links (blocks javascript:, data:, and // protocol-relative URLs)
function safeExternalUrl(value, fallback = '') {
  if (!value || typeof value !== 'string') return fallback;
  const v = value.trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(v)) return v;
  return fallback;
}

// Strict URL sanitizer for image/icon assets (blocks svg data: scripts and javascript: URIs)
function safeAssetUrl(value, fallback) {
  if (!value || typeof value !== 'string') return fallback;
  const v = value.trim();
  if (/^https?:\/\/[^\s"'<>]+$/i.test(v)) return v;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|x-icon|vnd\.microsoft\.icon);base64,[a-z0-9+/=\s]+$/i.test(v)) return v;
  if (/^(\.\.\/|\/)?[a-z0-9_\-./]+$/i.test(v) && !v.startsWith('//')) return v;
  return fallback;
}

function getStoredSettings() {
  try {
    const cached = localStorage.getItem('mc_cached_settings');
    if (cached) {
      return { ...defaultSettings, ...JSON.parse(cached) };
    }
  } catch (e) {}
  return defaultSettings;
}

function applySettingsToDOM(settings) {
  if (!settings) return;
  globalSettings = settings;

  const isAdmin = window.location.pathname.includes('/admin/');

  // Logo (target only <img> elements, never <link rel="icon">)
  document.querySelectorAll('img.logo-img').forEach(el => {
    let logoSrc = safeAssetUrl(settings.logo, 'assets/images/logo.png');
    if (isAdmin && !logoSrc.startsWith('http') && !logoSrc.startsWith('data:') && !logoSrc.startsWith('../') && !logoSrc.startsWith('/')) {
      logoSrc = '../' + logoSrc;
    }
    if (el.getAttribute('src') !== logoSrc) el.src = logoSrc;
  });

  const faviconEl = document.querySelector('link[rel="icon"]');
  if (faviconEl) {
    let favSrc = safeAssetUrl(settings.favicon, 'assets/images/favicon.png');
    if (isAdmin && !favSrc.startsWith('http') && !favSrc.startsWith('data:') && !favSrc.startsWith('../') && !favSrc.startsWith('/')) {
      favSrc = '../' + favSrc;
    }
    if (faviconEl.getAttribute('href') !== favSrc) faviconEl.href = favSrc;
  }

  const phone = String(settings.phone || defaultSettings.phone);
  const email = String(settings.email || defaultSettings.email);

  document.querySelectorAll('.contact-phone').forEach(el => {
    el.textContent = phone;
    if (el.tagName === 'A') {
      el.href = `tel:${phone.replace(/[^0-9+]/g, '')}`;
    }
  });

  document.querySelectorAll('.contact-email').forEach(el => {
    el.textContent = email;
    if (el.tagName === 'A') {
      el.href = `mailto:${encodeURI(email)}`;
    }
  });

  document.querySelectorAll('.contact-address').forEach(el => {
    el.textContent = settings.address || defaultSettings.address;
  });

  if (settings.footerText) {
    document.querySelectorAll('#footer-about-text').forEach(el => {
      el.textContent = settings.footerText;
    });
  }

  const cleanPhone = String(settings.whatsapp || phone).replace(/[^0-9]/g, '');
  const waText = encodeURIComponent('Hello Medicine Courier Pro, I want to inquire about medicine courier services.');

  document.querySelectorAll('.contact-whatsapp').forEach(el => {
    if (el.tagName === 'A') {
      el.href = `https://wa.me/${cleanPhone}?text=${waText}`;
    }
  });

  // Support both admin/settings.html schema (facebook, instagram...) and legacy (socialFacebook...)
  const fb = safeExternalUrl(settings.facebook || settings.socialFacebook);
  const ig = safeExternalUrl(settings.instagram || settings.socialInstagram);
  const li = safeExternalUrl(settings.linkedin || settings.socialLinkedin);
  const yt = safeExternalUrl(settings.youtube || settings.socialYoutube);

  if (fb) document.querySelectorAll('.social-facebook').forEach(el => { el.href = fb; });
  if (ig) document.querySelectorAll('.social-instagram').forEach(el => { el.href = ig; });
  if (li) document.querySelectorAll('.social-linkedin').forEach(el => { el.href = li; });
  if (yt) document.querySelectorAll('.social-youtube').forEach(el => { el.href = yt; });

  // Floating WhatsApp Widget
  let waWidget = document.querySelector('.whatsapp-floating-widget');
  if (!isAdmin && !waWidget) {
    waWidget = document.createElement('a');
    waWidget.className = 'whatsapp-floating-widget';
    waWidget.setAttribute('target', '_blank');
    waWidget.setAttribute('rel', 'noopener noreferrer');
    waWidget.setAttribute('aria-label', 'Chat with us on WhatsApp');
    waWidget.innerHTML = '<i class="fa-brands fa-whatsapp"></i>';
    document.body.appendChild(waWidget);
  }
  if (waWidget && cleanPhone) {
    waWidget.href = `https://wa.me/${cleanPhone}?text=${waText}`;
  }
}

// Strict validation patterns for third-party tag IDs stored in settings/config
const TAWK_ID_RE = /^[a-f0-9]{24}(\/[a-z0-9]{6,12})?$/i;
const GA_ID_RE = /^(G-[A-Z0-9]{4,15}|UA-\d{4,10}-\d{1,4})$/;
const GTM_ID_RE = /^GTM-[A-Z0-9]{4,12}$/;
const GSC_KEY_RE = /^[A-Za-z0-9_-]{10,120}$/;

async function syncSettingsBackground() {
  try {
    const dbSettings = await getDocument('settings', 'config');
    if (!dbSettings) return;

    const merged = { ...defaultSettings, ...dbSettings };
    try {
      localStorage.setItem('mc_cached_settings', JSON.stringify(merged));
    } catch (e) {}
    applySettingsToDOM(merged);

    if (merged.googleSearchConsole && GSC_KEY_RE.test(merged.googleSearchConsole)) {
      let gscMeta = document.querySelector('meta[name="google-site-verification"]');
      if (!gscMeta) {
        gscMeta = document.createElement('meta');
        gscMeta.setAttribute('name', 'google-site-verification');
        document.head.appendChild(gscMeta);
      }
      gscMeta.setAttribute('content', merged.googleSearchConsole);
    }

    if (merged.tawkToPropertyId && TAWK_ID_RE.test(merged.tawkToPropertyId) && !window.Tawk_API) {
      const tawkScript = document.createElement('script');
      tawkScript.async = true;
      tawkScript.src = `https://embed.tawk.to/${merged.tawkToPropertyId}${merged.tawkToPropertyId.includes('/') ? '' : '/default'}`;
      tawkScript.charset = 'UTF-8';
      tawkScript.setAttribute('crossorigin', '*');
      document.head.appendChild(tawkScript);
    }

    if (merged.googleAnalytics && GA_ID_RE.test(merged.googleAnalytics) && !window.gtag) {
      const gaId = merged.googleAnalytics;
      const gaScript = document.createElement('script');
      gaScript.async = true;
      gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(gaScript);

      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', gaId);
    }

    if (merged.googleTagManager && GTM_ID_RE.test(merged.googleTagManager) && !document.getElementById('mc-gtm-loader')) {
      const gtmId = merged.googleTagManager;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const gtmScript = document.createElement('script');
      gtmScript.id = 'mc-gtm-loader';
      gtmScript.async = true;
      gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
      document.head.appendChild(gtmScript);
    }
  } catch (err) {
    console.debug("Settings sync skipped (using cached/default values):", err);
  }
}

// On-demand loader for SweetAlert2
async function getSwal() {
  if (typeof Swal !== 'undefined') return window.Swal;
  if (!document.getElementById('swal2-css')) {
    const link = document.createElement('link');
    link.id = 'swal2-css';
    link.rel = 'stylesheet';
    link.href = 'https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css';
    document.head.appendChild(link);
  }
  await import('https://cdn.jsdelivr.net/npm/sweetalert2@11');
  return window.Swal;
}

// Map current URL pathname to exact SEO document key (never fall back to 'home' on subpages or blog articles)
function resolvePageKey() {
  const path = window.location.pathname.toLowerCase();
  if (path.includes('/blog/') || path.endsWith('/blog-details.html') || path.endsWith('/blog-details')) {
    return null; // Handled dynamically per article in blog-details.html
  }
  const pageName = (path.split('/').pop() || 'index.html').replace(/\.html$/, '');
  const map = {
    '': 'home',
    'index': 'home',
    'about': 'about',
    'services': 'services',
    'countries': 'countries',
    'blog': 'blog',
    'contact': 'contact',
    'tracking': 'tracking',
    'faq': 'faq',
    'privacy': 'privacy',
    'terms': 'terms',
    'refund': 'refund'
  };
  return Object.prototype.hasOwnProperty.call(map, pageName) ? map[pageName] : null;
}

function selectMatchingCountryOption(selectEl, countryParam) {
  if (!selectEl || !countryParam) return false;
  const target = countryParam.trim().toLowerCase();
  for (const option of selectEl.options) {
    if (
      option.value.trim().toLowerCase() === target ||
      option.textContent.trim().toLowerCase() === target
    ) {
      option.selected = true;
      return true;
    }
  }
  return false;
}

async function syncEnquiryCountryDropdown(enquiryForm) {
  const countrySelect = enquiryForm.querySelector('select[name="country"]');
  if (!countrySelect) return;

  const urlParams = new URLSearchParams(window.location.search);
  const countryParam = urlParams.get('country');

  if (countryParam) {
    selectMatchingCountryOption(countrySelect, countryParam);
  }

  try {
    const countries = await getCountries();
    if (Array.isArray(countries) && countries.length > 0) {
      const existingValues = new Set();
      const existingLabels = new Set();
      Array.from(countrySelect.options).forEach(opt => {
        if (opt.value) existingValues.add(opt.value.trim().toLowerCase());
        if (opt.textContent) existingLabels.add(opt.textContent.trim().toLowerCase());
      });

      const otherOpt = Array.from(countrySelect.options).find(opt => opt.value === 'Other');
      countries.forEach(c => {
        const name = String(c.country || '').trim();
        if (!name) return;
        const lower = name.toLowerCase();
        if (!existingValues.has(lower) && !existingLabels.has(lower)) {
          const opt = document.createElement('option');
          opt.value = name;
          opt.textContent = name;
          if (otherOpt) {
            countrySelect.insertBefore(opt, otherOpt);
          } else {
            countrySelect.appendChild(opt);
          }
          existingValues.add(lower);
          existingLabels.add(lower);
        }
      });
    }

    if (countryParam && !selectMatchingCountryOption(countrySelect, countryParam)) {
      const cleanParam = countryParam.trim().slice(0, 80);
      if (cleanParam) {
        const customOpt = document.createElement('option');
        customOpt.value = cleanParam;
        customOpt.textContent = cleanParam;
        customOpt.selected = true;
        const otherOpt = Array.from(countrySelect.options).find(opt => opt.value === 'Other');
        if (otherOpt) {
          countrySelect.insertBefore(customOpt, otherOpt);
        } else {
          countrySelect.appendChild(customOpt);
        }
      }
    }
  } catch (e) {
    console.debug("Country dropdown sync skipped:", e);
  }
}

function initApp() {
  applySettingsToDOM(getStoredSettings());

  const navbar = document.querySelector('.navbar-custom');
  if (navbar) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          navbar.classList.toggle('scrolled', window.scrollY > 50);
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  setupEnquiryForm();
  setupNewsletterForm();
  syncSettingsBackground();

  const pageKey = resolvePageKey();
  if (pageKey) {
    applySEO(pageKey).catch(e => console.debug("SEO fallback:", e));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

function field(formData, name, max) {
  const v = formData.get(name);
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

async function showMessage(icon, title, text) {
  try {
    const swal = await getSwal();
    await swal.fire({ icon, title, text, confirmButtonColor: icon === 'error' ? '#ef4444' : '#1abc9c' });
  } catch (e) {
    alert(`${title}\n\n${text}`);
  }
}

// Handling Enquiry Form submission
function setupEnquiryForm() {
  const enquiryForm = document.getElementById('enquiry-form');
  if (!enquiryForm) return;

  syncEnquiryCountryDropdown(enquiryForm);

  let submitting = false;

  enquiryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    submitting = true;
    const submitBtn = enquiryForm.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    let swalInstance = null;
    try {
      swalInstance = await getSwal();
      swalInstance.fire({
        title: 'Submitting Enquiry...',
        text: 'Please wait while we register your request.',
        allowOutsideClick: false,
        didOpen: () => swalInstance.showLoading()
      });
    } catch (err) {}

    try {
      const formData = new FormData(enquiryForm);
      const enquiryData = {
        name: field(formData, 'name', 120),
        email: field(formData, 'email', 150),
        phone: field(formData, 'phone', 30),
        country: field(formData, 'country', 80),
        medicine: field(formData, 'medicine', 1000),
        message: field(formData, 'message', 5000),
        prescription: ''
      };

      if (!enquiryData.name || !enquiryData.phone || !enquiryData.country || !enquiryData.medicine) {
        throw new Error('Please fill in all required fields.');
      }
      if (enquiryData.phone.length < 3) {
        throw new Error('Please enter a valid phone number.');
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(enquiryData.email)) {
        throw new Error('Please enter a valid email address.');
      }

      const prescriptionFile = formData.get('prescription');
      if (prescriptionFile && typeof prescriptionFile === 'object' && prescriptionFile.size > 0) {
        enquiryData.prescription = await uploadFile(prescriptionFile, 'prescriptions');
      }

      await createEnquiry(enquiryData);

      // Email notification via FormSubmit
      try {
        const targetEmail = (globalSettings && globalSettings.email) || defaultSettings.email;
        const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(targetEmail)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            'Client Name': enquiryData.name,
            'Email Address': enquiryData.email,
            'WhatsApp Phone': enquiryData.phone,
            'Destination Country': enquiryData.country,
            'Medicines Requested': enquiryData.medicine,
            'Additional Details': enquiryData.message,
            'Prescription Uploaded': enquiryData.prescription ? 'Yes (see admin panel)' : 'No',
            _subject: `New Courier Sourcing Enquiry: ${enquiryData.name} (${enquiryData.country})`,
            _template: 'table',
            _replyto: enquiryData.email
          })
        });
        if (!res.ok) console.warn('Email notification failed with status', res.status);
      } catch (emailErr) {
        console.warn("Email notification dispatch error:", emailErr);
      }

      enquiryForm.reset();
      if (swalInstance) swalInstance.close();
      await showMessage(
        'success',
        'Enquiry Submitted Successfully!',
        'Our team will review your requirements and contact you shortly on WhatsApp/Email.'
      );
    } catch (err) {
      console.error("Submission failed:", err);
      if (swalInstance) swalInstance.close();
      const friendly = err && err.message && !/firebase|permission|firestore|storage\//i.test(err.message)
        ? err.message
        : 'We could not submit your enquiry. Please try again, or contact us on WhatsApp.';
      await showMessage('error', 'Submission Failed', friendly);
    } finally {
      submitting = false;
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

// Newsletter subscription handler (collision-safe ID avoids duplicate-update permission errors & email enumeration)
function setupNewsletterForm() {
  const newsletterForm = document.getElementById('newsletter-form');
  if (!newsletterForm) return;

  let subscribing = false;

  newsletterForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (subscribing) return;

    const emailInput = newsletterForm.querySelector('input[type="email"]');
    const email = emailInput ? emailInput.value.trim().toLowerCase().slice(0, 150) : '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      await showMessage('warning', 'Invalid Email', 'Please enter a valid email address.');
      return;
    }

    subscribing = true;
    try {
      const { saveDocument } = await import('../../firebase/firestore.js');
      const rand = (typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2)
      ).replace(/-/g, '').slice(0, 10);
      const id = `sub_${Date.now()}_${rand}`;
      await saveDocument('subscribers', id, { email }, false);
      await showMessage('success', 'Subscribed!', 'Thank you for subscribing to our newsletter.');
      newsletterForm.reset();
    } catch (err) {
      console.error('Newsletter subscribe failed:', err);
      await showMessage('error', 'Something went wrong', 'Please try again later.');
    } finally {
      subscribing = false;
    }
  });
}
