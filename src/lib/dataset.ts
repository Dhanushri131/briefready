import generatedDataset from "./dataset-generated.json";

/**
 * Extracted from the supplied BriefReady Excel Workbooks:
 *   1. Classification_Rules, Status_Transition_Logic, Classification_Test_Cases
 *   2. BriefReady Domain Knowledge Dataset v2.0 / Expansion v3.1
 *      (Domain_Subdomain_Profiles, Colour_Palette_Catalog, Vague_Terms,
 *       Requirement_Checklist, Constraint_Risk_Catalog, Integration_Catalog)
 *   3. Question Knowledge Base (31 Domains)
 *
 * CRITICAL DATASET RULE:
 * Catalogue entries are SUGGESTIONS only — never mark them Confirmed unless
 * explicitly stated in the client's request or approved via Yes/Custom answer.
 */

export interface ClassificationRule {
  id: string;
  name: string;
  definition: string;
  signal: string;
  doNotDo: string;
  handling: string;
  example: string;
}

export const CLASSIFICATION_RULES: ClassificationRule[] = [
  {
    id: "CLS-R01",
    name: "Confirmed",
    definition: "The client directly states or explicitly approves a requirement, and the stated item itself is identifiable.",
    signal: "Direct wording such as 'I need', 'must include', 'add', 'we require', or an explicit Yes.",
    doNotDo: "Do not infer connected features, integrations, pages, or technical details that were not stated.",
    handling: "Record as Confirmed and retain the exact client wording as evidence.",
    example: "“The clinic website must show doctor profiles.” → Doctor profiles = Confirmed.",
  },
  {
    id: "CLS-R02",
    name: "Unclear",
    definition: "The client mentions a requirement, but its meaning, scope, quantity, rule, or acceptance criteria are vague or incomplete.",
    signal: "Subjective terms such as modern, simple, secure, fast, easy, attractive, advanced; broad mentions; conflicts.",
    doNotDo: "Do not treat the entire requirement as Missing when mentioned. Do not invent detailed specs.",
    handling: "Keep as Unclear, preserve the original phrase, and ask one focused clarification question.",
    example: "“Make the booking process easy.” → Booking mentioned; 'easy' is Unclear.",
  },
  {
    id: "CLS-R03",
    name: "Missing",
    definition: "A relevant requirement or decision has not been stated in the client's request or approved conversation history.",
    signal: "No evidence of the feature or decision in the available conversation.",
    doNotDo: "Do not claim the client requested it. Do not add catalogue suggestions to confirmed scope.",
    handling: "Mark as Missing / Not specified. Ask whether it is needed only when relevant.",
    example: "“I need a clinic website.” → Online payment = Missing / Not specified.",
  },
  {
    id: "CLS-R04",
    name: "Approval-Yes",
    definition: "The client answers Yes or clearly accepts a feature suggested by the chatbot.",
    signal: "'Yes', 'Yes, include it', or unambiguous acceptance.",
    doNotDo: "Do not assume its operational details are fully defined.",
    handling: "Change decision status to Confirmed / Approved; ask for key scope details if needed.",
    example: "Chatbot: “Should customers book appointments?” Client: “Yes.”",
  },
  {
    id: "CLS-R05",
    name: "Approval-No",
    definition: "The client explicitly rejects a suggested feature.",
    signal: "'No', 'We do not need it', or clear rejection.",
    doNotDo: "Do not keep asking implementation questions for the rejected feature or add it to scope.",
    handling: "Record as Rejected / Out of scope; move to the next relevant requirement.",
    example: "Chatbot: “Do you need online payment?” Client: “No.”",
  },
  {
    id: "CLS-R06",
    name: "Approval-Not-Sure",
    definition: "The client cannot decide or requests an explanation before deciding.",
    signal: "'Not sure', 'Maybe', 'I don't know'.",
    doNotDo: "Do not treat uncertainty as approval or rejection.",
    handling: "Keep decision pending; explain neutrally, then ask again or allow Skip.",
    example: "Client: “Not sure whether we need notifications.”",
  },
  {
    id: "CLS-R07",
    name: "Custom-Answer",
    definition: "The client provides a new or expanded requirement in their own words.",
    signal: "Free-text answer adding a feature, rule, user, workflow, constraint, or exception.",
    doNotDo: "Do not discard additional information or force it into Yes/No.",
    handling: "Extract each requirement separately and classify each based on its wording.",
    example: "“Yes, but only parents should receive alerts.” → Alerts Confirmed; recipient rule Confirmed.",
  },
  {
    id: "CLS-R08",
    name: "Conflict / Change",
    definition: "Statements contradict an earlier answer or change a previously confirmed decision.",
    signal: "Different values for the same requirement across conversation turns.",
    doNotDo: "Do not silently choose one value or keep both as simultaneously confirmed.",
    handling: "Flag conflict, preserve both statements, and ask which value is current.",
    example: "Earlier: “Only staff can log in.” Later: “Students must also log in.”",
  },
  {
    id: "CLS-R09",
    name: "Partial Detail",
    definition: "The client confirms a feature but leaves a necessary detail unspecified.",
    signal: "Explicit feature, missing limits, users, workflow, timing, permissions, or payment method.",
    doNotDo: "Do not downgrade the explicitly requested feature to Missing.",
    handling: "Keep feature Confirmed and track the unspecified detail separately as Missing/Unclear.",
    example: "“We need appointment booking.” → Booking Confirmed; cancellation rules Missing.",
  },
  {
    id: "CLS-R10",
    name: "Conversation-Aware",
    definition: "Classification must consider the current request and relevant approved answers from earlier turns.",
    signal: "Requirement absent from latest message but present in earlier client answer.",
    doNotDo: "Do not classify as Missing by looking only at the latest message.",
    handling: "Use full conversation history and update only on explicit client change.",
    example: "Client approved menu earlier; later short reply keeps menu Confirmed.",
  },
];

export interface VagueTermRule {
  term: string;
  whyUnclear: string;
  guidance: string;
}

export const VAGUE_TERM_RULES: VagueTermRule[] = [
  { term: "modern", whyUnclear: "Unclear visual direction", guidance: "Ask for reference websites, brand guidelines, preferred layout and examples." },
  { term: "user-friendly", whyUnclear: "Unclear usability expectation", guidance: "Ask which user tasks should be easy and who the primary users are." },
  { term: "fast", whyUnclear: "Unclear performance target", guidance: "Ask for target page-load time, expected traffic and device/network conditions." },
  { term: "secure", whyUnclear: "Unclear security scope", guidance: "Ask about authentication, data types, access roles, encryption, backups and compliance needs." },
  { term: "simple", whyUnclear: "Unclear scope or interface complexity", guidance: "Ask which tasks and pages are essential for the first release." },
  { term: "ASAP", whyUnclear: "Unclear deadline", guidance: "Ask for an exact target date and any milestones." },
  { term: "quickly", whyUnclear: "Unclear timeline", guidance: "Ask for a concrete target launch date and review schedule." },
  { term: "soon", whyUnclear: "Unclear timeline", guidance: "Ask which week or date the first draft and final launch are due." },
  { term: "attractive", whyUnclear: "Subjective design preference", guidance: "Ask for visual references, brand colours and intended audience." },
  { term: "beautiful", whyUnclear: "Subjective design preference", guidance: "Ask for 2–3 reference sites matching the desired look and feel." },
  { term: "clean", whyUnclear: "Subjective visual preference", guidance: "Ask about spacing, colour palette, and example sites they consider clean." },
  { term: "complete website", whyUnclear: "Unclear deliverables", guidance: "Ask for page list, features, content, integrations and definition of done." },
  { term: "all features", whyUnclear: "Unbounded scope", guidance: "Ask the client to prioritise must-have, should-have and later features." },
  { term: "mobile-friendly", whyUnclear: "Potentially ambiguous platform requirement", guidance: "Confirm responsive web support versus a separate native mobile app." },
  { term: "smooth", whyUnclear: "Unclear UX or performance expectation", guidance: "Ask which exact workflow step or interaction needs to feel smoother." },
  { term: "affordable", whyUnclear: "Unclear budget range", guidance: "Ask for an approximate numeric budget range or cap." },
  { term: "reasonable", whyUnclear: "Unclear budget or timeline", guidance: "Ask for the specific numeric range considered reasonable." },
  { term: "everyone", whyUnclear: "Unclear target audience", guidance: "Ask which specific user groups and roles are intended." },
];

export interface DatasetChecklistCategory {
  category: string;
  check: string;
  questionIfMissing: string;
}

export const DATASET_REQUIREMENT_CHECKLIST: DatasetChecklistCategory[] = [
  { category: "UI design style", check: "Modern, minimal, classic, playful", questionIfMissing: "Which design style do you prefer?" },
  { category: "Typography", check: "Heading and body fonts", questionIfMissing: "Do you have preferred fonts?" },
  { category: "Target audience", check: "Age group, users, language", questionIfMissing: "Who will use the website?" },
  { category: "Responsive design", check: "Mobile, tablet, desktop", questionIfMissing: "Which devices should be supported?" },
  { category: "Accessibility", check: "Keyboard navigation, contrast, labels", questionIfMissing: "Are there accessibility standards to follow?" },
  { category: "Database", check: "Data to store, retention", questionIfMissing: "What information should be stored?" },
  { category: "User roles", check: "Admin, customer, staff permissions", questionIfMissing: "Who can access or edit each section?" },
  { category: "Authentication", check: "Login, signup, password reset", questionIfMissing: "Is user login required?" },
  { category: "Payments", check: "Payment methods, currency, refunds", questionIfMissing: "Are online payments required?" },
  { category: "Performance", check: "Expected traffic, loading speed", questionIfMissing: "How many users are expected?" },
  { category: "SEO", check: "Search visibility, page metadata", questionIfMissing: "Is search engine optimization required?" },
  { category: "Privacy", check: "Consent, data collection, retention", questionIfMissing: "What personal data may be collected?" },
  { category: "Security", check: "Access control, secure data handling", questionIfMissing: "Are there specific security requirements?" },
  { category: "Hosting", check: "Hosting provider, domain, deployment", questionIfMissing: "Do you have hosting and a domain?" },
  { category: "Budget", check: "Budget range", questionIfMissing: "What is the approximate budget?" },
  { category: "Timeline", check: "Deadline, milestones", questionIfMissing: "When is the project due?" },
  { category: "Priority", check: "Must-have vs optional", questionIfMissing: "Which features are essential?" },
  { category: "Business rules", check: "Domain-specific policies and limits", questionIfMissing: "Are there rules the system must follow?" },
  { category: "Contradictions", check: "Conflicting statements", questionIfMissing: "Which of the conflicting requirements should take priority?" },
];

export interface DatasetPalette {
  name: string;
  primary: string;
  secondary: string;
  background: string;
  accent: string;
  text: string;
  rationale: string;
}

export interface DatasetDomainProfile {
  profileId: string;
  domain: string;
  subdomain: string;
  keywords: string[];
  typicalUsers: string[];
  goals: string[];
  pages: string[];
  suggestedFeatures: string[];
  integrations: string[];
  constraints: string[];
  risks: string[];
  technologies: string[];
  layout: string;
  palette: DatasetPalette;
  altPalette: DatasetPalette;
  questions: string[];
}

export const DATASET_DOMAIN_PROFILES: DatasetDomainProfile[] = [
  {
    profileId: "HEA-02",
    domain: "Healthcare",
    subdomain: "Hospital Portal / Clinic Website",
    keywords: ["hospital", "clinic", "dental", "dentist", "doctor", "patient", "medical", "healthcare", "telemedicine", "appointment", "prescription"],
    typicalUsers: ["Patient", "Doctor/Clinician", "Receptionist", "Pharmacist", "Administrator"],
    goals: ["Explain services", "Support appointment requests", "Coordinate care-related workflows", "Provide trusted health information"],
    pages: ["Home", "Doctors", "Departments", "Specialities", "Appointment Request", "Patient Information", "Clinic Hours & Location", "FAQs & Contact"],
    suggestedFeatures: ["Doctor Profiles", "Appointment Booking", "Doctor Availability", "Patient Registration", "Appointment Reminders", "Medical Report Access", "Billing Enquiry", "Consent Capture", "Secure Staff Access"],
    integrations: ["Appointment calendar", "Email/SMS reminders", "Video consultation provider", "Payment service (if requested)"],
    constraints: ["Minimise collection of health data", "Explicit consent and access controls", "Healthcare privacy rules require expert review", "Clear emergency care guidance"],
    risks: ["Exposure of sensitive health information", "Unsafe or misleading medical claims", "Incorrect appointment or prescription data"],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase / PostgreSQL", "Role-based Auth", "Scheduling API"],
    layout: "Trust-focused hero with 'Book Appointment' CTA, department & doctor cards, slot calendar, and role-based patient/admin dashboard.",
    palette: { name: "Clinical Teal", primary: "#0F766E", secondary: "#DBEAFE", background: "#FFFFFF", accent: "#334155", text: "#111827", rationale: "From HEA-01/02 Colour_Palette_Catalog — calm teal and soft blue communicate hygiene and clinical trust." },
    altPalette: { name: "Care Navy", primary: "#1E3A8A", secondary: "#3B82F6", background: "#F8FAFC", accent: "#10B981", text: "#0F172A", rationale: "High-contrast navy with gentle emerald accents for hospital portals." },
    questions: [
      "Who will primarily use this clinic portal: patients, doctors, receptionists, or administrators?",
      "Which doctor profiles or departments should users be able to view?",
      "Do patients need to create accounts, or should guest appointment booking be allowed?",
      "Are online payments or insurance billing enquiries required?",
      "What healthcare privacy or consent requirements apply to patient data?",
    ],
  },
  {
    profileId: "E-C-01",
    domain: "E-commerce & Online Store",
    subdomain: "Fashion / General / Multi-vendor Store",
    keywords: ["ecommerce", "e-commerce", "online store", "shop", "store", "shopify", "product", "cart", "checkout", "candle", "clothing", "retail", "wishlist", "order", "upi", "stripe", "grocery"],
    typicalUsers: ["Guest Shopper", "Registered Customer", "Store Manager", "Catalog Manager", "Fulfilment Staff"],
    goals: ["Present products", "Help customers find products", "Convert carts into orders", "Manage fulfilment and returns"],
    pages: ["Home", "Category Listing", "Product Detail", "Size Guide", "Wishlist", "Cart", "Checkout", "Order Tracking"],
    suggestedFeatures: ["Product Catalogue", "Size And Colour Variants", "Search/Filter/Sort", "Shopping Cart", "Online Payment", "Order Tracking", "Inventory Management", "Discount Codes", "Returns Management"],
    integrations: ["Payment gateway (UPI / Stripe / Razorpay)", "Shipping/carrier API", "Inventory/ERP", "Email/SMS", "Analytics"],
    constraints: ["Currency, tax and shipping regions", "Stock synchronisation", "Refund and cancellation rules", "Payment security and privacy"],
    risks: ["Payment fraud", "Incorrect stock or pricing", "Personal data exposure", "Unclear refund terms"],
    technologies: ["Next.js / Shopify", "TypeScript", "Tailwind CSS", "Stripe / Razorpay / UPI", "PostgreSQL", "Cloudinary"],
    layout: "Announcement bar, sticky navbar with cart counter, full-bleed hero, filterable product grid, slide-over cart drawer, and checkout summary.",
    palette: { name: "Crisp Retail", primary: "#111827", secondary: "#FFFFFF", background: "#FFFFFF", accent: "#16A34A", text: "#111827", rationale: "From E-C-01 Colour_Palette_Catalog — charcoal ink keeps products sharp; green highlights conversion CTAs." },
    altPalette: { name: "Vibrant Store", primary: "#1E3A8A", secondary: "#2563EB", background: "#FFFFFF", accent: "#F59E0B", text: "#111827", rationale: "From ECM-EXT01 — energetic blue and amber for general/marketplace stores." },
    questions: [
      "Is this a single-seller store or a multi-vendor marketplace?",
      "Which product variants (size, colour, bundles) and filters are required?",
      "Which payment methods should be supported (UPI, cards, COD, Stripe)?",
      "What are the delivery zones, pickup options, and return/refund rules?",
      "Do shoppers need accounts, or is guest checkout sufficient?",
    ],
  },
  {
    profileId: "EDU-02",
    domain: "Education",
    subdomain: "School/College Website & LMS",
    keywords: ["education", "school", "college", "university", "lms", "course", "courses", "tutor", "student", "teacher", "attendance", "quiz", "classroom", "learning"],
    typicalUsers: ["Student", "Parent/Guardian", "Teacher/Instructor", "Administrator"],
    goals: ["Publish learning information", "Deliver learning activities", "Track learner progress", "Manage enrolment and communication"],
    pages: ["Dashboard", "Course Catalogue", "Course Detail", "Lessons", "Quizzes", "Progress", "Certificates", "Instructor Console"],
    suggestedFeatures: ["Course Catalogue", "Student Admission", "Student Profiles", "Class Timetable", "Learning Materials", "Online Assessments", "Attendance Tracking", "Certificates", "Parent View", "Notifications"],
    integrations: ["Email/SMS notifications", "Video hosting / conferencing", "Payment gateway (if paid courses)", "Calendar"],
    constraints: ["Age group and guardian consent", "Role-based access to student records", "Video bandwidth and mobile support", "Data retention and export"],
    risks: ["Student/minor data exposure", "Incorrect grades or progress", "Inaccessible learning content"],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase / Postgres", "Mux / Video Embed", "Stripe"],
    layout: "Academic top nav or LMS sidebar, course card grid with progress bars, lesson viewer with syllabus drawer, and role-based dashboards.",
    palette: { name: "Academic Navy", primary: "#1E3A8A", secondary: "#2563EB", background: "#FFFFFF", accent: "#F59E0B", text: "#111827", rationale: "From EDU-01/02 Colour_Palette_Catalog — trustworthy navy and royal blue with warm amber highlights." },
    altPalette: { name: "Scholar Slate", primary: "#0F172A", secondary: "#0D9488", background: "#F8FAFC", accent: "#6366F1", text: "#0F172A", rationale: "Calm modern LMS feel for long study sessions." },
    questions: [
      "Who will use the platform: students, parents/guardians, instructors, or administrators?",
      "Are courses free, paid, or a mix of both?",
      "Do you need quizzes, certificates, attendance tracking, or live video sessions?",
      "What age group are learners, and is guardian consent required?",
    ],
  },
  {
    profileId: "FOO-01",
    domain: "Food & Beverage",
    subdomain: "Restaurant / Cafe / Bakery / Delivery",
    keywords: ["restaurant", "cafe", "bakery", "taco", "food", "menu", "catering", "dining", "reservation", "recipe", "takeaway", "delivery", "kitchen"],
    typicalUsers: ["Customer", "Restaurant Owner", "Kitchen Staff", "Delivery Partner", "Content Editor"],
    goals: ["Present menus/products", "Capture orders or reservations", "Communicate dietary details", "Manage preparation and fulfilment"],
    pages: ["Home", "Menu Categories", "Dish Detail", "Opening Hours", "Reservation Enquiry", "Location", "Reviews", "Contact"],
    suggestedFeatures: ["Digital Menu", "Table Reservations", "Online Food Ordering", "Delivery And Takeaway", "Menu Availability", "Special Offers", "Customer Feedback", "Dietary Filters"],
    integrations: ["Payment gateway", "Maps/delivery provider", "POS system", "Email/SMS", "Inventory"],
    constraints: ["Allergen and dietary accuracy", "Opening hours and service area", "Menu price and availability updates"],
    risks: ["Allergen information errors", "Unclear delivery coverage", "Order/payment mismatch"],
    technologies: ["Next.js", "Tailwind CSS", "Sanity / CMS", "Stripe", "Google Maps Embed"],
    layout: "Full-bleed food photography hero, quick 'View Menu' & 'Reserve Table' CTAs, tabbed digital menu, photo gallery, hours & map footer.",
    palette: { name: "Warm Bistro", primary: "#431407", secondary: "#EA580C", background: "#FFF7ED", accent: "#15803D", text: "#111827", rationale: "From FOO-01 Colour_Palette_Catalog — warm cream, espresso, and tomato orange invite appetite and hospitality." },
    altPalette: { name: "Fresh Cafe", primary: "#18181B", secondary: "#DC2626", background: "#FAFAFA", accent: "#F59E0B", text: "#111827", rationale: "Energetic modern cafe contrast for mobile-first menu browsing." },
    questions: [
      "Do you need full online ordering with payments, or only a digital menu and table reservation enquiry?",
      "Who will update menu items, prices, and allergen tags?",
      "Are professional food photos ready, or do you need stock/placeholder media?",
      "Should customers be able to choose delivery, takeaway, or dine-in?",
    ],
  },
  {
    profileId: "TEC-01",
    domain: "Technology & SaaS",
    subdomain: "SaaS Marketing / Project App / AI Dashboard",
    keywords: ["saas", "startup", "software", "analytics", "dashboard", "api", "b2b", "waitlist", "platform", "app", "ai", "automation", "developer", "subscription"],
    typicalUsers: ["Prospective Customer", "Registered User", "Workspace Admin", "Support Agent", "Product Owner"],
    goals: ["Explain product value", "Enable onboarding", "Support core product workflows", "Manage accounts and subscriptions"],
    pages: ["Product Overview", "Features", "Use Cases", "Pricing", "Demo Request", "FAQ", "Documentation", "Sign-up"],
    suggestedFeatures: ["Onboarding Flow", "Workspace & Roles", "Pricing Tiers", "Waitlist / Demo Form", "Usage Dashboard", "Notifications", "Data Export", "Support Tickets", "API Keys"],
    integrations: ["Authentication provider", "Payment/subscription billing", "Email", "Analytics", "Webhooks/API"],
    constraints: ["Availability and backup expectations", "Tenant isolation and permissions", "Subscription cancellation and data export", "API rate limits"],
    risks: ["Account compromise", "Service downtime", "Unclear subscription terms", "Customer data leakage"],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Vercel", "Supabase / Postgres", "Stripe Billing"],
    layout: "Clean sticky navbar, centered hero with interactive UI preview, bento feature grid, 3-tier pricing cards, FAQ accordion, and final CTA.",
    palette: { name: "Indigo SaaS", primary: "#4338CA", secondary: "#1E293B", background: "#FFFFFF", accent: "#06B6D4", text: "#111827", rationale: "From TEC-01 Colour_Palette_Catalog — crisp indigo, slate, and cyan feel fast, trustworthy, and technical." },
    altPalette: { name: "Royal Slate", primary: "#1E3A8A", secondary: "#2563EB", background: "#FFFFFF", accent: "#F59E0B", text: "#111827", rationale: "From AIA-EXT14 — polished analytics and AI assistant palette." },
    questions: [
      "Is this launch marketing-only (landing + waitlist) or does it include the authenticated product?",
      "What user roles, subscription tiers, and billing intervals are required?",
      "Which data sources, metrics, or external APIs must integrate at launch?",
      "What uptime, backup, and data-retention expectations should be met?",
    ],
  },
  {
    profileId: "FIN-01",
    domain: "Finance & Banking",
    subdomain: "Personal Finance / Payments / Loan Portal",
    keywords: ["finance", "banking", "bank", "loan", "wallet", "budget", "transaction", "fintech", "accounting", "invoice", "insurance", "policy", "claim"],
    typicalUsers: ["Customer", "Account Holder", "Loan Applicant", "Advisor", "Operations/Admin"],
    goals: ["Explain financial products", "Support applications or self-service", "Present balances and transactions", "Provide auditable status information"],
    pages: ["Overview", "Accounts", "Transactions", "Budgets", "Goals", "Reports", "Alerts", "Export"],
    suggestedFeatures: ["Account Information", "Transaction History", "Budget Tracking", "Financial Reports", "Payment Reminders", "User Verification", "Security Controls", "Audit Trail"],
    integrations: ["Banking/open-finance API", "Payment provider", "Identity verification", "Email/SMS", "Document storage"],
    constraints: ["Strong authentication and authorisation", "Encryption and audit logs", "Regulatory/legal review", "No invented financial advice"],
    risks: ["Financial data exposure", "Fraud and account takeover", "Misleading rates or eligibility claims"],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "Audit Logging", "Encrypted Storage"],
    layout: "High-trust executive sidebar dashboard, KPI summary cards, filterable transaction table, and clear compliance disclaimers.",
    palette: { name: "Trust Navy", primary: "#0F172A", secondary: "#0D9488", background: "#FFFFFF", accent: "#F1F5F9", text: "#111827", rationale: "From FIN-01 Colour_Palette_Catalog — deep navy with calm teal signals financial stability and clarity." },
    altPalette: { name: "Insurance Teal", primary: "#1E293B", secondary: "#0F766E", background: "#FFFFFF", accent: "#DBEAFE", text: "#111827", rationale: "From INS-01 — balanced trust palette for insurance and claims portals." },
    questions: [
      "What sensitive financial or identity data will be collected, and how must it be verified?",
      "Do you require audit logs and role-based approval workflows?",
      "Which regulatory or compliance reviews apply before launch?",
    ],
  },
  {
    profileId: "TRA-01",
    domain: "Travel & Hospitality",
    subdomain: "Hotel Booking / Travel Agency / Tours",
    keywords: ["travel", "hotel", "tour", "tourism", "booking", "room", "resort", "vacation", "itinerary", "destination", "flight", "trip", "hospitality"],
    typicalUsers: ["Traveller/Guest", "Travel Agent", "Property Manager", "Service Staff", "Administrator"],
    goals: ["Help users discover options", "Capture booking requests", "Communicate itineraries and policies", "Manage availability"],
    pages: ["Destination Search", "Property / Package Listing", "Detail & Itinerary", "Availability", "Reservation", "Guest Details", "Payment", "Confirmation"],
    suggestedFeatures: ["Tour Packages", "Room Listings", "Availability Calendar", "Trip Enquiries", "Travel Booking", "Itinerary Management", "Booking Updates", "Cancellation Policy"],
    integrations: ["Maps", "Booking/calendar engine", "Payment gateway", "Email/SMS", "Travel inventory API"],
    constraints: ["Time zones and local dates", "Availability synchronisation", "Cancellation/refund rules", "Currency and language support"],
    risks: ["Incorrect availability or pricing", "Unclear cancellation terms", "Exposure of identity and travel details"],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Stripe", "Google Maps API", "PostgreSQL"],
    layout: "Atmospheric destination hero with search bar (dates/guests), visual card grid, itinerary timeline, and sticky booking summary.",
    palette: { name: "Ocean & Sand", primary: "#0369A1", secondary: "#FDECC8", background: "#FFFFFF", accent: "#F97316", text: "#111827", rationale: "From TRA-01 Colour_Palette_Catalog — ocean blue and warm sand inspire travel, coral drives booking CTAs." },
    altPalette: { name: "Modern Trip", primary: "#1E3A8A", secondary: "#2563EB", background: "#FFFFFF", accent: "#F59E0B", text: "#111827", rationale: "From TRA-EXT17 — clean travel booking platform palette." },
    questions: [
      "Which services should be bookable online (rooms, tours, activities) versus enquiry-only?",
      "What are your cancellation, refund, and date-change policies?",
      "Do you need multi-currency pricing or live inventory sync?",
    ],
  },
  {
    profileId: "REA-01",
    domain: "Real Estate",
    subdomain: "Property Listings / Rental Portal",
    keywords: ["real estate", "property", "properties", "apartment", "house", "villa", "rent", "rental", "lease", "broker", "agent", "construction", "architecture"],
    typicalUsers: ["Buyer", "Tenant", "Property Owner", "Agent/Broker", "Property Manager"],
    goals: ["Show property inventory", "Capture enquiries", "Coordinate viewings", "Manage rental or property tasks"],
    pages: ["Search & Map", "Property Detail", "Image Gallery", "Agent Profiles", "Save Listing", "Enquiry Form", "Tenant / Owner Portal"],
    suggestedFeatures: ["Property Listings", "Property Search Filters", "Property Enquiries", "Site Visit Scheduling", "Agent Profiles", "Property Comparison", "Listing Management", "Map View"],
    integrations: ["Maps/geocoding", "CRM", "Email/SMS", "Appointment calendar", "Document signing (if requested)"],
    constraints: ["Listing verification responsibility", "Accurate pricing and location", "Permission controls for owner/tenant data"],
    risks: ["Outdated property availability", "Misleading listing details", "Exposure of contact data"],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Mapbox / Google Maps", "Supabase", "Cloudinary"],
    layout: "Split map + filterable listing cards, rich photo gallery detail pages, agent contact sidebar, and visit scheduler.",
    palette: { name: "Estate Green", primary: "#14532D", secondary: "#78716C", background: "#FFFBEB", accent: "#16A34A", text: "#111827", rationale: "From REA-01 Colour_Palette_Catalog — deep green and warm stone evoke grounded trust and property value." },
    altPalette: { name: "Architect Slate", primary: "#52525B", secondary: "#1E3A8A", background: "#FFFFFF", accent: "#F97316", text: "#111827", rationale: "From CON-01 — crisp architectural aesthetic." },
    questions: [
      "Is this for property sales, rentals, or both?",
      "Which search filters matter most (location, price, bedrooms, amenities)?",
      "Who will add, verify, and update property availability?",
    ],
  },
  {
    profileId: "EVE-01",
    domain: "Events & Ticketing",
    subdomain: "Conference / Ticket Booking / RSVP",
    keywords: ["event", "events", "conference", "summit", "ticket", "tickets", "rsvp", "wedding", "speaker", "sponsor", "workshop", "nonprofit", "donation", "volunteer"],
    typicalUsers: ["Attendee", "Organizer", "Speaker/Performer", "Sponsor", "Entry Staff"],
    goals: ["Publish event information", "Register attendees", "Manage capacity and tickets", "Communicate schedule changes"],
    pages: ["Event Overview", "Agenda", "Speakers", "Venue", "Registration / Tickets", "Sponsors", "FAQ & Contact"],
    suggestedFeatures: ["Event Listings", "Event Registration", "Ticket Booking", "Venue Details", "Schedule Management", "Attendee Notifications", "Event Feedback", "QR Check-in"],
    integrations: ["Payment gateway", "Email/SMS", "Calendar", "QR scanning", "Video streaming"],
    constraints: ["Capacity and ticket types", "Refund and transfer rules", "Time zones and venue accessibility"],
    risks: ["Duplicate or invalid tickets", "Capacity overselling", "Exposure of attendee data"],
    technologies: ["Next.js", "Tailwind CSS", "Stripe Checkout", "Resend", "Vercel"],
    layout: "Bold date/venue hero with ticket CTA, tabbed agenda timeline, speaker grid, tiered sponsor logos, and FAQ.",
    palette: { name: "Stage Pulse", primary: "#18181B", secondary: "#7C3AED", background: "#FFFFFF", accent: "#EC4899", text: "#111827", rationale: "From EVE-01 Colour_Palette_Catalog — vibrant dark, purple, and pink fit conferences and live events." },
    altPalette: { name: "Impact Teal", primary: "#0F766E", secondary: "#FACC15", background: "#FFFFFF", accent: "#334155", text: "#111827", rationale: "From NON-01 — warm, mission-driven palette for nonprofits and community events." },
    questions: [
      "Are there multiple ticket tiers, early-bird prices, or capacity limits?",
      "Do attendees need QR codes, receipts, or calendar invites?",
      "Who approves speaker bios, schedules, and sponsor logos?",
    ],
  },
  {
    profileId: "FIT-01",
    domain: "Fitness & Wellness",
    subdomain: "Gym / Coaching / Class Booking",
    keywords: ["gym", "fitness", "workout", "coach", "coaching", "trainer", "yoga", "nutrition", "wellness", "membership", "salon", "spa", "beauty", "barber"],
    typicalUsers: ["Member", "Trainer/Coach", "Nutritionist", "Gym Manager", "Administrator"],
    goals: ["Present programmes", "Support bookings and activity logging", "Track user-defined progress", "Manage memberships"],
    pages: ["Membership Plans", "Trainer Profiles", "Class Timetable", "Trial Enquiry", "Facilities", "Location", "FAQs & Contact"],
    suggestedFeatures: ["Membership Plans", "Member Registration", "Class Schedules", "Trainer Profiles", "Workout Plans", "Attendance Tracking", "Membership Renewals"],
    integrations: ["Calendar/booking", "Payment gateway", "Email/SMS", "Wearable API (optional)"],
    constraints: ["Health-data minimisation", "Clear non-medical scope", "Accessibility and mobile use"],
    risks: ["Sensitive wellness data exposure", "Misleading health claims"],
    technologies: ["Next.js", "Tailwind CSS", "Calendly / Cal.com", "Stripe", "Vercel"],
    layout: "Energetic hero, membership plan comparison cards, interactive weekly class timetable, trainer bios, and trial booking CTA.",
    palette: { name: "Forest Energy", primary: "#166534", secondary: "#84CC16", background: "#F7FEE7", accent: "#1F2937", text: "#111827", rationale: "From FIT-01 Colour_Palette_Catalog — forest green and fresh lime convey vitality and balance." },
    altPalette: { name: "Salon Blush", primary: "#BE185D", secondary: "#FCE7F3", background: "#FFFBEB", accent: "#27272A", text: "#111827", rationale: "From BEA-01 — warm blush and rose suited for salons, spas, and beauty studios." },
    questions: [
      "Should members pay online for plans/classes, or only submit a trial enquiry?",
      "Do you need trainer availability calendars and automated reminders?",
      "Will progress tracking or client accounts be needed in version 1?",
    ],
  },
  {
    profileId: "PER-01",
    domain: "Personal & Portfolio",
    subdomain: "Creative / Freelancer / Agency Portfolio",
    keywords: ["portfolio", "photographer", "wedding", "designer", "freelancer", "resume", "blog", "personal website", "consultant", "consulting", "agency", "studio"],
    typicalUsers: ["Portfolio Owner", "Recruiter/Employer", "Prospective Client", "Reader", "Editor"],
    goals: ["Present identity and work", "Build credibility", "Enable contact or enquiries", "Publish updates"],
    pages: ["Home", "About", "Skills & Services", "Project Case Studies", "Resume Link", "Contact", "Social Links"],
    suggestedFeatures: ["Profile Information", "Project Gallery", "Skills And Experience", "Contact Form", "Resume Download", "Testimonials", "Content Updates", "SEO Metadata"],
    integrations: ["Email/contact service", "Analytics (optional)", "Social profile links", "CMS (optional)"],
    constraints: ["Owner approval of public details", "Image optimisation and accessibility text", "Spam protection for forms"],
    risks: ["Unlicensed portfolio media", "Outdated personal information", "Spam through contact forms"],
    technologies: ["Next.js", "Tailwind CSS", "Framer Motion", "Cloudinary / Next Image", "Calendly"],
    layout: "Whitespace-heavy editorial layout: crisp intro, masonry project grid, case study detail view, testimonials, and clean contact CTA.",
    palette: { name: "Editorial Mono", primary: "#111827", secondary: "#525252", background: "#FFFFFF", accent: "#2563EB", text: "#111827", rationale: "From PER-01 Colour_Palette_Catalog — neutral monochrome puts creative work and typography first." },
    altPalette: { name: "Muted Rose", primary: "#111111", secondary: "#BE6A75", background: "#FFFFF0", accent: "#B08D57", text: "#111827", rationale: "From FAS-01 — refined luxury editorial palette." },
    questions: [
      "How many portfolio case studies or galleries are ready to publish?",
      "Do you prefer a contact form, a booking link (e.g. Calendly), or both?",
      "Will you update projects yourself via a CMS?",
    ],
  },
  {
    profileId: "LOG-01",
    domain: "Logistics & Transportation",
    subdomain: "Courier Tracking / Fleet / Dispatch",
    keywords: ["logistics", "transport", "courier", "shipping", "fleet", "vehicle", "delivery", "dispatch", "warehouse", "driver", "tracking", "repair", "automotive"],
    typicalUsers: ["Sender/Customer", "Driver", "Dispatcher", "Fleet Manager", "Operations Admin"],
    goals: ["Track movement and status", "Coordinate assignments", "Improve operational visibility", "Record delivery completion"],
    pages: ["Tracking ID Search", "Shipment Timeline", "Vehicle/Driver Register", "Trip Assignment", "Proof of Delivery", "Reports"],
    suggestedFeatures: ["Shipment Booking", "Vehicle Tracking", "Delivery Status", "Route Planning", "Driver Management", "Proof Of Delivery", "Shipment Reports"],
    integrations: ["Maps/GPS", "SMS/email", "Payment service", "Fleet/telematics API", "Barcode/QR scanning"],
    constraints: ["Location consent and retention", "Update frequency and offline handling", "Role-specific access", "Timestamp and timezone"],
    risks: ["Incorrect live status", "Location privacy exposure", "Stale operational data"],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "Maps API", "Webhooks"],
    layout: "Status-first tracking search on public site; operational sidebar with dispatch table, live timeline, and exception alerts.",
    palette: { name: "Fleet Slate", primary: "#1E293B", secondary: "#2563EB", background: "#FFFFFF", accent: "#F97316", text: "#111827", rationale: "From LOG-01 Colour_Palette_Catalog — high-visibility safety orange accent on dependable navy/blue." },
    altPalette: { name: "Auto Graphite", primary: "#27272A", secondary: "#DC2626", background: "#FFFFFF", accent: "#E5E7EB", text: "#111827", rationale: "From AUT-01 — crisp industrial graphite for vehicle service centres." },
    questions: [
      "Who needs live tracking access: customers, drivers, dispatchers, or admins?",
      "Is GPS integration required, or manual milestone status updates?",
      "Do drivers need offline-friendly mobile forms for proof of delivery?",
    ],
  },
  {
    profileId: "AGR-01",
    domain: "Agriculture & Agritech",
    subdomain: "Farm Management / Produce Marketplace",
    keywords: ["farm", "farming", "agriculture", "agritech", "crop", "crops", "dairy", "harvest", "farmer", "produce", "soil", "irrigation", "sensor"],
    typicalUsers: ["Farmer", "Agronomist/Advisor", "Input Seller", "Buyer", "Cooperative Admin"],
    goals: ["Support farm record keeping", "Connect producers and buyers", "Share practical advisory info", "Track inputs and outputs"],
    pages: ["Farm Profile", "Field/Crop Records", "Task Calendar", "Input Usage", "Harvest Records", "Marketplace", "Reports"],
    suggestedFeatures: ["Crop Information", "Farm Activity Records", "Weather Information", "Market Price Updates", "Produce Sales", "Irrigation Alerts", "Equipment Rental"],
    integrations: ["Weather API", "Maps", "SMS/voice", "Payment", "Marketplace logistics"],
    constraints: ["Low-bandwidth/mobile-first design", "Local language support", "Date and source advisory content", "Offline/delayed sync"],
    risks: ["Unverified agricultural advice", "Unreliable local data", "Farmer location exposure"],
    technologies: ["Next.js (PWA)", "TypeScript", "Tailwind CSS", "PostgreSQL", "Weather API"],
    layout: "Mobile-first card layout with large touch targets, simple field logs, weather summary strip, and offline indicator.",
    palette: { name: "Leaf & Earth", primary: "#166534", secondary: "#92400E", background: "#FEFCE8", accent: "#0EA5E9", text: "#111827", rationale: "From AGR-01 Colour_Palette_Catalog — natural greens, warm earth brown, and sky blue." },
    altPalette: { name: "Smart Sage", primary: "#166534", secondary: "#86EFAC", background: "#FFFFFF", accent: "#F59E0B", text: "#111827", rationale: "From AGR-EXT08 — bright high-contrast palette for outdoor visibility." },
    questions: [
      "Should the app work offline or on low-bandwidth mobile connections?",
      "Which local languages need to be supported?",
      "Are live weather or sensor integrations required?",
    ],
  },
];

export const GENERAL_PROFILE: DatasetDomainProfile = {
  profileId: "GEN-01",
  domain: "General Web Project",
  subdomain: "Custom Business Website / Platform",
  keywords: [],
  typicalUsers: ["Visitor / Customer", "Staff / Editor", "Administrator"],
  goals: ["Communicate value clearly", "Capture enquiries or core actions", "Support reliable mobile/desktop usage"],
  pages: ["Home", "About", "Services / Features", "Contact / Enquiry", "FAQs"],
  suggestedFeatures: ["Responsive Core Pages", "Contact / Enquiry Form", "Search & Filtering", "Basic SEO Metadata", "Analytics Integration", "Role-based Admin Panel"],
  integrations: ["Email/contact notifications", "Analytics", "CMS (optional)", "Payment gateway (if required)"],
  constraints: ["Confirm target devices", "Confirm content ownership", "Confirm hosting & maintenance"],
  risks: ["Unclear scope creep", "Delayed client assets", "Undefined acceptance criteria"],
  technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Vercel"],
  layout: "Sticky navbar, clear value-proposition hero, structured feature/service cards, trust proof, and focused contact CTA.",
  palette: { name: "BriefReady Navy", primary: "#1E3A8A", secondary: "#2563EB", background: "#FFFFFF", accent: "#F59E0B", text: "#111827", rationale: "Balanced SaaS navy/blue with warm amber accent for strong contrast and readability." },
  altPalette: { name: "Neutral Modern", primary: "#0F172A", secondary: "#475569", background: "#F8FAFC", accent: "#10B981", text: "#0F172A", rationale: "Minimal neutral canvas adaptable to any brand identity." },
  questions: [
    "Who are the main user groups, and what is the #1 action they should complete?",
    "Which pages or screens are required for the first release?",
    "Who will provide and approve text, images, logos, and brand colours?",
    "What is your target launch date and approximate budget range?",
  ],
};

const GENERATED_PROFILES: DatasetDomainProfile[] = Array.isArray(
  (generatedDataset as { profiles?: unknown[] }).profiles
)
  ? (
      generatedDataset as {
        profiles: Array<Partial<DatasetDomainProfile> & { domain: string; subdomain: string }>;
      }
    ).profiles.map((p, idx) => ({
      profileId: p.profileId || `DS-${String(idx + 1).padStart(3, "0")}`,
      domain: p.domain,
      subdomain: p.subdomain || p.domain,
      keywords: Array.isArray(p.keywords) && p.keywords.length > 0 ? p.keywords : [p.domain.toLowerCase()],
      typicalUsers: Array.isArray(p.typicalUsers) && p.typicalUsers.length > 0 ? p.typicalUsers : ["Customer / User", "Staff", "Administrator"],
      goals: Array.isArray(p.goals) && p.goals.length > 0 ? p.goals : [`Deliver a clear ${p.subdomain || p.domain} experience`],
      pages: Array.isArray(p.pages) && p.pages.length > 0 ? p.pages : ["Home", "About", "Services", "Contact"],
      suggestedFeatures: Array.isArray(p.suggestedFeatures) ? p.suggestedFeatures : [],
      integrations: Array.isArray(p.integrations) ? p.integrations : [],
      constraints: Array.isArray(p.constraints) ? p.constraints : [],
      risks: Array.isArray(p.risks) ? p.risks : [],
      technologies: Array.isArray(p.technologies) && p.technologies.length > 0 ? p.technologies : ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL"],
      layout: p.layout || `Responsive modern layout tailored for ${p.subdomain || p.domain}.`,
      palette: p.palette || GENERAL_PROFILE.palette,
      altPalette: p.altPalette || GENERAL_PROFILE.altPalette,
      questions: Array.isArray(p.questions) && p.questions.length > 0 ? p.questions : GENERAL_PROFILE.questions,
    }))
  : [];

const GENERIC_KEYWORD_STOPWORDS = new Set([
  "home", "about", "contact", "contacts", "form", "forms", "page", "pages",
  "company", "profile", "profiles", "role", "roles", "search", "filter",
  "filters", "notification", "notifications", "faq", "faqs", "application",
  "applications", "request", "requests", "status", "access", "based", "user",
  "users", "admin", "administrator", "dashboard", "login", "signup", "sign",
  "settings", "website", "site", "sites", "app", "apps", "web", "portal",
  "system", "platform", "service", "services", "management", "manage",
  "tracking", "detail", "details", "listing", "listings", "online", "payment",
  "payments", "order", "orders", "review", "reviews", "update", "updates",
  "info", "information", "overview", "data", "report", "reports", "help",
  "support", "process", "list", "lists", "view", "new", "add", "edit",
  "create", "build", "need", "want", "make", "modern", "simple", "fast",
  "clean", "secure", "mobile", "responsive", "custom", "business", "digital",
  "smart", "manager", "staff", "customer", "customers", "client", "clients",
  "general", "other", "account", "accounts", "history", "content", "gallery",
  "calendar", "schedule", "booking", "bookings", "enquiry", "enquiries",
  "feedback", "feature", "features", "category", "categories", "plan", "plans",
  "section", "sections", "module", "modules", "tool", "tools", "item", "items",
  "and", "the", "for", "with", "from", "your", "our", "that", "this", "all",
  "search/filter", "role-based", "faqs & contact", "about institution",
]);

/**
 * High-signal domain intent synonyms mapped to domain name substrings.
 * Prevents generic page words from misclassifying prompts into the wrong domain.
 */
const DOMAIN_INTENT_MAP: Array<{ domainMatch: string; terms: string[] }> = [
  { domainMatch: "healthcare", terms: ["hospital", "clinic", "dental", "dentist", "doctor", "patient", "medical", "telemedicine", "appointment", "prescription", "diagnostic", "pathology", "nurse", "opd", "ehr", "emr", "health"] },
  { domainMatch: "pharmacy", terms: ["pharmacy", "medicine", "drugstore", "chemist", "tablet", "refill", "prescription"] },
  { domainMatch: "veterinary", terms: ["veterinary", "vet", "pet", "pets", "dog", "cat", "grooming", "animal clinic", "pet care"] },
  { domainMatch: "e-commerce", terms: ["ecommerce", "e-commerce", "online store", "online shop", "store", "shop", "cart", "checkout", "wishlist", "marketplace", "shopify", "product catalog", "products", "buy online", "add to cart", "sell online"] },
  { domainMatch: "shopping", terms: ["shopping", "retail", "storefront", "checkout", "coupon", "discount code"] },
  { domainMatch: "clothing", terms: ["clothing", "apparel", "fashion", "boutique", "garment", "dress", "shirt", "shoes", "footwear", "size guide", "jewellery", "jewelry"] },
  { domainMatch: "fashion", terms: ["fashion", "lookbook", "boutique", "designer wear", "styling", "accessories"] },
  { domainMatch: "grocery", terms: ["grocery", "supermarket", "vegetables", "fruits", "kirana", "daily essentials", "milk delivery"] },
  { domainMatch: "education", terms: ["school", "college", "university", "lms", "course", "courses", "student", "students", "teacher", "faculty", "admission", "admissions", "tuition", "coaching class", "e-learning", "elearning", "classroom", "syllabus", "exam", "quiz", "quizzes", "certificate", "timetable", "attendance", "academic"] },
  { domainMatch: "food", terms: ["restaurant", "cafe", "bakery", "cake", "cakes", "coffee", "pizza", "burger", "taco", "bistro", "catering", "dining", "menu", "dish", "dishes", "takeaway", "food delivery", "table reservation", "kitchen", "recipe", "recipes", "sweet shop", "dessert"] },
  { domainMatch: "restaurant", terms: ["restaurant", "cafe", "bistro", "dining", "table booking", "menu", "chef", "takeaway"] },
  { domainMatch: "employment", terms: ["job portal", "recruitment", "recruiter", "hiring", "careers", "career", "cv upload", "resume upload", "hr portal", "human resources", "vacancy", "vacancies", "applicant", "candidate", "interview", "payroll", "employee"] },
  { domainMatch: "job portal", terms: ["job", "jobs", "job board", "job portal", "recruitment", "recruiter", "hiring", "candidate", "applicant", "cv", "resume builder", "vacancy"] },
  { domainMatch: "technology", terms: ["saas", "software", "startup", "b2b", "api", "developer", "cloud", "devtools", "workspace", "subscription", "waitlist", "onboarding", "automation", "crm", "erp"] },
  { domainMatch: "artificial intelligence", terms: ["ai", "artificial intelligence", "chatbot", "machine learning", "analytics", "llm", "prediction", "data visualization", "nlp", "agent"] },
  { domainMatch: "cybersecurity", terms: ["cybersecurity", "security audit", "penetration testing", "firewall", "threat", "siem", "vulnerability", "encryption", "compliance", "soc"] },
  { domainMatch: "finance", terms: ["finance", "banking", "bank", "loan", "loans", "wallet", "fintech", "accounting", "invoice", "invoicing", "tax", "ledger", "expense", "budget tracker", "investment", "mutual fund", "stock", "trading"] },
  { domainMatch: "banking", terms: ["bank", "banking", "loan", "emi", "credit card", "savings", "transaction", "account balance"] },
  { domainMatch: "insurance", terms: ["insurance", "policy", "claim", "claims", "premium", "coverage", "underwriting", "health insurance", "car insurance"] },
  { domainMatch: "travel", terms: ["travel", "tour", "tours", "tourism", "itinerary", "vacation", "holiday", "destination", "flight", "flights", "trip", "travel agency", "visa", "backpack"] },
  { domainMatch: "hotel", terms: ["hotel", "resort", "hostel", "villa stay", "room booking", "guest house", "homestay", "check-in", "hospitality"] },
  { domainMatch: "real estate", terms: ["real estate", "property", "properties", "apartment", "apartments", "flat", "villa", "house", "rent", "rental", "lease", "broker", "realtor", "plot", "land", "commercial space"] },
  { domainMatch: "construction", terms: ["construction", "architecture", "architect", "interior design", "builder", "contractor", "renovation", "floor plan", "civil"] },
  { domainMatch: "event", terms: ["event", "events", "conference", "summit", "ticket", "tickets", "rsvp", "wedding", "concert", "festival", "speaker", "sponsor", "workshop", "webinar", "venue"] },
  { domainMatch: "nonprofit", terms: ["nonprofit", "non-profit", "ngo", "charity", "donation", "donate", "fundraising", "volunteer", "social impact", "foundation"] },
  { domainMatch: "fitness", terms: ["gym", "fitness", "workout", "trainer", "personal trainer", "yoga", "pilates", "zumba", "crossfit", "nutrition", "diet", "wellness", "membership plan"] },
  { domainMatch: "beauty", terms: ["salon", "spa", "beauty", "barber", "hair", "makeup", "skincare", "massage", "facial", "nail studio", "parlour", "parlor"] },
  { domainMatch: "personal", terms: ["portfolio", "photographer", "photography", "personal website", "freelancer", "designer", "video editor", "writer", "author", "resume website", "cv website", "case study"] },
  { domainMatch: "portfolio", terms: ["portfolio", "photographer", "freelancer", "creative studio", "showcase", "case studies", "resume site"] },
  { domainMatch: "logistics", terms: ["logistics", "courier", "shipping", "cargo", "freight", "fleet", "warehouse", "dispatch", "parcel", "consignment", "supply chain", "driver tracking", "shipment"] },
  { domainMatch: "automotive", terms: ["car", "cars", "auto", "automotive", "vehicle", "bike", "motorcycle", "showroom", "dealership", "garage", "car wash", "mechanic", "spare parts", "test drive"] },
  { domainMatch: "repair", terms: ["repair", "maintenance", "appliance repair", "ac repair", "plumbing", "electrician", "handyman", "technician", "service center"] },
  { domainMatch: "agriculture", terms: ["farm", "farming", "agriculture", "agritech", "crop", "crops", "dairy", "harvest", "farmer", "produce", "soil", "irrigation", "tractor", "organic farm", "livestock", "poultry"] },
  { domainMatch: "legal", terms: ["law", "legal", "lawyer", "attorney", "advocate", "law firm", "notary", "court", "case management", "legal consultation"] },
  { domainMatch: "media", terms: ["news", "magazine", "publishing", "podcast", "blog", "article", "journal", "video streaming", "entertainment", "music", "movie", "ott", "editorial"] },
  { domainMatch: "entertainment", terms: ["movie", "music", "gaming", "esports", "streaming", "podcast", "theatre", "cinema", "video"] },
  { domainMatch: "sports", terms: ["sports", "cricket", "football", "soccer", "tournament", "league", "score", "team", "stadium", "athlete", "coaching academy"] },
  { domainMatch: "manufacturing", terms: ["manufacturing", "factory", "industrial", "b2b supplier", "machinery", "textile", "steel", "export", "production", "wholesale"] },
  { domainMatch: "energy", terms: ["solar", "energy", "electricity", "renewable", "battery", "power", "ev charging", "utility", "water supply"] },
  { domainMatch: "government", terms: ["government", "public service", "civic", "municipality", "citizen", "ministry", "tender", "grievance", "public portal"] },
  { domainMatch: "telecom", terms: ["telecom", "broadband", "internet", "isp", "sim", "recharge", "mobile plan", "fiber", "network provider"] },
  { domainMatch: "research", terms: ["research", "science", "laboratory", "lab", "publication", "paper", "clinical trial", "biotech", "dataset"] },
  { domainMatch: "community", terms: ["community", "forum", "social network", "discussion", "club", "association", "alumni", "members group", "chat community"] },
  { domainMatch: "business", terms: ["agency", "consulting", "consultant", "corporate", "b2b company", "marketing agency", "accounting firm", "startup website"] },
];

const BOILERPLATE_FEATURE_NAMES = new Set([
  "home", "about", "about us", "about institution", "contact", "contact us",
  "faqs", "faq", "privacy policy", "terms", "terms & conditions",
]);

function cleanFeaturesList(list: string[]): string[] {
  const cleaned = list.filter((f) => {
    const low = f.trim().toLowerCase();
    return low.length > 1 && !BOILERPLATE_FEATURE_NAMES.has(low);
  });
  return Array.from(new Set(cleaned.length > 0 ? cleaned : list));
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesPhrase(lowerText: string, phrase: string): boolean {
  const p = phrase.trim().toLowerCase();
  if (p.length < 2) return false;
  if (p.includes(" ") || p.includes("-") || p.includes("/")) {
    return lowerText.includes(p);
  }
  return new RegExp(`\\b${escapeRegex(p)}\\b`, "i").test(lowerText);
}

/**
 * Combined active profiles:
 * Uses ALL extracted workbook profiles (all 59 domains / 169 subdomains)
 * when `scripts/extract-datasets.py` has been run, plus curated built-in
 * profiles so nothing is ever missing.
 */
export const ALL_DATASET_PROFILES: DatasetDomainProfile[] = (() => {
  const merged = GENERATED_PROFILES.map((p) => ({
    ...p,
    suggestedFeatures: cleanFeaturesList(p.suggestedFeatures),
  }));
  if (merged.length === 0) return DATASET_DOMAIN_PROFILES;
  const seen = new Set(
    merged.map((p) => `${p.domain.toLowerCase()}::${p.subdomain.toLowerCase()}`)
  );
  const extras = DATASET_DOMAIN_PROFILES.filter(
    (p) => !seen.has(`${p.domain.toLowerCase()}::${p.subdomain.toLowerCase()}`)
  );
  return [...merged, ...extras];
})();

export const DATASET_STATS = {
  isFullDatasetLoaded: Boolean((generatedDataset as { generated?: boolean }).generated) && GENERATED_PROFILES.length > 0,
  domainCount:
    (generatedDataset as { stats?: { domainCount?: number } }).stats?.domainCount ||
    new Set(ALL_DATASET_PROFILES.map((p) => p.domain)).size,
  subdomainCount:
    (generatedDataset as { stats?: { subdomainCount?: number } }).stats?.subdomainCount ||
    ALL_DATASET_PROFILES.length,
  questionCount:
    (generatedDataset as { stats?: { questionCount?: number } }).stats?.questionCount ||
    ALL_DATASET_PROFILES.reduce((sum, p) => sum + p.questions.length, 0),
};

/**
 * Precision Weighted Domain & Subdomain Matcher:
 * 1. Scores exact subdomain / domain phrases highest (+18 / +14)
 * 2. Uses curated domain intent synonyms (+12 / +16 multi-word)
 * 3. Scores only clean, non-generic keywords (+3)
 * 4. Never falls back to a random/unrelated domain like Employment & HR
 */
export function matchDatasetDomains(text: string): {
  primary: DatasetDomainProfile;
  allMatches: DatasetDomainProfile[];
  matchedKeywords: string[];
  isMixedDomain: boolean;
  isStrongMatch: boolean;
} {
  const lower = text.toLowerCase();
  const scored: Array<{ profile: DatasetDomainProfile; score: number; keywords: string[]; strongHits: number }> = [];

  for (const profile of ALL_DATASET_PROFILES) {
    let score = 0;
    let strongHits = 0;
    const matched = new Set<string>();

    const domLow = profile.domain.toLowerCase();
    const subLow = profile.subdomain.toLowerCase();

    // 1. Direct subdomain phrase match (most specific!)
    const subParts = subLow.split(/[\/,&()]+/).map((s) => s.trim()).filter((s) => s.length >= 4 && !GENERIC_KEYWORD_STOPWORDS.has(s));
    for (const sp of subParts) {
      if (matchesPhrase(lower, sp)) {
        score += sp.includes(" ") ? 22 : 16;
        strongHits += 1;
        matched.add(sp);
      }
    }

    // 2. Direct domain phrase match
    const domParts = domLow.split(/[\/,&()]+/).map((s) => s.trim()).filter((s) => s.length >= 4 && !GENERIC_KEYWORD_STOPWORDS.has(s));
    for (const dp of domParts) {
      if (matchesPhrase(lower, dp)) {
        score += 14;
        strongHits += 1;
        matched.add(dp);
      }
    }

    // 3. Curated high-signal synonym map match
    for (const intent of DOMAIN_INTENT_MAP) {
      if (domLow.includes(intent.domainMatch) || subLow.includes(intent.domainMatch)) {
        for (const term of intent.terms) {
          if (matchesPhrase(lower, term)) {
            score += term.includes(" ") ? 16 : 12;
            strongHits += 1;
            matched.add(term);
          }
        }
      }
    }

    // 4. Clean non-stopword workbook keywords (low weight tiebreaker)
    for (const kw of profile.keywords) {
      const k = kw.trim().toLowerCase();
      if (k.length < 4 || GENERIC_KEYWORD_STOPWORDS.has(k) || matched.has(k)) continue;
      if (matchesPhrase(lower, k)) {
        score += 3;
        matched.add(k);
      }
    }

    // 5. Tiebreaker: prefer profiles with more specific features
    if (score > 0 && profile.suggestedFeatures.length >= 5) {
      score += 0.5;
    }

    if (score >= 10 || (strongHits >= 1 && score >= 6)) {
      scored.push({
        profile,
        score,
        keywords: Array.from(matched),
        strongHits,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || b.strongHits - a.strongHits);

  if (scored.length === 0) {
    return {
      primary: GENERAL_PROFILE,
      allMatches: [GENERAL_PROFILE],
      matchedKeywords: [],
      isMixedDomain: false,
      isStrongMatch: false,
    };
  }

  const primary = scored[0].profile;
  // Secondary domain must be a genuinely DIFFERENT domain with a strong score
  const secondaryEntry = scored.find(
    (s) =>
      s.profile.domain.toLowerCase() !== primary.domain.toLowerCase() &&
      s.score >= 12
  );

  const topProfiles = secondaryEntry ? [primary, secondaryEntry.profile] : [primary];
  const allKw = Array.from(
    new Set([...scored[0].keywords, ...(secondaryEntry ? secondaryEntry.keywords : [])])
  );

  return {
    primary,
    allMatches: topProfiles,
    matchedKeywords: allKw,
    isMixedDomain: Boolean(secondaryEntry),
    isStrongMatch: scored[0].strongHits >= 1,
  };
}
