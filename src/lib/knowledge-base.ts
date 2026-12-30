export interface FeatureRecommendation {
  id: string;
  name: string;
  description: string;
  category: string;
  priority: "Core" | "Recommended" | "Optional";
  status: "selected" | "rejected" | "pending";
  source: "kb" | "ai" | "custom";
}

export interface ColorPaletteSuggestion {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  rationale: string;
}

export interface DesignRecommendation {
  technologies: string[];
  uiComponents: string[];
  layout: string;
  colorPalettes: ColorPaletteSuggestion[];
}

export interface KBTemplate {
  id: string;
  domain: string;
  keywords: string[];
  summary: string;
  features: Array<{
    name: string;
    description: string;
    category: string;
    priority: "Core" | "Recommended" | "Optional";
  }>;
  technologies: string[];
  uiComponents: string[];
  layout: string;
  colorPalettes: ColorPaletteSuggestion[];
  starterQuestions: string[];
}

export const KNOWLEDGE_BASE: KBTemplate[] = [
  {
    id: "kb-healthcare",
    domain: "Hospital / Clinic / Healthcare",
    keywords: [
      "hospital",
      "clinic",
      "dental",
      "dentist",
      "doctor",
      "patient",
      "medical",
      "health",
      "healthcare",
      "appointment",
      "prescription",
      "pharmacy",
      "telemedicine",
    ],
    summary: "Patient-centric healthcare portal with appointment booking, records, and doctor management.",
    features: [
      { name: "Patient Registration & Profile", description: "Account signup with contact details, emergency contact, and consent forms.", category: "Patients", priority: "Core" },
      { name: "Doctor Appointment Booking", description: "Filter doctors by specialty, view open time slots, and book/reschedule visits.", category: "Scheduling", priority: "Core" },
      { name: "Prescription Management", description: "View issued prescriptions, dosage instructions, and download PDF summaries.", category: "Clinical", priority: "Recommended" },
      { name: "Doctor Directory & Profiles", description: "Specialty pages showing qualifications, clinic hours, and languages spoken.", category: "Public Site", priority: "Core" },
      { name: "Patient & Admin Dashboard", description: "Role-based dashboard for daily appointments, queues, and status updates.", category: "Dashboard", priority: "Recommended" },
      { name: "Automated SMS / Email Reminders", description: "Appointment confirmation and 24-hour reminder notifications.", category: "Notifications", priority: "Optional" },
      { name: "Contact, Map & Emergency Info", description: "Clinic address, opening hours, phone CTA, and embedded location map.", category: "Public Site", priority: "Core" },
    ],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL / Supabase", "Role-based Auth", "Cal/Scheduling API"],
    uiComponents: ["Specialty Filter Bar", "Doctor Profile Cards", "Calendar Slot Picker", "Patient Status Table", "Prescription Preview Modal", "Emergency Call Banner"],
    layout: "Clean top navbar with prominent 'Book Appointment' CTA, trust-focused hero, services grid, doctor directory, patient portal dashboard (sidebar + KPI cards + schedule table).",
    colorPalettes: [
      { name: "Clinical Trust", primary: "#0F766E", secondary: "#0D9488", accent: "#0284C7", background: "#F8FAFC", rationale: "Calm teal and sky tones communicate hygiene, trust, and medical clarity." },
      { name: "Modern Care", primary: "#1E3A8A", secondary: "#3B82F6", accent: "#10B981", background: "#FFFFFF", rationale: "Deep navy with soft emerald accents balances authority and approachability." },
    ],
    starterQuestions: [
      "Do patients need online accounts, or is guest appointment booking enough?",
      "Are there any healthcare privacy/compliance rules (e.g., HIPAA, GDPR) required?",
      "Should prescriptions and medical records be stored inside this app or integrated with an existing EMR?",
    ],
  },
  {
    id: "kb-ecommerce",
    domain: "E-Commerce / Online Store",
    keywords: [
      "shop",
      "store",
      "ecommerce",
      "e-commerce",
      "shopify",
      "product",
      "products",
      "cart",
      "checkout",
      "candle",
      "candles",
      "retail",
      "sell",
      "orders",
      "inventory",
    ],
    summary: "Conversion-focused online storefront with catalog filtering, cart, and payment checkout.",
    features: [
      { name: "Product Catalog & Filters", description: "Category browsing, search, price/tag filters, and variant selectors.", category: "Storefront", priority: "Core" },
      { name: "Product Detail Page", description: "Image gallery, pricing, variants, stock status, and add-to-cart CTA.", category: "Storefront", priority: "Core" },
      { name: "Shopping Cart & Checkout", description: "Persistent slide-over cart with Stripe / Shop Pay checkout integration.", category: "Payments", priority: "Core" },
      { name: "Order Tracking & Notifications", description: "Order confirmation emails and simple status lookup page.", category: "Operations", priority: "Recommended" },
      { name: "Inventory & Admin Panel", description: "Add/edit products, manage stock counts, and process refunds.", category: "Admin", priority: "Recommended" },
      { name: "Promo Codes & Bundles", description: "Discount codes, free-shipping thresholds, and upsell recommendations.", category: "Growth", priority: "Optional" },
      { name: "Reviews & Instagram Feed", description: "Social proof gallery and verified buyer reviews.", category: "Social Proof", priority: "Optional" },
    ],
    technologies: ["Next.js / Shopify", "Tailwind CSS", "Stripe / Shop Pay", "Resend (Emails)", "Cloudinary / CDN"],
    uiComponents: ["Mega Menu", "Product Card Grid", "Slide-over Cart Drawer", "Variant Pill Selector", "Trust Badges Strip", "Checkout Summary"],
    layout: "Announcement bar, sticky header with cart count, full-bleed hero banner, featured collections, filterable product grid, reviews strip, newsletter footer.",
    colorPalettes: [
      { name: "Warm Artisan", primary: "#1C1917", secondary: "#78350F", accent: "#D97706", background: "#FAFAF9", rationale: "Earthy neutrals suit handmade, lifestyle, and boutique retail brands." },
      { name: "Crisp Retail", primary: "#111827", secondary: "#4F46E5", accent: "#10B981", background: "#FFFFFF", rationale: "High-contrast dark ink keeps product photography front and center." },
    ],
    starterQuestions: [
      "How many products and variants (sizes/colors) are launching in version 1?",
      "Which payment gateway and shipping zones/taxes need to be configured?",
      "Who will upload product photos, descriptions, and pricing?",
    ],
  },
  {
    id: "kb-saas",
    domain: "SaaS / Web Application",
    keywords: [
      "saas",
      "b2b",
      "analytics",
      "waitlist",
      "dashboard",
      "startup",
      "software",
      "platform",
      "subscription",
      "pricing",
      "web app",
      "tool",
    ],
    summary: "Modern SaaS marketing site and/or product dashboard with auth, pricing, and core workflows.",
    features: [
      { name: "Hero & Value Proposition", description: "Headline, product preview visual, social proof, and primary CTA.", category: "Marketing", priority: "Core" },
      { name: "Waitlist / Lead Capture Form", description: "Email capture with validation and confirmation state.", category: "Growth", priority: "Core" },
      { name: "Features & Use-Cases Section", description: "Alternating product walkthrough blocks with screenshots/icons.", category: "Marketing", priority: "Core" },
      { name: "Pricing Tiers Table", description: "Monthly/annual toggle with plan comparison and FAQ.", category: "Conversion", priority: "Recommended" },
      { name: "Auth & Onboarding Flow", description: "Email/OAuth signup, workspace setup, and empty states.", category: "Product", priority: "Optional" },
      { name: "Usage Analytics Integration", description: "Event tracking (PostHog/Plausible/GA4) for signups and funnels.", category: "Analytics", priority: "Recommended" },
    ],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Vercel", "Supabase / Postgres", "Stripe Billing"],
    uiComponents: ["Bento Feature Grid", "Pricing Toggle Card", "Interactive Dashboard Mockup", "Logo Cloud", "FAQ Accordion", "Command Palette"],
    layout: "Minimal sticky navbar, centered hero with product screenshot below, logo cloud, bento feature grid, 3-tier pricing table, FAQ, final CTA banner.",
    colorPalettes: [
      { name: "Linear Slate", primary: "#0F172A", secondary: "#4F46E5", accent: "#06B6D4", background: "#F8FAFC", rationale: "Crisp slate with indigo accents feels technical, fast, and credible." },
      { name: "Fresh Signal", primary: "#111827", secondary: "#059669", accent: "#6366F1", background: "#FFFFFF", rationale: "Subtle emerald highlights convey growth and clarity for analytics tools." },
    ],
    starterQuestions: [
      "Is this launch marketing-only (landing + waitlist) or does it include the authenticated app?",
      "Which analytics or CRM tools should waitlist/signup leads flow into?",
      "Will you provide final product copy, screenshots, and pricing tiers?",
    ],
  },
  {
    id: "kb-restaurant",
    domain: "Restaurant / Cafe / Food",
    keywords: [
      "restaurant",
      "bakery",
      "cafe",
      "taco",
      "food",
      "menu",
      "catering",
      "table",
      "reservation",
      "ordering",
      "kitchen",
      "coffee",
    ],
    summary: "Appetite-driven restaurant site featuring digital menu, location/hours, and inquiry or ordering flow.",
    features: [
      { name: "Digital Menu with Categories", description: "Easy-to-update mobile-first menu with dietary tags and prices.", category: "Menu", priority: "Core" },
      { name: "Hours, Location & Map", description: "Clear opening hours, click-to-call phone, and directions link.", category: "Info", priority: "Core" },
      { name: "Catering / Event Inquiry Form", description: "Structured form for date, guest count, and contact details.", category: "Leads", priority: "Recommended" },
      { name: "Photo Gallery", description: "Curated gallery showcasing signature dishes and atmosphere.", category: "Brand", priority: "Recommended" },
      { name: "Table Reservation or Ordering Link", description: "Embed OpenTable/Resy or online ordering checkout flow.", category: "Orders", priority: "Optional" },
    ],
    technologies: ["Next.js", "Tailwind CSS", "CMS (Sanity/Notion)", "Google Maps Embed", "Formspree / Resend"],
    uiComponents: ["Tabbed Menu List", "Dietary Icon Badges", "Hero Food Banner", "Sticky Mobile Call/Order Bar", "Inquiry Form"],
    layout: "Warm editorial hero with quick 'View Menu' & 'Order/Book' buttons, categorized menu section, photo strip, story/about block, hours & map footer.",
    colorPalettes: [
      { name: "Bakery Cream", primary: "#451A03", secondary: "#B45309", accent: "#059669", background: "#FFFBEB", rationale: "Warm cream and espresso tones evoke artisan baking and hospitality." },
      { name: "Vibrant Kitchen", primary: "#18181B", secondary: "#DC2626", accent: "#F59E0B", background: "#FAFAFA", rationale: "Energetic chili-red and amber stimulate appetite and stand out on mobile." },
    ],
    starterQuestions: [
      "Do you need full in-site online ordering with payments, or a link to an existing platform?",
      "How often will menu items and prices change (do you need a self-service CMS)?",
      "Are professional food photos ready, or should we plan a shoot/stock placeholders?",
    ],
  },
  {
    id: "kb-portfolio",
    domain: "Portfolio / Agency / Consulting",
    keywords: [
      "portfolio",
      "photographer",
      "wedding",
      "gallery",
      "consulting",
      "consultant",
      "agency",
      "freelancer",
      "creative",
      "studio",
      "testimonials",
      "calendly",
    ],
    summary: "Editorial showcase website emphasizing visual proof, case studies, and discovery-call booking.",
    features: [
      { name: "Filterable Gallery / Case Studies", description: "Category filters with lightbox or detailed project pages.", category: "Showcase", priority: "Core" },
      { name: "About & Credibility Section", description: "Bio, experience highlights, and press/client logos.", category: "Trust", priority: "Core" },
      { name: "Testimonials Carousel / Grid", description: "Client quotes with names, roles, and project context.", category: "Trust", priority: "Recommended" },
      { name: "Contact Form or Calendly Embed", description: "Frictionless inquiry form or embedded booking calendar.", category: "Leads", priority: "Core" },
      { name: "Services & Packages Overview", description: "Clear summary of offerings and starting engagement scope.", category: "Sales", priority: "Recommended" },
    ],
    technologies: ["Next.js", "Tailwind CSS", "Framer Motion", "Cloudinary / Next Image", "Calendly Embed"],
    uiComponents: ["Masonry Image Grid", "Lightbox Modal", "Testimonial Card", "Minimal Sticky Nav", "Booking Widget"],
    layout: "Whitespace-heavy editorial layout: clean header, strong intro statement, masonry/grid portfolio, client testimonials, about split section, simple booking CTA.",
    colorPalettes: [
      { name: "Editorial Mono", primary: "#0A0A0A", secondary: "#525252", accent: "#A16207", background: "#FFFFFF", rationale: "Timeless monochrome keeps photos and typography unmistakable." },
      { name: "Soft Studio", primary: "#1F2937", secondary: "#6B7280", accent: "#4F46E5", background: "#F9FAFB", rationale: "Airy neutral backdrop ideal for consultants and creative studios." },
    ],
    starterQuestions: [
      "How many portfolio items or case studies should be included at launch?",
      "Are high-resolution images and client testimonials already approved for publishing?",
      "Do you prefer an inquiry form, a Calendly booking link, or both?",
    ],
  },
  {
    id: "kb-fitness",
    domain: "Fitness / Coaching / Wellness",
    keywords: [
      "fitness",
      "coach",
      "coaching",
      "gym",
      "workout",
      "wellness",
      "trainer",
      "yoga",
      "nutrition",
      "programs",
    ],
    summary: "Coaching website designed to showcase transformation programs and convert leads into discovery calls.",
    features: [
      { name: "Programs & Pricing Breakdown", description: "Clear cards outlining coaching tiers, duration, and inclusions.", category: "Offer", priority: "Core" },
      { name: "Discovery Call Booking", description: "Calendly or Cal.com embed for booking intro consultations.", category: "Leads", priority: "Core" },
      { name: "Client Results & Testimonials", description: "Stories, quotes, and transformation highlights.", category: "Trust", priority: "Recommended" },
      { name: "Newsletter / Lead Magnet Signup", description: "Email capture for workout guides or weekly tips.", category: "Growth", priority: "Recommended" },
      { name: "FAQ Section", description: "Handles common objections about schedule, pricing, and equipment.", category: "Conversion", priority: "Optional" },
    ],
    technologies: ["Next.js", "Tailwind CSS", "Calendly / Cal.com", "ConvertKit / Mailchimp", "Vercel"],
    uiComponents: ["Program Tier Cards", "Embedded Calendar", "Transformation Quote Grid", "Email Capture Banner", "FAQ Accordion"],
    layout: "Bold motivational hero, quick benefits bar, program cards, client proof section, trainer bio, discovery call booking section.",
    colorPalettes: [
      { name: "Energetic Slate", primary: "#0F172A", secondary: "#EA580C", accent: "#22C55E", background: "#F8FAFC", rationale: "High-energy orange paired with grounded slate drives action." },
      { name: "Calm Wellness", primary: "#14532D", secondary: "#16A34A", accent: "#D97706", background: "#F7FEE7", rationale: "Natural greens fit holistic health, yoga, and nutrition coaching." },
    ],
    starterQuestions: [
      "Will clients pay online directly, or only book a discovery call first?",
      "Which email newsletter tool should the signup form connect to?",
      "Do you have client testimonials and photos ready to share?",
    ],
  },
  {
    id: "kb-event",
    domain: "Event / Conference / Nonprofit",
    keywords: [
      "event",
      "conference",
      "summit",
      "ticket",
      "tickets",
      "speakers",
      "schedule",
      "sponsors",
      "nonprofit",
      "donation",
      "volunteer",
    ],
    summary: "Time-sensitive event or campaign site built around schedules, registrations, and clear CTAs.",
    features: [
      { name: "Hero with Date, Venue & Primary CTA", description: "Key logistics above the fold with ticket/donate button.", category: "Core", priority: "Core" },
      { name: "Speakers / Team Grid", description: "Photos, roles, bios, and social links.", category: "Content", priority: "Core" },
      { name: "Schedule / Events Calendar", description: "Timeline view of sessions, tracks, or upcoming events.", category: "Content", priority: "Core" },
      { name: "Checkout / Registration Form", description: "Stripe ticket checkout, donation flow, or volunteer signup.", category: "Payments", priority: "Core" },
      { name: "Sponsors & FAQ Section", description: "Tiered sponsor logos and attendee logistics.", category: "Trust", priority: "Recommended" },
    ],
    technologies: ["Next.js", "Tailwind CSS", "Stripe Checkout", "Resend", "Vercel"],
    uiComponents: ["Countdown / Date Banner", "Speaker Bio Cards", "Tabbed Agenda Timeline", "Sponsor Logo Tiers", "Checkout Button"],
    layout: "Sticky header with date + CTA, high-impact hero, agenda timeline, speaker grid, sponsors band, FAQ, checkout/registration footer.",
    colorPalettes: [
      { name: "Stage Pulse", primary: "#1E1B4B", secondary: "#7C3AED", accent: "#F59E0B", background: "#FFFFFF", rationale: "Deep indigo and amber accents give conferences strong visual presence." },
      { name: "Community Impact", primary: "#064E3B", secondary: "#0D9488", accent: "#F97316", background: "#F8FAFC", rationale: "Warm orange CTA on grounded teal encourages donations and signups." },
    ],
    starterQuestions: [
      "Are there multiple ticket tiers, promo codes, or recurring donation options?",
      "Who approves final speaker bios, schedule details, and sponsor logos?",
      "Do attendees need automated confirmation emails or calendar invites?",
    ],
  },
];

export const DEFAULT_KB_TEMPLATE: KBTemplate = {
  id: "kb-generic",
  domain: "General Web Project",
  keywords: [],
  summary: "Structured website or web app tailored around confirmed goals, clean UX, and fast delivery.",
  features: [
    { name: "Responsive Core Pages", description: "Mobile-first layout covering confirmed pages and primary navigation.", category: "Core", priority: "Core" },
    { name: "Lead / Contact Form", description: "Validated form with confirmation message and email delivery.", category: "Conversion", priority: "Core" },
    { name: "Basic SEO & Metadata", description: "Page titles, descriptions, Open Graph tags, and sitemap.", category: "Launch", priority: "Recommended" },
    { name: "Analytics Integration", description: "Lightweight traffic and conversion event tracking.", category: "Growth", priority: "Optional" },
  ],
  technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Vercel"],
  uiComponents: ["Sticky Navigation", "Hero Section", "Feature Grid", "Contact Form", "Footer"],
  layout: "Clean single-column rhythm with sticky header, value-proposition hero, structured content blocks, clear CTA band, and concise footer.",
  colorPalettes: [
    { name: "Neutral Modern", primary: "#0F172A", secondary: "#475569", accent: "#2563EB", background: "#F8FAFC", rationale: "Clean slate neutral with a dependable blue accent works across most industries." },
    { name: "Calm Emerald", primary: "#111827", secondary: "#374151", accent: "#059669", background: "#FFFFFF", rationale: "Balanced monochrome with emerald highlights feels modern and trustworthy." },
  ],
  starterQuestions: [
    "Who is the primary audience, and what single action should they take on the site?",
    "Can you share 2–3 reference websites whose layout and feel you like?",
    "Who will provide final text, images, and brand assets before development begins?",
  ],
};

export interface KBMatchResult {
  template: KBTemplate;
  score: number;
  matchedKeywords: string[];
  isStrongMatch: boolean;
}

/**
 * Searches the predefined knowledge base before calling any paid/external LLM.
 * Returns a strong match when 2+ domain keywords (or 1 exact high-signal term) match.
 */
export function matchKnowledgeBase(query: string): KBMatchResult {
  const lower = query.toLowerCase();
  let best: KBTemplate = DEFAULT_KB_TEMPLATE;
  let bestScore = 0;
  let bestKeywords: string[] = [];

  for (const tpl of KNOWLEDGE_BASE) {
    const matched: string[] = [];
    for (const kw of tpl.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, "i");
      if (re.test(lower)) {
        matched.push(kw);
      }
    }
    const score = matched.length;
    if (score > bestScore) {
      bestScore = score;
      best = tpl;
      bestKeywords = matched;
    }
  }

  return {
    template: best,
    score: bestScore,
    matchedKeywords: bestKeywords,
    isStrongMatch: bestScore >= 1,
  };
}

export function buildRecommendationsFromTemplate(
  tpl: KBTemplate
): {
  features: FeatureRecommendation[];
  design: DesignRecommendation;
  domain: string;
} {
  return {
    domain: tpl.domain,
    features: tpl.features.map((f, idx) => ({
      id: `${tpl.id}-feat-${idx + 1}`,
      name: f.name,
      description: f.description,
      category: f.category,
      priority: f.priority,
      status: f.priority === "Core" ? "selected" : "pending",
      source: "kb",
    })),
    design: {
      technologies: [...tpl.technologies],
      uiComponents: [...tpl.uiComponents],
      layout: tpl.layout,
      colorPalettes: tpl.colorPalettes.map((p) => ({ ...p })),
    },
  };
}
