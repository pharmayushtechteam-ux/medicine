// firebase/firestore.js
import { getFirebase, useMock } from './firebase-config.js';
import { 
  collection, 
  getDocs, 
  query, 
  orderBy, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Setup Mock DB Keys
const MOCK_DB_PREFIX = 'mc_db_';

// Default data templates
const defaultServices = [
  {
    id: 'int-medicine-courier',
    title: 'International Medicine Courier',
    slug: 'international-medicine-courier',
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80',
    description: 'Reliable and secure international delivery of essential life-saving medicines directly to your doorstep. We handle all custom documentations.',
    icon: 'fa-globe',
    seoTitle: 'International Medicine Courier Services | Medicine Courier Pro',
    seoDescription: 'Send medicines internationally with ease. Fast, secure, and temperature-controlled medicine courier services worldwide.'
  },
  {
    id: 'ayurvedic-medicines',
    title: 'Ayurvedic Medicines Delivery',
    slug: 'ayurvedic-medicines-delivery',
    image: 'https://images.unsplash.com/photo-1611082224844-aa59d24685db?auto=format&fit=crop&w=600&q=80',
    description: 'Specialized shipping services for herbal extracts, powders, and organic Ayurvedic supplements with custom-compliant labeling.',
    icon: 'fa-leaf',
    seoTitle: 'Ayurvedic Medicine Courier Services | Medicine Courier Pro',
    seoDescription: 'Global shipping for Ayurvedic and herbal medicines. Fully compliant packaging and customs clearing.'
  },
  {
    id: 'homeopathic-medicines',
    title: 'Homeopathic Medicines Shipping',
    slug: 'homeopathic-medicines-shipping',
    image: 'https://images.unsplash.com/photo-1512438248247-f0f2a5a8b7f0?auto=format&fit=crop&w=600&q=80',
    description: 'Delicate handling and prompt shipping for liquid homeopathic dilutions, pills, and global remedies.',
    icon: 'fa-vial',
    seoTitle: 'Homeopathic Medicine Courier | Medicine Courier Pro',
    seoDescription: 'Secure worldwide shipping for homeopathic liquids and pills. Safe transit with protective packaging.'
  },
  {
    id: 'prescription-medicines',
    title: 'Prescription Medicines Courier',
    slug: 'prescription-medicines-courier',
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80',
    description: 'Express shipping for prescription medications. End-to-end encrypted dispatch verifying prescription legitimacy at custom boundaries.',
    icon: 'fa-file-prescription',
    seoTitle: 'Prescription Drug Courier | Medicine Courier Pro',
    seoDescription: 'Fast shipping for prescription drugs. Verification checks and temperature monitoring in transit.'
  },
  {
    id: 'cold-chain-shipping',
    title: 'Cold Chain Shipping',
    slug: 'cold-chain-shipping',
    image: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&w=600&q=80',
    description: 'Temperature-controlled logistics (2°C - 8°C) for insulin, vaccines, oncology drugs, and heat-sensitive biological products.',
    icon: 'fa-snowflake',
    seoTitle: 'Cold Chain Vaccine & Insulin Shipping | Medicine Courier Pro',
    seoDescription: 'Temperature-controlled pharma logistics. Insulated packaging with gel packs for cold chain shipping.'
  },
  {
    id: 'medicine-procurement',
    title: 'Medicine Procurement & Delivery',
    slug: 'medicine-procurement-delivery',
    image: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=600&q=80',
    description: 'Need a specific medicine not available locally? We procure it from certified pharmacies and courier it to you.',
    icon: 'fa-shopping-cart',
    seoTitle: 'Medicine Sourcing & Procurement | Medicine Courier Pro',
    seoDescription: 'We help source and procure hard-to-find prescription medications and ship them globally.'
  }
];

const defaultCountries = [
  {
    id: 'usa',
    country: 'USA',
    slug: 'usa',
    banner: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1200&q=80',
    description: 'Hassle-free shipping of critical medications to the United States. Full FDA-compliant handling and customs clearing service included.',
    documents: ['Valid Doctor Prescription (US/Indian)', 'Patient ID Proof (Passport/Driving License)', 'Letter of Authorization', 'FDA Form 5106 (if requested)'],
    deliveryTime: '4 - 6 Business Days',
    pricing: [
      { weight: '0.5 kg', price: '$45' },
      { weight: '1.0 kg', price: '$65' },
      { weight: '2.0 kg', price: '$95' },
      { weight: 'Above 2.0 kg', price: 'Contact for Quote' }
    ],
    faq: [
      { q: 'Can I send OTC medicines to USA?', a: 'Yes, but they must be in original retail packaging with clear English ingredient labels.' },
      { q: 'Do you clear FDA custom queries?', a: 'Yes, our custom clearance team manages queries regarding patient imports.' }
    ],
    seoTitle: 'Medicine Courier to USA - Send Medicines from India | Medicine Courier Pro',
    seoDescription: 'Fast and secure medicine courier to USA. Custom documentation and FDA guidelines handled by experts.'
  },
  {
    id: 'uk',
    country: 'United Kingdom',
    slug: 'uk',
    banner: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80',
    description: 'Efficient courier transit for medicine delivery across all regions of the United Kingdom under MHRA regulations.',
    documents: ['Original Prescription', 'Invoice Copy', 'ID Proof of Consignee'],
    deliveryTime: '3 - 5 Business Days',
    pricing: [
      { weight: '0.5 kg', price: '£35' },
      { weight: '1.0 kg', price: '£50' },
      { weight: '2.0 kg', price: '£75' }
    ],
    faq: [
      { q: 'What is the maximum supply I can send?', a: 'Under MHRA guidelines, a personal supply of up to 3 months is permitted.' }
    ],
    seoTitle: 'Medicine Courier to UK - Speed Medicine Delivery | Medicine Courier Pro',
    seoDescription: 'Send life-saving medicines from India to UK. Secure logistics, temperature monitoring, and quick customs clearing.'
  },
  {
    id: 'australia',
    country: 'Australia',
    slug: 'australia',
    banner: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1200&q=80',
    description: 'Compliant shipping under the TGA Personal Importation Scheme. Full custom clearance for Australia.',
    documents: ['TGA Compliant Prescription', 'Importer Declaration', 'Passport Copy'],
    deliveryTime: '5 - 7 Business Days',
    pricing: [
      { weight: '0.5 kg', price: 'A$65' },
      { weight: '1.0 kg', price: 'A$90' },
      { weight: '2.0 kg', price: 'A$130' }
    ],
    faq: [
      { q: 'Is a prescription mandatory?', a: 'Yes. The Therapeutic Goods Administration (TGA) strictly mandates prescriptions for therapeutic imports.' }
    ],
    seoTitle: 'Medicine Courier to Australia | Medicine Courier Pro',
    seoDescription: 'Reliable medicine shipping services to Australia. Compliant with TGA guidelines for prescription imports.'
  },
  {
    id: 'uae',
    country: 'UAE',
    slug: 'uae',
    banner: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80',
    description: 'Fast medicine courier to Dubai, Abu Dhabi, and other Emirates. Quick Ministry of Health (MOH) clearance approval checks.',
    documents: ['MOH Import Permit (if restricted)', 'Valid Prescription', 'Emirates ID copy'],
    deliveryTime: '2 - 4 Business Days',
    pricing: [
      { weight: '0.5 kg', price: 'AED 120' },
      { weight: '1.0 kg', price: 'AED 180' },
      { weight: '2.0 kg', price: 'AED 260' }
    ],
    faq: [
      { q: 'How do I obtain MOH approval?', a: 'We assist with uploading the prescription to the MOH portal for import permit approvals.' }
    ],
    seoTitle: 'Express Medicine Courier to UAE | Medicine Courier Pro',
    seoDescription: 'Send medicines from India to UAE (Dubai, Abu Dhabi). Quick 2-4 days express delivery.'
  },
  {
    id: 'canada',
    country: 'Canada',
    slug: 'canada',
    banner: 'https://images.unsplash.com/photo-1507608869274-d3177c8bb4c7?auto=format&fit=crop&w=1200&q=80',
    description: 'Shipments to Canada undergo strict customs checks by Health Canada. Personal importation of prescription drugs is permitted under clear physician specifications.',
    documents: ["Doctor's Prescription", "Consignee ID Proof", "Detailed Packaging List"],
    deliveryTime: '4 - 7 Business Days',
    pricing: [
      { weight: '0.5 kg', price: '$48' },
      { weight: '1.0 kg', price: '$68' },
      { weight: '2.0 kg', price: '$98' }
    ],
    faq: [
      { q: 'Are OTC health supplements allowed in Canada?', a: 'Yes, health supplements with clear English ingredient labels are permitted for personal use.' }
    ],
    seoTitle: 'Medicine Courier to Canada - Sourcing & Delivery | Medicine Courier Pro',
    seoDescription: 'Send medicines from India to Canada. Safe, temperature-monitored courier compliant with Health Canada guidelines.'
  },
  {
    id: 'germany',
    country: 'Germany',
    slug: 'germany',
    banner: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=1200&q=80',
    description: 'Medication delivery to Germany is subject to strict European Union customs and BfArM regulations. Clear translations of prescriptions speed up customs checks.',
    documents: ['English/German Doctor Prescription', 'Patient ID & Authorization', 'Invoice with Batch Records'],
    deliveryTime: '4 - 6 Business Days',
    pricing: [
      { weight: '0.5 kg', price: '€42' },
      { weight: '1.0 kg', price: '€58' },
      { weight: '2.0 kg', price: '€82' }
    ],
    faq: [
      { q: 'Can I import Melatonin or herbal supplements?', a: 'Some supplements are classified as medicines in Germany. We verify compliance before dispatch.' }
    ],
    seoTitle: 'Medicine Courier to Germany | Medicine Courier Pro',
    seoDescription: 'Worldwide express delivery of critical prescription medicines to Germany. Fully EU custom cleared.'
  },
  {
    id: 'singapore',
    country: 'Singapore',
    slug: 'singapore',
    banner: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=80',
    description: 'Fast and compliant delivery of medicines to Singapore. HSA (Health Sciences Authority) regulations permit personal imports up to a 3-month supply.',
    documents: ['Valid Prescription', 'Patient ID (NRIC/FIN)', 'Invoice Copy'],
    deliveryTime: '3 - 5 Business Days',
    pricing: [
      { weight: '0.5 kg', price: 'SGD 60' },
      { weight: '1.0 kg', price: 'SGD 85' },
      { weight: '2.0 kg', price: 'SGD 120' }
    ],
    faq: [
      { q: 'Do you need HSA approval for personal use imports?', a: 'For standard prescription drugs under a 3-month supply, HSA approval is not required if accompanied by a valid prescription.' }
    ],
    seoTitle: 'Medicine Courier to Singapore | Medicine Courier Pro',
    seoDescription: 'Ship prescription, Ayurvedic, and homeopathic medicines to Singapore. Fast 3-5 days delivery.'
  },
  {
    id: 'japan',
    country: 'Japan',
    slug: 'japan',
    banner: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
    description: 'Personal importation of medicine to Japan is regulated under the Yakkan Shoumei import certificate scheme. We assist in filing for customs clearances.',
    documents: ['Doctor Prescription', 'Yakkan Shoumei (if requested)', 'Consignee ID'],
    deliveryTime: '4 - 6 Business Days',
    pricing: [
      { weight: '0.5 kg', price: 'JPY 6,500' },
      { weight: '1.0 kg', price: 'JPY 9,000' },
      { weight: '2.0 kg', price: 'JPY 13,000' }
    ],
    faq: [
      { q: 'How long can I import medications for?', a: 'Up to a 1-month supply of prescription drugs can be imported without filing a Yakkan Shoumei.' }
    ],
    seoTitle: 'Medicine Courier to Japan | Medicine Courier Pro',
    seoDescription: 'Deliver essential medicine shipments from India to Japan safely and securely under customs regulations.'
  },
  {
    id: 'kuwait',
    country: 'Kuwait',
    slug: 'kuwait',
    banner: 'https://images.unsplash.com/photo-1541417904950-b855846fe074?auto=format&fit=crop&w=1200&q=80',
    description: 'Secure shipping of lifesaving drugs and Ayurvedic remedies to Kuwait. Subject to Ministry of Health (MOH) import controls.',
    documents: ['MOH Approval Letter (if restricted)', 'Doctor Prescription', 'Civil ID copy'],
    deliveryTime: '3 - 5 Business Days',
    pricing: [
      { weight: '0.5 kg', price: 'KWD 15' },
      { weight: '1.0 kg', price: 'KWD 22' },
      { weight: '2.0 kg', price: 'KWD 32' }
    ],
    faq: [
      { q: 'Are homeopathic liquids permitted in Kuwait?', a: 'Yes, liquid dilutions are permitted with a medical prescription.' }
    ],
    seoTitle: 'Medicine Courier to Kuwait | Medicine Courier Pro',
    seoDescription: 'Reliable pharmaceutical shipping to Kuwait. Door-to-door courier service with full documentation.'
  },
  {
    id: 'qatar',
    country: 'Qatar',
    slug: 'qatar',
    banner: 'https://images.unsplash.com/photo-1569531855242-70b70c5cc7c3?auto=format&fit=crop&w=1200&q=80',
    description: 'Compliant medicine logistics to Doha and other regions of Qatar, clearing customs matching Qatari Ministry of Public Health standards.',
    documents: ['Patient QID copy', 'Official Doctor Prescription', 'Commercial Invoice'],
    deliveryTime: '3 - 5 Business Days',
    pricing: [
      { weight: '0.5 kg', price: 'QAR 180' },
      { weight: '1.0 kg', price: 'QAR 250' },
      { weight: '2.0 kg', price: 'QAR 350' }
    ],
    faq: [
      { q: 'Can I courier insulin to Qatar?', a: 'Yes, we ship temperature-controlled insulin boxes utilizing validated cold-chain cooling packs.' }
    ],
    seoTitle: 'Express Medicine Courier to Qatar | Medicine Courier Pro',
    seoDescription: 'Courier vital medicines from India to Qatar. MoPH compliant packaging, customs handling, and fast transit.'
  },
  {
    id: 'switzerland',
    country: 'Switzerland',
    slug: 'switzerland',
    banner: 'https://images.unsplash.com/photo-1506012787146-f92b2d7d6d96?auto=format&fit=crop&w=1200&q=80',
    description: 'Delivery of medical imports to Switzerland is governed by Swissmedic rules. Small quantities for personal use are permitted.',
    documents: ['Valid Medical Prescription', 'Consignee ID', 'Packaging Details'],
    deliveryTime: '3 - 5 Business Days',
    pricing: [
      { weight: '0.5 kg', price: 'CHF 45' },
      { weight: '1.0 kg', price: 'CHF 65' },
      { weight: '2.0 kg', price: 'CHF 90' }
    ],
    faq: [
      { q: 'What is the limit for importing medicines into Switzerland?', a: 'Up to a 1-month supply of medications can be imported for personal use under Swissmedic rules.' }
    ],
    seoTitle: 'Medicine Courier to Switzerland | Medicine Courier Pro',
    seoDescription: 'Ship prescription and homeopathic medications from India to Switzerland with full Swissmedic compliance.'
  }
];

const defaultBlogs = [
  {
    id: 'how-to-ship-cold-chain-medicines',
    title: 'How to Ship Temperature-Sensitive Medicines Internationally',
    slug: 'how-to-ship-cold-chain-medicines',
    description: 'Learn about the best packaging standards, cool packs, and safety measures required when shipping cold chain medicines globally.',
    content: '<p>Shipping temperature-sensitive medications like insulin, vaccines, or oncology drugs can be a high-stakes challenge. If the temperature goes out of the prescribed 2°C - 8°C range, the medication can lose its efficacy. Here is how we ensure secure transit:</p><h3>1. Insulated Polyurethane Packaging</h3><p>We use double-walled insulated coolers made from medical-grade polyurethane. These boxes prevent outer ambient temperatures from penetrating the package.</p><h3>2. Conditioned Gel Cool Packs</h3><p>Standard ice packs can freeze the medicine, causing irreversible structural changes in biological drugs. Instead, we use conditioned gel packs that stabilize at 4°C.</p><h3>3. Continuous Temperature Logs</h3><p>A smart USB/Bluetooth logger records temperature logs inside the cargo box continuously from pickup to final dispatch.</p>',
    image: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&w=600&q=80',
    category: 'Cold Chain',
    author: 'Dr. Sarah Mitchell',
    status: 'published',
    seoTitle: 'Guide to Shipping Cold Chain Medicines | Medicine Courier Pro',
    seoDescription: 'Read the complete guide on packing, cooling, and transport logs for shipping cold chain pharmaceutical products.',
    keywords: 'cold chain, medicine courier, insulin shipping, biological transport',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'customs-guide-prescription-medicines',
    title: 'Navigating Customs Rules for Medicine Delivery: A Complete Guide',
    slug: 'customs-guide-prescription-medicines',
    description: 'Customs guidelines differ from country to country. Read this summary to know which documents are mandatory for USA, UK, and Australia.',
    content: '<p>Customs clearance is often the longest step in international medicine deliveries. However, compiling the right documents in advance minimizes customs holds. Here are the core document standards required by major world customs:</p><h3>1. A Legible Prescription</h3><p>The prescription must be signed by a registered practitioner, written in English or officially translated, and state the exact chemical/brand name of the drug matching the package.</p><h3>2. The Patient’s Identity</h3><p>Government-issued ID proofs of the sender and the receiver verify that the shipment is a private personal importation and not meant for commercial distribution.</p><h3>3. Detailed Packing List</h3><p>The commercial invoice must specify: the batch numbers, chemical components, packaging quantity, and active pharmaceutical ingredients (APIs).</p>',
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80',
    category: 'Customs Clearance',
    author: 'David Vance (Customs Expert)',
    status: 'published',
    seoTitle: 'Customs Compliance Guide for Medicine Courier | Medicine Courier Pro',
    seoDescription: 'Avoid custom delays. Learn about required doctor prescriptions, patient IDs, and invoices for shipping drugs.',
    keywords: 'customs rules, medicine shipping documentation, FDA customs, TGA imports',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const defaultFAQs = [
  { id: 'faq-1', question: 'What documents are required to courier medicines?', answer: 'Generally, you need: 1. A original doctor prescription indicating the medicines. 2. Patient ID card copy. 3. Detailed inventory invoice. Our team prepares the export customs formats for you.', category: 'Documentation', sortOrder: 1 },
  { id: 'faq-2', question: 'Can you deliver medicines that require refrigeration?', answer: 'Yes, we specialize in Cold Chain logistics. We package them in thermal insulated boxes using specialized dry ice/gel packs that keep the temperature between 2°C to 8°C for up to 96 hours.', category: 'Services', sortOrder: 2 },
  { id: 'faq-3', question: 'How long does it take to deliver medicines to the USA?', answer: 'Typically, express medicine courier deliveries to the USA take 4 to 6 business days, subject to FDA/customs clearance procedures.', category: 'Delivery', sortOrder: 3 },
  { id: 'faq-4', question: 'Can I track my shipment?', answer: 'Yes, every shipment gets a unique tracking ID. You can track real-time transit logs and milestones on our Tracking page.', category: 'Delivery', sortOrder: 4 }
];

const defaultTestimonials = [
  { id: 'test-1', name: 'Sophia Sterling', country: 'USA', photo: 'https://randomuser.me/api/portraits/women/44.jpg', review: 'Medicine Courier Pro delivered my fathers critical heart medications from India within 4 days. Absolutely brilliant custom clearance support and real-time alerts!', rating: 5 },
  { id: 'test-2', name: 'Rajesh Patel', country: 'UK', photo: 'https://randomuser.me/api/portraits/men/32.jpg', review: 'Very professional. Sourced my Ayurvedic medicines from Kerala, took care of the MHRA customs documentation, and delivered in London without any hassle.', rating: 5 },
  { id: 'test-3', name: 'Marcus Aurelius', country: 'Germany', photo: 'https://randomuser.me/api/portraits/men/85.jpg', review: 'Fantastic cold-chain service! Sent oncology vials that required strict refrigeration. The logs verified that the temperature was maintained at 4°C throughout.', rating: 5 }
];

const defaultPartners = [
  { id: 'p1', name: 'DHL Express', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/DHL_Logo.svg/320px-DHL_Logo.svg.png', website: 'https://dhl.com', displayOrder: 1 },
  { id: 'p2', name: 'FedEx Shipping', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/FedEx_Express_logo.svg/320px-FedEx_Express_logo.svg.png', website: 'https://fedex.com', displayOrder: 2 },
  { id: 'p3', name: 'UPS Global', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/UPS_logo.svg/200px-UPS_logo.svg.png', website: 'https://ups.com', displayOrder: 3 }
];

const defaultTracking = [
  {
    id: 'MC-2026-123456',
    trackingNumber: 'MC-2026-123456',
    customer: 'Dr. Sophia Sterling',
    country: 'USA',
    courier: 'DHL Express',
    status: 'in_transit',
    expectedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    timeline: [
      { date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), status: 'picked_up', title: 'Shipment Picked Up', location: 'Mumbai Warehouse', remarks: 'Package secured in temperature controlled box.' },
      { date: new Date().toISOString(), status: 'customs_clearance', title: 'Customs Clearance in Progress', location: 'Mumbai International Cargo Hub', remarks: 'Prescription documents verified, waiting for airline dispatch.' }
    ]
  },
  {
    id: 'MC-2026-789012',
    trackingNumber: 'MC-2026-789012',
    customer: 'Rajesh Patel',
    country: 'UK',
    courier: 'FedEx Shipping',
    status: 'delivered',
    expectedDelivery: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    timeline: [
      { date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), status: 'picked_up', title: 'Picked Up', location: 'Delhi Hub', remarks: 'Medicines packaging verified and sealed.' },
      { date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), status: 'in_transit', title: 'Customs Cleared', location: 'London Heathrow Airport', remarks: 'Clearance completed under UK MHRA guidelines.' },
      { date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), status: 'delivered', title: 'Shipment Delivered', location: 'London Residence', remarks: 'Delivered directly to patient. Hand signed by receiver.' }
    ]
  }
];

const defaultSettings = {
  logo: 'assets/images/logo.png',
  favicon: 'assets/images/favicon.png',
  phone: '+91 77364 89347',
  email: 'medicinecourierpro@gmail.com',
  whatsapp: '+91 77364 89347',
  facebook: 'https://facebook.com/medicinecourierpro',
  instagram: 'https://instagram.com/medicinecourierpro',
  linkedin: 'https://linkedin.com/company/medicinecourierpro',
  youtube: 'https://youtube.com/medicinecourierpro',
  address: 'Cochin, Kerala, India',
  footerText: 'Global Lifeline Logistics. Delivering health and wellness globally with integrity, custom compliance, and temperature-controlled logistics.'
};

const defaultHomepage = {
  heroTitle: 'Express International Medicine Courier',
  heroSubtitle: 'Delivering Life-Saving Medicines Worldwide from India with Full Custom Documentation Support.',
  heroImage: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=1200&q=80',
  statistics: [
    { label: 'Countries Delivered', value: '120+' },
    { label: 'Happy Patients', value: '15,000+' },
    { label: 'Deliveries Sourced', value: '45,000+' },
    { label: 'Success Rate', value: '99.4%' }
  ],
  whyChooseUs: [
    { title: 'Temperature Insulated', desc: 'Medical grade ice gel-packs maintain 2°C - 8°C cold chain protection.', icon: 'fa-snowflake' },
    { title: 'Customs Expertise', desc: 'End-to-end clearance documentation support under strict global guidelines.', icon: 'fa-file-shield' },
    { title: 'Live Tracking Logs', desc: 'Know the exact transit stage of your critical medicine shipment.', icon: 'fa-route' },
    { title: 'Genuine Procurement', desc: 'We source directly from licensed pharmacies with batch records.', icon: 'fa-prescription-bottle-medical' }
  ]
};

// Seed Mock Data in Local Storage
function initializeMockDB() {
  const seedIfEmpty = (collectionName, defaultData) => {
    const key = MOCK_DB_PREFIX + collectionName;
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify(defaultData));
    }
  };

  seedIfEmpty('services', defaultServices);
  seedIfEmpty('countries', defaultCountries);
  seedIfEmpty('blogs', defaultBlogs);
  seedIfEmpty('faq', defaultFAQs);
  seedIfEmpty('testimonials', defaultTestimonials);
  seedIfEmpty('courierPartners', defaultPartners);
  seedIfEmpty('tracking', defaultTracking);
  seedIfEmpty('settings', defaultSettings);
  seedIfEmpty('homepage', defaultHomepage);
  seedIfEmpty('enquiries', []);

  // Migrate old seeded settings favicon if it matches the old default logo path
  const settingsKey = MOCK_DB_PREFIX + 'settings';
  const settingsData = localStorage.getItem(settingsKey);
  if (settingsData) {
    try {
      const parsed = JSON.parse(settingsData);
      if (parsed.favicon === 'assets/images/logo.png') {
        parsed.favicon = 'assets/images/favicon.png';
        localStorage.setItem(settingsKey, JSON.stringify(parsed));
      }
    } catch(e) {}
  }
}

function cleanupLegacyMockStorage() {
  try {
    const collections = [
      'services', 'countries', 'blogs', 'faq', 'testimonials',
      'courierPartners', 'tracking', 'settings', 'homepage', 'enquiries'
    ];
    collections.forEach(c => localStorage.removeItem(MOCK_DB_PREFIX + c));
  } catch (e) {}
}

if (useMock) {
  initializeMockDB();
} else {
  cleanupLegacyMockStorage();
}

// Core Firestore CRUD Wrapper functions
export async function getCollection(collectionName) {
  const { db, useMock } = await getFirebase();

  if (useMock) {
    const data = localStorage.getItem(MOCK_DB_PREFIX + collectionName);
    return data ? JSON.parse(data) : [];
  } else {
    try {
      const colRef = collection(db, collectionName);
      
      // Attempt ordering for timeline logs or priority listings if requested
      let q = colRef;
      if (collectionName === 'faq') q = query(colRef, orderBy('sortOrder', 'asc'));
      else if (collectionName === 'blogs') q = query(colRef, orderBy('createdAt', 'desc'));
      else if (collectionName === 'enquiries') q = query(colRef, orderBy('createdAt', 'desc'));

      const querySnapshot = await getDocs(q);
      const list = [];
      querySnapshot.forEach((docSnapshot) => {
        list.push({ id: docSnapshot.id, ...docSnapshot.data() });
      });
      return list;
    } catch (e) {
      console.error(`Error fetching collection ${collectionName}:`, e);
      return [];
    }
  }
}

export async function getDocument(collectionName, docId) {
  const { db, useMock } = await getFirebase();

  if (useMock) {
    if (collectionName === 'settings' || collectionName === 'homepage') {
      const data = localStorage.getItem(MOCK_DB_PREFIX + collectionName);
      return data ? JSON.parse(data) : {};
    }
    const items = await getCollection(collectionName);
    return items.find(item => item.id === docId || item.slug === docId) || null;
  } else {
    try {
      const docRef = doc(db, collectionName, docId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (e) {
      console.error(`Error fetching document ${docId} from ${collectionName}:`, e);
      return null;
    }
  }
}

export async function saveDocument(collectionName, docId, data, isUpdate = false) {
  const { db, useMock } = await getFirebase();

  if (useMock) {
    if (collectionName === 'settings' || collectionName === 'homepage') {
      localStorage.setItem(MOCK_DB_PREFIX + collectionName, JSON.stringify(data));
      return true;
    }
    const items = await getCollection(collectionName);
    if (isUpdate) {
      const index = items.findIndex(item => item.id === docId);
      if (index !== -1) {
        items[index] = { ...items[index], ...data, updatedAt: new Date().toISOString() };
      }
    } else {
      const newId = docId || `mock_id_${Date.now()}`;
      items.push({ id: newId, ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    localStorage.setItem(MOCK_DB_PREFIX + collectionName, JSON.stringify(items));
    return true;
  } else {
    try {
      const docRef = doc(db, collectionName, docId);
      if (isUpdate) {
        await updateDoc(docRef, { ...data, updatedAt: new Date().toISOString() });
      } else {
        await setDoc(docRef, { ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      }
      return true;
    } catch (e) {
      console.error(`Error saving document in ${collectionName}:`, e);
      throw e;
    }
  }
}

export async function deleteDocument(collectionName, docId) {
  const { db, useMock } = await getFirebase();

  if (useMock) {
    const items = await getCollection(collectionName);
    const filtered = items.filter(item => item.id !== docId);
    localStorage.setItem(MOCK_DB_PREFIX + collectionName, JSON.stringify(filtered));
    return true;
  } else {
    try {
      const docRef = doc(db, collectionName, docId);
      await deleteDoc(docRef);
      return true;
    } catch (e) {
      console.error(`Error deleting document ${docId} in ${collectionName}:`, e);
      throw e;
    }
  }
}
