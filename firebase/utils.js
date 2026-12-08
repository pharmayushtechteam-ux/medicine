// firebase/utils.js

// Escape untrusted text for safe HTML interpolation (prevents Stored & DOM XSS)
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Sanitize rich HTML authored in CKEditor (allows formatting/tables/links while stripping scripts & event handlers)
export function sanitizeRichHtml(dirtyHtml) {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') return '';
  if (typeof DOMParser === 'undefined') return escapeHtml(dirtyHtml);

  const doc = new DOMParser().parseFromString(dirtyHtml, 'text/html');
  const blockedTags = 'script, style, iframe, object, embed, form, input, button, textarea, select, meta, link, base';
  doc.querySelectorAll(blockedTags).forEach(el => el.remove());

  doc.body.querySelectorAll('*').forEach(el => {
    Array.from(el.attributes).forEach(attr => {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim();
      if (name.startsWith('on') || name === 'srcdoc') {
        el.removeAttribute(attr.name);
      } else if ((name === 'href' || name === 'src' || name === 'xlink:href') && /^(javascript:|vbscript:|data:text\/html)/i.test(val)) {
        el.removeAttribute(attr.name);
      }
    });
    if (el.tagName === 'A' && el.getAttribute('target') === '_blank') {
      el.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return doc.body.innerHTML;
}

// Generate slug from text
export function generateSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
    .replace(/\-\-+/g, '-')         // Replace multiple - with single -
    .replace(/^-+/, '')             // Trim - from start
    .replace(/-+$/, '');            // Trim - from end
}

// Generate random tracking number: MC-YYYY-RANDOM (e.g. MC-2026-123456)
export function generateTrackingNumber() {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `MC-${year}-${rand}`;
}

// Format Date
export function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return 'N/A';
  const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
  return parsed.toLocaleDateString('en-US', options);
}

// Export array of objects to CSV safely (uses Blob to prevent '#' truncation and guards against formula injection)
export function exportToCSV(data, filename = 'export.csv') {
  if (!data || !data.length) {
    console.warn("No data to export");
    return;
  }
  const headers = Array.from(
    data.reduce((set, row) => {
      Object.keys(row || {}).forEach(k => set.add(k));
      return set;
    }, new Set())
  );

  const sanitizeCell = (raw) => {
    let val = raw;
    if (typeof val === 'object' && val !== null) {
      val = JSON.stringify(val);
    }
    let str = String(val === undefined || val === null ? '' : val);
    // Neutralize spreadsheet formula triggers while preserving international phone numbers (+91...)
    if (/^[=@\t\r]/.test(str) || /^[+-][A-Za-z]/.test(str)) {
      str = "'" + str;
    }
    return `"${str.replace(/"/g, '""')}"`;
  };

  const csvRows = [
    headers.map(sanitizeCell).join(','),
    ...data.map(row => headers.map(fieldName => sanitizeCell(row[fieldName])).join(','))
  ];

  const blob = new Blob(['\uFEFF' + csvRows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
