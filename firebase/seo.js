// firebase/seo.js
import { useMock } from './firebase-config.js';
import { getCollection, getDocument, saveDocument } from './firestore.js';

const COLLECTION = 'seo';

const defaultSEOConfigs = [
  {
    id: 'home',
    title: 'Medicine Courier Pro | Ship Medicines from India Worldwide',
    description: 'We source and courier prescription, ayurvedic, homeopathic, and cold-chain medicines from India to USA, UK, Canada, Australia, UAE and worldwide.',
    keywords: 'medicine courier, international medicine delivery, ship medicines from india, cold chain shipping, ayurvedic courier',
    ogImage: window.location.origin + '/assets/images/og-cover.jpg',
    canonicalUrl: window.location.origin + '/',
    schemaMarkup: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      "name": "Medicine Courier Pro",
      "description": "International medicine courier service shipping prescription drugs, cold-chain biologics, vaccines, and Ayurvedic products from India to 120+ countries.",
      "url": window.location.origin + "/",
      "telephone": "+91 77364 89347",
      "email": "medicinecourierpro@gmail.com",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Cochin",
        "addressRegion": "Kerala",
        "addressCountry": "IN"
      },
      "sameAs": [
        "https://facebook.com/medicinecourierpro",
        "https://instagram.com/medicinecourierpro",
        "https://linkedin.com/company/medicinecourierpro",
        "https://youtube.com/medicinecourierpro"
      ]
    }, null, 2)
  },
  {
    id: 'about',
    title: 'About Us | Medicine Courier Pro',
    description: 'Dedicated medicine logistics partners supplying globally compliant medication shipments since 2018.',
    keywords: 'about medicine courier, secure pharmaceutical delivery, compliance customs',
    ogImage: window.location.origin + '/assets/images/og-cover.jpg',
    canonicalUrl: window.location.origin + '/about.html'
  },
  {
    id: 'services',
    title: 'Our Logistics Services | Medicine Courier Pro',
    description: 'From biological cold chain courier to prescription fulfillment and Ayurvedic courier.',
    keywords: 'cold chain medicine, homeopathic delivery, prescription ship',
    ogImage: window.location.origin + '/assets/images/og-cover.jpg',
    canonicalUrl: window.location.origin + '/services.html'
  },
  {
    id: 'countries',
    title: 'Countries We Deliver To | Medicine Courier Pro',
    description: 'Get medicine couriered directly to USA, UK, Canada, UAE, Australia, and more with customs clearance handling.',
    keywords: 'medicine courier to usa, send medicine to uk, medicine courier australia',
    ogImage: window.location.origin + '/assets/images/og-cover.jpg',
    canonicalUrl: window.location.origin + '/countries.html'
  },
  {
    id: 'blog',
    title: 'Health & Pharmacy Shipping Blog | Medicine Courier Pro',
    description: 'Stay updated with global medicine customs, international drug shipping tips, and temperature-controlled cold chain logistics guidelines.',
    keywords: 'pharmaceutical blog, medicine shipping tips, customs guidance',
    ogImage: window.location.origin + '/assets/images/og-cover.jpg',
    canonicalUrl: window.location.origin + '/blog.html'
  },
  {
    id: 'contact',
    title: 'Contact Us & Book Courier | Medicine Courier Pro',
    description: 'Submit an enquiry and receive a free quote for international medicine courier delivery.',
    keywords: 'contact medicine courier, medicine shipping quote, international medicine delivery',
    ogImage: window.location.origin + '/assets/images/og-cover.jpg',
    canonicalUrl: window.location.origin + '/contact.html'
  }
];

// FIX #11: Only seed mock SEO data into localStorage when running in mock mode;
// clean up stale localStorage entries on the live Firebase site.
const SEO_CONFIG_VERSION = 'v2';
try {
  if (useMock) {
    if (localStorage.getItem('mc_db_seo_ver') !== SEO_CONFIG_VERSION) {
      localStorage.setItem('mc_db_seo', JSON.stringify(defaultSEOConfigs));
      localStorage.setItem('mc_db_seo_ver', SEO_CONFIG_VERSION);
    }
  } else {
    localStorage.removeItem('mc_db_seo');
    localStorage.removeItem('mc_db_seo_ver');
  }
} catch (e) {}

export async function getSEO(pageKey) {
  if (!pageKey) return null;
  return getDocument(COLLECTION, pageKey);
}

export async function saveSEO(pageKey, seoData) {
  const existing = await getDocument(COLLECTION, pageKey);
  return saveDocument(COLLECTION, pageKey, seoData, !!existing);
}

export async function getAllSEO() {
  return getCollection(COLLECTION);
}

function setMetaTag(attrName, attrValue, content) {
  if (!content) return;
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

// Injects SEO metadata dynamically into head tags when a matching SEO doc exists
export async function applySEO(pageKey) {
  if (!pageKey) return;
  try {
    const seo = await getSEO(pageKey);
    if (!seo) return;

    if (seo.title) {
      document.title = seo.title;
    }

    if (seo.description) {
      setMetaTag('name', 'description', seo.description);
    }

    if (seo.keywords) {
      setMetaTag('name', 'keywords', seo.keywords);
    }

    const resolvedUrl = seo.canonicalUrl || window.location.href.split('#')[0];

    // OpenGraph & Twitter Cards
    setMetaTag('property', 'og:title', seo.title || document.title);
    setMetaTag('property', 'og:description', seo.description || '');
    setMetaTag('property', 'og:image', seo.ogImage || '');
    setMetaTag('property', 'og:url', resolvedUrl);
    setMetaTag('property', 'og:type', 'website');

    setMetaTag('name', 'twitter:title', seo.title || document.title);
    setMetaTag('name', 'twitter:description', seo.description || '');
    setMetaTag('name', 'twitter:image', seo.ogImage || '');
    setMetaTag('name', 'twitter:url', resolvedUrl);

    // Canonical Link
    if (seo.canonicalUrl) {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', seo.canonicalUrl);
    }

    // JSON-LD Structured Schema (target only base static ld+json, never dynamic page-specific schemas)
    if (seo.schemaMarkup) {
      let schemaScript = document.querySelector('script[type="application/ld+json"]:not([id])');
      if (!schemaScript) {
        schemaScript = document.createElement('script');
        schemaScript.setAttribute('type', 'application/ld+json');
        document.head.appendChild(schemaScript);
      }
      try {
        const parsed = typeof seo.schemaMarkup === 'string'
          ? JSON.parse(seo.schemaMarkup)
          : seo.schemaMarkup;
        schemaScript.textContent = JSON.stringify(parsed, null, 2);
      } catch (err) {
        console.warn("Invalid schema markup JSON", err);
      }
    }
  } catch (err) {
    console.error("Error applying SEO metadata", err);
  }
}
