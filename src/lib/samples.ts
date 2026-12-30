export interface SampleRequest {
  id: string;
  title: string;
  channel: "Email" | "WhatsApp" | "Slack" | "DM";
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "modern-site",
    title: "Vague modern website",
    channel: "DM",
    text: "Hey! Need you to build a modern website quickly for our local dental clinic. Keep it simple and clean so patients can find us easily. Let me know how much and when you can start ASAP.",
  },
  {
    id: "bakery-shop",
    title: "Local bakery redesign",
    channel: "Email",
    text: "Hi, we want to redesign our bakery website. We have 4 pages in mind: Home, Menu, About, and Contact with a contact form for catering inquiries. We already have a logo and some iPhone photos, not sure if they're good enough. Need it live by June 15 for our grand reopening. Budget is around $2,500.",
  },
  {
    id: "saas-landing",
    title: "SaaS landing page (Slack)",
    channel: "Slack",
    text: "Can you whip up a sleek, high-converting landing page for our new B2B analytics tool? Needs a hero, features, pricing, and waitlist signup form. Built in Next.js and deployed on Vercel. Copy is still being drafted by our founder. Looking to launch next week if possible.",
  },
  {
    id: "shopify-store",
    title: "Candle store on Shopify",
    channel: "Email",
    text: "Hello, we sell handmade soy candles and want a basic Shopify store ASAP. Maybe 12 products to start, Stripe/Shop Pay checkout, and an Instagram feed section. We want it to look professional and affordable. No copy yet—hoping you can help or tell us what you need.",
  },
  {
    id: "coach-portfolio",
    title: "Fitness coach site",
    channel: "WhatsApp",
    text: "Need a simple 3-page site for my online fitness coaching business (Home, Programs, Book a Call). I want a Calendly booking embed and a newsletter signup. Target audience is busy professionals. No hard deadline yet, just want it done soon. Budget flexible but reasonable.",
  },
  {
    id: "law-firm",
    title: "Boutique law firm",
    channel: "Email",
    text: "We're launching a boutique employment law firm and need a 5-page WordPress website. Pages: Home, Practice Areas, Attorneys, Insights/Blog, and Contact. Brand guidelines and headshots will be sent by Friday. Done when it's live on our domain, mobile-friendly, and passes basic SEO checks. Budget is $4,000-$5,500.",
  },
  {
    id: "restaurant-menu",
    title: "Quick restaurant menu page",
    channel: "WhatsApp",
    text: "Hey bro can u make a nice mobile-friendly website for my taco shop? Just needs the menu, hours, location map, and maybe online ordering somehow. Need it fast before summer hits!",
  },
  {
    id: "nonprofit-donate",
    title: "Nonprofit donation refresh",
    channel: "Email",
    text: "Our community youth nonprofit wants to refresh our outdated site. Main goal is increasing recurring monthly donations. We need a donation checkout integration, volunteer signup form, and an events calendar. Board approves final design. Deadline is August 1. Please quote with a breakdown.",
  },
  {
    id: "photography-portfolio",
    title: "Wedding photographer portfolio",
    channel: "DM",
    text: "Hi! Love your work. I'm a wedding photographer looking for a clean, minimal portfolio site similar to Studio Aurora. Needs a gallery with filters and a contact form. I have all photos ready in Google Drive. Would love to launch in 3 weeks. Budget around £1,800.",
  },
  {
    id: "consulting-deck-site",
    title: "Consultant microsite",
    channel: "Slack",
    text: "Need a one-page website for our independent HR consulting team. Should look credible and modern, explain our services, show 3 testimonials, and include a Calendly link. We'll provide the copy and logo. Launch target: end of the month.",
  },
  {
    id: "event-microsite",
    title: "Tech conference microsite",
    channel: "Email",
    text: "We're hosting a 1-day design conference on October 12 and need an event website. Sections: Hero, Speakers, Schedule, Sponsors, FAQ, and Ticket Checkout via Stripe. Need the first draft in 10 days and final site live in 3 weeks. Include 2 rounds of revisions and full handoff docs.",
  },
  {
    id: "bare-minimum",
    title: "Ultra-short chat ping",
    channel: "WhatsApp",
    text: "Need a small app built for my business ASAP. Can we talk budget and timeline? Keep it simple.",
  },
];
