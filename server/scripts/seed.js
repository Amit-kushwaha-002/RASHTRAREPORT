import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Article } from '../src/models/Article.js';
import { Bookmark } from '../src/models/Bookmark.js';
import { Category } from '../src/models/Category.js';
import { Like } from '../src/models/Like.js';
import { ReadingHistory } from '../src/models/ReadingHistory.js';
import { SiteSettings } from '../src/models/SiteSettings.js';
import { User } from '../src/models/User.js';
import { estimateReadingTime, slugify } from '../src/utils/sanitize.js';

const CATEGORIES = [
  {
    name: 'India',
    nameHi: 'भारत',
    slug: 'india',
    description: 'National policy, infrastructure, governance, and society across Indian states.',
    displayOrder: 1,
  },
  {
    name: 'World',
    nameHi: 'विश्व',
    slug: 'world',
    description: 'Global diplomacy, multilateral shifts, climate treaties, and international reporting.',
    displayOrder: 2,
  },
  {
    name: 'Politics',
    nameHi: 'राजनीति',
    slug: 'politics',
    description: 'Parliamentary debates, federal dynamics, electoral reforms, and public institutions.',
    displayOrder: 3,
  },
  {
    name: 'Madhya Pradesh',
    nameHi: 'मध्य प्रदेश',
    slug: 'madhya-pradesh',
    description: 'Dedicated reporting from Bhopal, Indore, Gwalior, Jabalpur, and rural heartlands.',
    displayOrder: 4,
  },
  {
    name: 'Business',
    nameHi: 'व्यापार',
    slug: 'business',
    description: 'Macroeconomics, RBI policy, manufacturing corridors, startups, and capital markets.',
    displayOrder: 5,
  },
  {
    name: 'Technology',
    nameHi: 'तकनीक',
    slug: 'technology',
    description: 'Digital public infrastructure, AI governance, semiconductors, and cybersecurity.',
    displayOrder: 6,
  },
  {
    name: 'Sports',
    nameHi: 'खेल',
    slug: 'sports',
    description: 'Cricket analytics, Olympic training pathways, grassroots athletics, and chess.',
    displayOrder: 7,
  },
  {
    name: 'Entertainment',
    nameHi: 'मनोरंजन',
    slug: 'entertainment',
    description: 'Regional cinema, independent streaming, classical arts, and cultural preservation.',
    displayOrder: 8,
  },
  {
    name: 'Science',
    nameHi: 'विज्ञान',
    slug: 'science',
    description: 'Space missions, oceanography, renewable physics, and indigenous research.',
    displayOrder: 9,
  },
  {
    name: 'Health',
    nameHi: 'स्वास्थ्य',
    slug: 'health',
    description: 'Public healthcare networks, clinical breakthroughs, nutrition, and air quality.',
    displayOrder: 10,
  },
  {
    name: 'Opinion',
    nameHi: 'विचार',
    slug: 'opinion',
    description: 'Longform essays, policy critiques, and diverse perspectives from independent columnists.',
    displayOrder: 11,
  },
];

const LOCATIONS = {
  delhi: { country: 'India', state: 'Delhi', city: 'New Delhi', lat: 28.6139, lng: 77.209 },
  bhopal: { country: 'India', state: 'Madhya Pradesh', city: 'Bhopal', lat: 23.2599, lng: 77.4126 },
  indore: { country: 'India', state: 'Madhya Pradesh', city: 'Indore', lat: 22.7196, lng: 75.8577 },
  mumbai: { country: 'India', state: 'Maharashtra', city: 'Mumbai', lat: 19.076, lng: 72.8777 },
  bengaluru: { country: 'India', state: 'Karnataka', city: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  chennai: { country: 'India', state: 'Tamil Nadu', city: 'Chennai', lat: 13.0827, lng: 80.2707 },
  hyderabad: { country: 'India', state: 'Telangana', city: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  kolkata: { country: 'India', state: 'West Bengal', city: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  jaipur: { country: 'India', state: 'Rajasthan', city: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  guwahati: { country: 'India', state: 'Assam', city: 'Guwahati', lat: 26.1445, lng: 91.7362 },
  ahmedabad: { country: 'India', state: 'Gujarat', city: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  lucknow: { country: 'India', state: 'Uttar Pradesh', city: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  tokyo: { country: 'Japan', state: 'Tokyo', city: 'Tokyo', lat: 35.6762, lng: 139.6503 },
  london: { country: 'United Kingdom', state: 'Greater London', city: 'London', lat: 51.5072, lng: -0.1276 },
  brussels: { country: 'Belgium', state: 'Brussels', city: 'Brussels', lat: 50.8503, lng: 4.3517 },
  singapore: { country: 'Singapore', state: 'Singapore', city: 'Singapore', lat: 1.3521, lng: 103.8198 },
  washington: { country: 'United States', state: 'DC', city: 'Washington', lat: 38.9072, lng: -77.0369 },
  nairobi: { country: 'Kenya', state: 'Nairobi', city: 'Nairobi', lat: -1.2921, lng: 36.8219 },
};

const STORY_TEMPLATES = [
  // 1-6: Lead & Featured National / Policy
  {
    title: 'Inside India’s High-Speed Freight Spine: How Dedicated Rail Corridors Are Rewiring Supply Chains',
    subtitle: 'Demonstration Special Report: Tracking transit times, cold-chain exports, and industrial cluster growth across six states.',
    summary: 'Dedicated freight corridors are cutting container transit times between northern industrial hubs and western ports by nearly 40 percent, reshaping logistics economics for small manufacturers and agricultural exporters.',
    category: 'india',
    location: LOCATIONS.delhi,
    tags: ['infrastructure', 'railways', 'logistics', 'supply-chain'],
    isFeatured: true,
    isBreaking: true,
    isShort: true,
    isCinematic: true,
    isVisualStory: true,
    views: 4820,
    translationGroup: 'freight-spine-2026',
    whyItMatters: 'Lower freight turnaround times reduce post-harvest spoilage and strengthen export competitiveness for inland manufacturing hubs.',
    timeline: [
      { date: '2021-04', title: 'Initial Corridor Sections Open', description: 'First commercial double-stack electric container trains enter operation.' },
      { date: '2024-09', title: 'Signaling Modernization', description: 'Automated train control systems double daily freight path capacity.' },
      { date: '2026-11', title: 'Multimodal Port Integration', description: 'Direct rail-to-berth spurs go live at western maritime terminals.' },
    ],
  },
  {
    title: 'Bhopal and Indore Launch Integrated Clean-Mobility Grid With Solar-Powered Depot Charging',
    subtitle: 'Demonstration Dispatch: Madhya Pradesh’s urban transit overhaul pairs electric buses with rooftop solar microgrids.',
    summary: 'Municipal transit authorities in Bhopal and Indore have synchronized 420 electric buses with daytime solar charging depots, cutting diesel emissions and stabilizing peak-hour commuter schedules across core arterial corridors.',
    category: 'madhya-pradesh',
    location: LOCATIONS.bhopal,
    tags: ['madhya-pradesh', 'clean-energy', 'urban-transit', 'bhopal', 'indore'],
    isFeatured: true,
    isBreaking: true,
    isShort: true,
    isVisualStory: true,
    views: 3910,
    translationGroup: 'mp-clean-mobility-2026',
    whyItMatters: 'Mid-sized Indian cities are proving that municipal solar-plus-transit models can lower operating costs while cutting urban PM2.5.',
    timeline: [
      { date: '2025-03', title: 'Solar Depot Tenders', description: 'Joint procurement approved for Bhopal and Indore transit authorities.' },
      { date: '2026-06', title: 'First 200 Buses Deployed', description: 'Core BRTS and ring-road routes transition to zero-emission fleets.' },
      { date: '2026-12', title: 'Grid Synchronization Complete', description: 'Smart load balancing connects depot batteries to municipal feeders.' },
    ],
  },
  {
    title: 'Parliamentary Committee Recommends Transparent Audit Standards for Municipal Green Bonds',
    subtitle: 'Demonstration Report: New disclosure rules aim to widen institutional investor participation in civic infrastructure.',
    summary: 'A bipartisan parliamentary panel has proposed standardized impact-reporting benchmarks for municipal green bonds, seeking to unlock long-term domestic capital for water treatment, urban drainage, and climate-resilient housing.',
    category: 'politics',
    location: LOCATIONS.delhi,
    tags: ['parliament', 'municipal-finance', 'green-bonds', 'governance'],
    isFeatured: true,
    isShort: true,
    views: 3250,
    translationGroup: 'green-bonds-audit-2026',
    whyItMatters: 'Standardized audits build trust so tier-2 cities can raise affordable capital without relying solely on central grants.',
  },
  {
    title: 'Semiconductor Packaging Clusters in Gujarat and Assam Hit First Cleanroom Validation Milestones',
    subtitle: 'Demonstration Analysis: Domestic OSAT facilities prepare for commercial chip testing runs in early 2027.',
    summary: 'Engineers at two flagship semiconductor assembly and testing plants have completed initial cleanroom certification, marking a practical step toward building resilient domestic electronics supply chains.',
    category: 'technology',
    location: LOCATIONS.ahmedabad,
    tags: ['semiconductors', 'manufacturing', 'deep-tech', 'gujarat', 'assam'],
    isFeatured: true,
    isBreaking: true,
    isShort: true,
    views: 4120,
    translationGroup: 'semiconductor-osat-2026',
    whyItMatters: 'Local chip packaging reduces import bottlenecks for automotive, telecom, and industrial electronics makers.',
  },
  {
    title: 'RBI Signals Data-Dependent Rate Pause as Rural Food Inflation Moderates Across Rabi Belt',
    subtitle: 'Demonstration Markets Brief: Treasury yields steady after reservoir levels boost winter crop outlook.',
    summary: 'Central bank policymakers emphasized price stability and credit discipline in their latest monetary bulletin, noting healthier reservoir storage and steadier wholesale vegetable arrivals across central and northern India.',
    category: 'business',
    location: LOCATIONS.mumbai,
    tags: ['rbi', 'inflation', 'economy', 'markets', 'agriculture'],
    isFeatured: true,
    isShort: true,
    views: 3680,
    translationGroup: 'rbi-rate-pause-2026',
    whyItMatters: 'Stable borrowing costs support MSME capital expenditure while easing household debt servicing pressures.',
  },
  {
    title: 'Global Maritime Trade Talks in Singapore Prioritize Low-Carbon Shipping Corridors',
    subtitle: 'Demonstration International Brief: Port authorities commit to shared digital customs and green methanol bunkering standards.',
    summary: 'Delegates from 28 maritime nations agreed on common emissions verification protocols for container vessels operating along Indo-Pacific trade lanes, aiming to cut port idling delays by 30 percent.',
    category: 'world',
    location: LOCATIONS.singapore,
    tags: ['maritime', 'trade', 'indo-pacific', 'climate'],
    isFeatured: true,
    isShort: true,
    views: 2890,
    whyItMatters: 'Green port standards affect export freight costs for Indian textiles, pharmaceuticals, and engineering goods.',
  },

  // 7-16: More India & Madhya Pradesh & Politics
  {
    title: 'Narmada Basin Watershed Sensors Help Farmers Schedule Precision Drip Irrigation',
    subtitle: 'Demonstration Field Report: District cooperatives in Hoshangabad and Sehore adopt open-source soil telemetry.',
    summary: 'Over 14,000 smallholder farms along the Narmada basin are using low-cost moisture probes linked to community weather alerts, conserving groundwater during critical winter sowing windows.',
    category: 'madhya-pradesh',
    location: LOCATIONS.bhopal,
    tags: ['narmada', 'agritech', 'water-conservation', 'madhya-pradesh'],
    isShort: true,
    isVisualStory: true,
    views: 2450,
    whyItMatters: 'Precision irrigation raises crop resilience while protecting regional aquifers from seasonal over-extraction.',
  },
  {
    title: 'Indore Startup Corridor Expands Deep-Tech Incubation With Shared Testing Labs',
    subtitle: 'Demonstration Report: Hardware and biotech founders gain subsidized prototyping access in central India.',
    summary: 'A public-academic consortium in Indore has opened shared robotics and diagnostics testing labs, enabling early-stage founders to validate prototypes locally without relocating to coastal metros.',
    category: 'madhya-pradesh',
    location: LOCATIONS.indore,
    tags: ['indore', 'startups', 'incubation', 'madhya-pradesh'],
    isShort: true,
    views: 2110,
  },
  {
    title: 'Northeast Rail Bridges Open Year-Round All-Weather Access to Border Valley Towns',
    subtitle: 'Demonstration Infrastructure Report: Engineered slope stabilization cuts monsoon landslide disruptions.',
    summary: 'New prestressed concrete viaducts and sensor-monitored embankments along key northeastern corridors are maintaining uninterrupted freight and medical supply movement through heavy rainfall periods.',
    category: 'india',
    location: LOCATIONS.guwahati,
    tags: ['northeast', 'connectivity', 'bridges', 'assam'],
    isShort: true,
    isVisualStory: true,
    views: 2630,
  },
  {
    title: 'Digital Land Record Modernization Reaches 85 Percent Parcel Verification in Pilot Districts',
    subtitle: 'Demonstration Governance Analysis: Satellite resurveys and Aadhaar-linked consent aim to curb property disputes.',
    summary: 'District revenue offices integrating drone orthophotos with mutation registries report faster agricultural credit approvals and fewer boundary litigation filings in rural courts.',
    category: 'india',
    location: LOCATIONS.lucknow,
    tags: ['land-records', 'governance', 'digital-india'],
    isShort: true,
    views: 1980,
  },
  {
    title: 'State Finance Commissions Debate Formula Updates for Urban Local Body Devolution',
    subtitle: 'Demonstration Policy Watch: Economists urge predictable multi-year revenue sharing for fast-growing towns.',
    summary: 'Fiscal policy experts reviewing state devolution frameworks call for ring-fenced sanitation and stormwater grants tied to transparent municipal accounting.',
    category: 'politics',
    location: LOCATIONS.jaipur,
    tags: ['federalism', 'municipalities', 'public-finance'],
    views: 1740,
  },
  {
    title: 'Election Tech Panel Reviews Open-Source Audit Trails for Local Body Voter Lists',
    subtitle: 'Demonstration Brief: Civic technologists recommend plain-language change logs to strengthen public trust.',
    summary: 'A technical advisory group has outlined open verification standards allowing citizens to track electoral roll additions and deletions with clear documentation.',
    category: 'politics',
    location: LOCATIONS.delhi,
    tags: ['elections', 'civic-tech', 'transparency'],
    views: 1890,
  },
  {
    title: 'Coastal Mangrove Restoration Shields Delta Villages From Extreme Tide Surges',
    subtitle: 'Demonstration Climate Feature: Community nurseries replant 1.8 million native saplings across eastern estuaries.',
    summary: 'Fishery cooperatives and marine ecologists working in eastern coastal blocks demonstrate that restored mangrove belts dissipate storm-wave energy while boosting crab and prawn yields.',
    category: 'india',
    location: LOCATIONS.kolkata,
    tags: ['climate-adaptation', 'mangroves', 'ecology'],
    isCinematic: true,
    isVisualStory: true,
    views: 3120,
  },
  {
    title: 'Chennai Port Automates Cold-Chain Customs Clearance for Perishable Pharma Exports',
    subtitle: 'Demonstration Trade Report: IoT temperature logs now sync directly with customs inspection desks.',
    summary: 'Exporters of vaccines and biologics report a 28 percent reduction in tarmac waiting time after automated cold-chain telemetry went live across southern port gateways.',
    category: 'india',
    location: LOCATIONS.chennai,
    tags: ['exports', 'pharma', 'chennai', 'trade'],
    views: 1650,
  },

  // 15-24: World & Business & Tech
  {
    title: 'European Regulators Finalize Interoperable Standards for Industrial Battery Passports',
    subtitle: 'Demonstration World Brief: Carbon footprint and mineral sourcing disclosures become mandatory for EV supply chains.',
    summary: 'Starting next year, battery manufacturers exporting to European markets must embed scannable lifecycle passports detailing recycled cobalt, lithium sourcing, and repairability scores.',
    category: 'world',
    location: LOCATIONS.brussels,
    tags: ['eu', 'batteries', 'supply-chain', 'regulation'],
    isShort: true,
    views: 2040,
  },
  {
    title: 'Tokyo Grid Operators Trial Bidirectional EV Charging to Stabilize Evening Peak Demand',
    subtitle: 'Demonstration Energy Report: Parked commuter fleets feed stored solar power back into neighborhood substations.',
    summary: 'Japanese utilities testing vehicle-to-grid software across 12,000 residential chargers report smoother frequency control during sudden evening temperature drops.',
    category: 'world',
    location: LOCATIONS.tokyo,
    tags: ['japan', 'ev-grid', 'energy-storage'],
    views: 1790,
  },
  {
    title: 'East African Fintech Corridors Adopt Instant Cross-Border Settlement Rails',
    subtitle: 'Demonstration Global Economy: Lower remittance fees benefit small cross-border traders and diaspora families.',
    summary: 'Regional central banks linking instant payment switches across Nairobi, Kampala, and Kigali have cut settlement delays from three days to under ten seconds.',
    category: 'world',
    location: LOCATIONS.nairobi,
    tags: ['fintech', 'africa', 'payments'],
    views: 1520,
  },
  {
    title: 'UK Universities and Indian Institutes Launch Joint Climate Modeling Fellowships',
    subtitle: 'Demonstration Education & Diplomacy: High-resolution monsoon forecasting takes center stage.',
    summary: 'Atmospheric scientists in London and Bengaluru are pooling supercomputing datasets to improve district-level cloudburst lead times ahead of the 2027 monsoon.',
    category: 'world',
    location: LOCATIONS.london,
    tags: ['climate-science', 'uk', 'research'],
    views: 1410,
  },
  {
    title: 'US Trade Desk Reviews Critical Mineral Recycling Incentives for Clean-Tech Manufacturing',
    subtitle: 'Demonstration Policy Report: Domestic recovery of rare-earth magnets gains bipartisan committee backing.',
    summary: 'Industrial policymakers in Washington are evaluating tax credits for closed-loop rare-earth refining to ease dependence on concentrated primary mining.',
    category: 'world',
    location: LOCATIONS.washington,
    tags: ['critical-minerals', 'industrial-policy', 'usa'],
    views: 1590,
  },
  {
    title: 'UPI Cross-Border Merchant Acceptance Expands Across Eight Asian and Gulf Travel Hubs',
    subtitle: 'Demonstration Finance Report: Real-time QR settlements simplify retail payments for Indian travelers and MSMEs.',
    summary: 'Payment network operators added 45,000 overseas merchant terminals to instant QR interoperability rails this quarter, lowering foreign-exchange conversion markups.',
    category: 'business',
    location: LOCATIONS.mumbai,
    tags: ['upi', 'fintech', 'payments', 'travel'],
    isShort: true,
    views: 3440,
  },
  {
    title: 'Domestic Textile Mills Pivot Toward Recycled Fiber Blends to Meet Global Buyer Mandates',
    subtitle: 'Demonstration Industry Report: Surat and Tiruppur clusters invest in waterless dyeing units.',
    summary: 'Mid-sized apparel exporters are upgrading dyeing lines and traceability software as international retail chains tighten water-usage and recycled-content thresholds.',
    category: 'business',
    location: LOCATIONS.ahmedabad,
    tags: ['textiles', 'sustainability', 'exports'],
    views: 1870,
  },
  {
    title: 'Commercial Real Estate Shifts Toward Tier-2 GCC Campuses in Indore, Jaipur, and Kochi',
    subtitle: 'Demonstration Corporate Brief: Global capability centers cite lower attrition and engineering talent retention.',
    summary: 'New leasing data shows engineering and analytics centers expanding outside traditional metro hubs, spurring Grade-A workspace construction in emerging state capitals.',
    category: 'business',
    location: LOCATIONS.hyderabad,
    tags: ['gcc', 'real-estate', 'jobs'],
    views: 2180,
  },
  {
    title: 'Open-Source Indic Voice Models Bring Offline Agricultural Advisories to Feature Phones',
    subtitle: 'Demonstration AI Report: Compact speech recognition runs locally in 11 Indian languages without cloud latency.',
    summary: 'Researchers have released quantized speech-to-speech models capable of answering crop disease and mandi price questions in Hindi, Marathi, Tamil, and Bundeli over basic voice calls.',
    category: 'technology',
    location: LOCATIONS.bengaluru,
    tags: ['ai', 'indic-languages', 'open-source', 'agritech'],
    isShort: true,
    views: 3310,
    translationGroup: 'indic-voice-ai-2026',
  },
  {
    title: 'CERT-In Publishes Updated Zero-Trust Playbook for Municipal Water and Power Utilities',
    subtitle: 'Demonstration Cybersecurity Brief: Air-gapped backups and continuous telemetry audit become baseline requirements.',
    summary: 'New operational technology guidelines aim to shield civic water treatment plants and regional electricity load dispatchers from ransomware disruptions.',
    category: 'technology',
    location: LOCATIONS.delhi,
    tags: ['cybersecurity', 'infrastructure', 'zero-trust'],
    isShort: true,
    views: 2090,
  },

  // 25-36: Science, Health, Sports, Entertainment, Opinion
  {
    title: 'ISRO Thermal Imaging Payload Maps Urban Heat Islands Across 25 Indian Cities',
    subtitle: 'Demonstration Science Report: High-resolution infrared datasets guide cool-roof and tree-canopy zoning.',
    summary: 'Satellite thermal maps released by space researchers pinpoint surface temperature spikes of up to 7 degrees Celsius in dense asphalt districts compared to shaded neighborhoods.',
    category: 'science',
    location: LOCATIONS.bengaluru,
    tags: ['isro', 'earth-observation', 'urban-heat', 'space'],
    isShort: true,
    isVisualStory: true,
    views: 3560,
    translationGroup: 'isro-heat-islands-2026',
  },
  {
    title: 'Deep-Ocean Acoustic Buoys Improve Tsunami Early Warning Verification in Bay of Bengal',
    subtitle: 'Demonstration Ocean Science: Real-time seabed pressure telemetry cuts false-alarm latency.',
    summary: 'Oceanographic institutes deployed upgraded seabed sensors capable of distinguishing submarine landslides from tectonic shifts within 90 seconds of seismic detection.',
    category: 'science',
    location: LOCATIONS.chennai,
    tags: ['oceanography', 'tsunami-warning', 'science'],
    views: 1930,
  },
  {
    title: 'Perovskite-Silicon Tandem Solar Cells Cross 29 Percent Efficiency in Pune Lab Trials',
    subtitle: 'Demonstration Clean-Tech Research: Researchers test humidity-sealed encapsulation for tropical climates.',
    summary: 'Material scientists report stable outdoor performance over 1,500 thermal cycles, bringing ultra-high-efficiency tandem solar panels closer to commercial pilot lines.',
    category: 'science',
    location: LOCATIONS.mumbai,
    tags: ['solar', 'materials-science', 'renewables'],
    views: 2210,
  },
  {
    title: 'Primary Health Centers Roll Out Portable Point-of-Care Screening for Anemia and Diabetes',
    subtitle: 'Demonstration Public Health: Non-invasive optical devices cut diagnostic turnaround in rural clinics.',
    summary: 'District hospitals across Madhya Pradesh and Odisha are integrating handheld screening kits with digital health IDs, enabling same-day nutritional and clinical follow-up.',
    category: 'health',
    location: LOCATIONS.bhopal,
    tags: ['public-health', 'diagnostics', 'rural-healthcare'],
    isShort: true,
    views: 2490,
  },
  {
    title: 'AI-Assisted TB Radiology Screening Cuts Rural Clinic Diagnosis Wait From Two Weeks to One Hour',
    subtitle: 'Demonstration Health Report: Portable X-ray vans reach remote block headquarters.',
    summary: 'Mobile chest X-ray units equipped with validated triage algorithms are helping community physicians detect early-stage pulmonary tuberculosis during single-day village camps.',
    category: 'health',
    location: LOCATIONS.jaipur,
    tags: ['tuberculosis', 'medtech', 'health'],
    isShort: true,
    views: 2670,
  },
  {
    title: 'Sleep Deprivation Among Night-Shift Logistics Workers Emerges as Urban Safety Priority',
    subtitle: 'Demonstration Health Investigation: Occupational medicine experts call for regulated rest bays.',
    summary: 'A multi-city clinical survey links irregular gig-delivery schedules to rising cardiovascular strain and highway fatigue, prompting calls for mandatory rest-hour safeguards.',
    category: 'health',
    location: LOCATIONS.delhi,
    tags: ['occupational-health', 'gig-economy', 'public-health'],
    views: 1840,
  },
  {
    title: 'National Chess Academy Expands District Coaching Network After Historic Olympiad Surge',
    subtitle: 'Demonstration Sports Report: School-level tactical bootcamps reach 180 smaller towns.',
    summary: 'Following breakthrough performances by young Indian grandmasters, regional chess federations are pairing school teachers with online endgame analysis tools.',
    category: 'sports',
    location: LOCATIONS.chennai,
    tags: ['chess', 'olympiad', 'youth-sports'],
    isShort: true,
    views: 2980,
  },
  {
    title: 'Domestic Cricket Biomechanics Labs Use High-Speed Motion Capture to Prevent Pace Bowler Injuries',
    subtitle: 'Demonstration Sports Analytics: Workload algorithms track bowling-crease landing forces.',
    summary: 'State cricket associations are adopting wearable inertial sensors to flag lumbar stress early during grueling multi-day red-ball seasons.',
    category: 'sports',
    location: LOCATIONS.bengaluru,
    tags: ['cricket', 'sports-science', 'analytics'],
    isShort: true,
    views: 2740,
  },
  {
    title: 'Archery and Athletics Centers in Tribal Belts Produce Record Junior National Qualifiers',
    subtitle: 'Demonstration Grassroots Sports: Nutritional support and synthetic tracks transform district talent pipelines.',
    summary: 'Coaches in Jharkhand and Madhya Pradesh credit year-round residential camps for producing medal contenders across recurve archery and middle-distance track events.',
    category: 'sports',
    location: LOCATIONS.bhopal,
    tags: ['athletics', 'archery', 'grassroots'],
    views: 1920,
  },
  {
    title: 'Independent Regional Cinema Finds Global Theatrical Footing Without Formulaic Dubbing',
    subtitle: 'Demonstration Culture Feature: Subtitled Malayalam, Marathi, and Assamese films draw packed festival halls.',
    summary: 'Distributors report strong overseas box-office runs for intimate regional dramas, proving audiences embrace authentic local dialects paired with crisp subtitles.',
    category: 'entertainment',
    location: LOCATIONS.mumbai,
    tags: ['cinema', 'regional-film', 'culture'],
    isShort: true,
    isVisualStory: true,
    views: 2340,
  },
  {
    title: 'Restoration Archivists Digitize 4,000 Hours of Rare Hindustani Classical Radio Concerts',
    subtitle: 'Demonstration Arts Report: High-bitrate preservation rescues fragile magnetic tapes from the 1960s.',
    summary: 'Sound engineers and musicologists are cataloging forgotten mehfil recordings from Bhopal, Gwalior, and Lucknow into an open public listening archive.',
    category: 'entertainment',
    location: LOCATIONS.bhopal,
    tags: ['classical-music', 'heritage', 'archives'],
    views: 1680,
  },
  {
    title: 'Opinion: Why India’s Urban Planning Must Treat Shade and Public Benches as Core Infrastructure',
    subtitle: 'Demonstration Editorial: Heat-resilient cities begin at sidewalk eye level, not flyover blueprints.',
    summary: 'As summer wet-bulb temperatures climb, municipal budgets must prioritize shaded pedestrian corridors, drinking fountains, and permeable pavements alongside transit lines.',
    category: 'opinion',
    location: LOCATIONS.delhi,
    tags: ['urban-planning', 'climate', 'opinion'],
    isShort: true,
    views: 2810,
  },

  // 37-46: Additional Shorts & Depth Stories across categories
  {
    title: 'Opinion: The Case for Plain-Language Public Budgets Every Citizen Can Audit',
    subtitle: 'Demonstration Column: Machine-readable civic spending tables unlock local accountability.',
    summary: 'When ward-level road and drainage contracts are published in simple searchable formats, citizens become constructive partners in municipal execution.',
    category: 'opinion',
    location: LOCATIONS.mumbai,
    tags: ['budgets', 'civic-engagement', 'opinion'],
    views: 1570,
  },
  {
    title: 'Opinion: Beyond Hype — What Real AI Literacy Looks Like in Indian Classrooms',
    subtitle: 'Demonstration Essay: Critical reading and verification matter more than prompt tricks.',
    summary: 'Preparing students for an automated economy means teaching statistical reasoning, source verification, and foundational problem solving rather than short-lived software trends.',
    category: 'opinion',
    location: LOCATIONS.bengaluru,
    tags: ['education', 'ai-literacy', 'opinion'],
    views: 2140,
  },
  {
    title: 'Battery Swapping Stations Standardize Connectors for Urban Last-Mile Three-Wheelers',
    subtitle: 'Demonstration Mobility Brief: Interoperable packs cut charging downtime for delivery riders.',
    summary: 'A unified connector specification backed by fleet operators allows electric three-wheelers to swap depleted packs in under two minutes across metro neighborhoods.',
    category: 'technology',
    location: LOCATIONS.hyderabad,
    tags: ['ev', 'mobility', 'battery-swapping'],
    isShort: true,
    views: 1860,
  },
  {
    title: 'Cold-Storage Cooperatives Cut Tomato Price Volatility Across Malwa Farming Clusters',
    subtitle: 'Demonstration Agri-Business: Solar-powered modular chillers extend shelf life by 18 days.',
    summary: 'Farmer producer organizations in Ujjain and Dewas are avoiding distress harvest sales by storing surplus produce in village-level evaporative cold rooms.',
    category: 'madhya-pradesh',
    location: LOCATIONS.indore,
    tags: ['malwa', 'agriculture', 'cold-chain'],
    views: 1750,
  },
  {
    title: 'Global Aviation Regulators Test Sustainable Fuel Blending Mandates on Trunk Routes',
    subtitle: 'Demonstration World Business: Bio-feedstock supply remains the biggest hurdle to scale.',
    summary: 'Airlines flying Europe-Asia corridors are signing multi-year offtake agreements for agricultural-waste jet fuel as emissions reporting tightens.',
    category: 'world',
    location: LOCATIONS.london,
    tags: ['aviation', 'saf', 'climate'],
    views: 1490,
  },
  {
    title: 'Museum Curators Reimagine Stepwell Architecture Through Interactive Light Installations',
    subtitle: 'Demonstration Arts & Heritage: Contemporary designers spotlight historic water-harvesting engineering.',
    summary: 'An exhibition touring Ahmedabad and Jaipur pairs archival architectural drawings of ancient baoris with acoustic water-conservation installations.',
    category: 'entertainment',
    location: LOCATIONS.jaipur,
    tags: ['architecture', 'heritage', 'design'],
    isVisualStory: true,
    views: 1620,
  },
  {
    title: 'Quantum Key Distribution Link Successfully Tested Over 140 km of Commercial Fiber',
    subtitle: 'Demonstration Telecom Science: Banking networks explore tamper-evident encryption channels.',
    summary: 'Physicists and telecom engineers demonstrated stable quantum-encrypted key exchange across live metropolitan optical fiber without dedicated dark-fiber trenches.',
    category: 'science',
    location: LOCATIONS.hyderabad,
    tags: ['quantum', 'encryption', 'telecom'],
    views: 2050,
  },
  {
    title: 'National Badminton Doubles Pair Credits Video Telemetry for Net-Play Turnaround',
    subtitle: 'Demonstration Sports Analysis: Micro-second reaction drills sharpen third-game finishes.',
    summary: 'High-performance analysts breaking down shuttle return angles helped national doubles pairings cut unforced net errors by a fifth this season.',
    category: 'sports',
    location: LOCATIONS.hyderabad,
    tags: ['badminton', 'analytics', 'sports'],
    views: 1770,
  },
  {
    title: 'Urban Heat Action Plans Mandate Midday Shade Breaks for Outdoor Construction Crews',
    subtitle: 'Demonstration Labor & Health: Municipal tenders add hydration and shaded rest-tent clauses.',
    summary: 'Updated civic building codes require contractors to reschedule heavy outdoor masonry away from peak afternoon heat alerts.',
    category: 'health',
    location: LOCATIONS.ahmedabad,
    tags: ['heatwave', 'labor-safety', 'health'],
    views: 1990,
  },
  {
    title: 'Credit Guarantee Scheme Simplifies Collateral-Free Loans for Women-Led Micro Enterprises',
    subtitle: 'Demonstration Economy Brief: Digital cash-flow underwriting replaces legacy paperwork.',
    summary: 'Public sector lenders integrating GST invoice histories with credit guarantees report faster approvals for small food-processing and garment workshops.',
    category: 'business',
    location: LOCATIONS.lucknow,
    tags: ['msme', 'credit', 'inclusion'],
    views: 2130,
  },

  // 47-56: Bilingual Hindi Articles (linked via translationGroup to English reports + Hindi originals)
  {
    title: 'भारत का हाई-स्पीड फ्रेट कॉरिडोर: समर्पित रेल नेटवर्क कैसे बदल रहा है सप्लाई चेन',
    subtitle: 'डेमोंस्ट्रेशन विशेष रिपोर्ट: छह राज्यों में माल ढुलाई के समय और औद्योगिक निर्यात का विश्लेषण।',
    summary: 'समर्पित फ्रेट कॉरिडोर उत्तरी औद्योगिक केंद्रों और पश्चिमी बंदरगाहों के बीच कंटेनर आवाजाही का समय लगभग 40 प्रतिशत कम कर रहे हैं, जिससे छोटे निर्माताओं और कृषि निर्यातकों की लागत घट रही है।',
    category: 'india',
    language: 'hi',
    translationGroup: 'freight-spine-2026',
    location: LOCATIONS.delhi,
    tags: ['बुनियादी-ढांचा', 'रेलवे', 'लॉजिस्टिक्स'],
    isFeatured: true,
    isShort: true,
    views: 2340,
    whyItMatters: 'कम माल ढुलाई समय से कृषि उत्पादों की बर्बादी घटती है और घरेलू उद्योगों की निर्यात क्षमता बढ़ती है।',
  },
  {
    title: 'भोपाल और इंदौर में सौर ऊर्जा से चार्ज होने वाला एकीकृत इलेक्ट्रिक बस नेटवर्क शुरू',
    subtitle: 'डेमोंस्ट्रेशन डिस्पैच: मध्य प्रदेश के शहरी परिवहन में हरित ऊर्जा माइक्रोग्रिड का नया मॉडल।',
    summary: 'भोपाल और इंदौर के नगर परिवहन निकायों ने 420 इलेक्ट्रिक बसों को दिन के समय सौर ऊर्जा चार्जिंग डिपो से जोड़ा है, जिससे डीजल उत्सर्जन में कमी और समयबद्ध यात्रा सुनिश्चित हुई है।',
    category: 'madhya-pradesh',
    language: 'hi',
    translationGroup: 'mp-clean-mobility-2026',
    location: LOCATIONS.bhopal,
    tags: ['मध्य-प्रदेश', 'भोपाल', 'इंदौर', 'स्वच्छ-ऊर्जा'],
    isFeatured: true,
    isShort: true,
    views: 2150,
    whyItMatters: 'मझोले शहर दिखा रहे हैं कि सौर-आधारित सार्वजनिक परिवहन से संचालन लागत और वायु प्रदूषण दोनों कम हो सकते हैं।',
  },
  {
    title: 'संसदीय समिति ने नगर निगम ग्रीन बॉन्ड के लिए पारदर्शी ऑडिट मानकों की सिफारिश की',
    subtitle: 'डेमोंस्ट्रेशन रिपोर्ट: नए प्रकटीकरण नियमों से शहरी बुनियादी ढांचे में संस्थागत निवेश बढ़ने की उम्मीद।',
    summary: 'एक संसदीय पैनल ने नगर निगम ग्रीन बॉन्ड के लिए मानकीकृत प्रभाव-रिपोर्टिंग नियम प्रस्तावित किए हैं ताकि जल शोधन और जलवायु-अनुकूल आवास के लिए दीर्घकालिक पूंजी जुटाई जा सके।',
    category: 'politics',
    language: 'hi',
    translationGroup: 'green-bonds-audit-2026',
    location: LOCATIONS.delhi,
    tags: ['संसद', 'ग्रीन-बॉन्ड', 'शासन'],
    isShort: true,
    views: 1480,
  },
  {
    title: 'गुजरात और असम के सेमीकंडक्टर पैकेजिंग क्लस्टरों ने पहला क्लीनरूम परीक्षण चरण पूरा किया',
    subtitle: 'डेमोंस्ट्रेशन विश्लेषण: घरेलू OSAT संयंत्र 2027 की शुरुआत में व्यावसायिक चिप परीक्षण के लिए तैयार।',
    summary: 'दो प्रमुख सेमीकंडक्टर असेंबली और टेस्टिंग संयंत्रों के इंजीनियरों ने प्रारंभिक क्लीनरूम प्रमाणन पूरा कर लिया है, जो आत्मनिर्भर इलेक्ट्रॉनिक्स आपूर्ति श्रृंखला की दिशा में ठोस कदम है।',
    category: 'technology',
    language: 'hi',
    translationGroup: 'semiconductor-osat-2026',
    location: LOCATIONS.ahmedabad,
    tags: ['सेमीकंडक्टर', 'तकनीक', 'विनिर्माण'],
    isShort: true,
    views: 1920,
  },
  {
    title: 'रबी फसलों की बेहतर आवक के बीच आरबीआई ने डेटा-आधारित दर स्थिरता का संकेत दिया',
    subtitle: 'डेमोंस्ट्रेशन बाज़ार संक्षिप्त: जलाशयों के स्वस्थ स्तर से सर्दियों की फसल का अनुमान मजबूत।',
    summary: 'केंद्रीय बैंक के नीति निर्माताओं ने अपने नवीनतम बुलेटिन में मूल्य स्थिरता पर जोर देते हुए ग्रामीण खाद्य मुद्रास्फीति में नरमी और स्थिर थोक आपूर्ति का उल्लेख किया।',
    category: 'business',
    language: 'hi',
    translationGroup: 'rbi-rate-pause-2026',
    location: LOCATIONS.mumbai,
    tags: ['आरबीआई', 'अर्थव्यवस्था', 'मुद्रास्फीति'],
    isShort: true,
    views: 1710,
  },
  {
    title: 'ओपन-सोर्स भारतीय वॉइस मॉडल अब फीचर फोन पर भी दे रहे हैं ऑफलाइन कृषि सलाह',
    subtitle: 'डेमोंस्ट्रेशन एआई रिपोर्ट: 11 भारतीय भाषाओं में स्थानीय स्तर पर काम करने वाली वाणी तकनीक।',
    summary: 'शोधकर्ताओं ने ऐसे कॉम्पैक्ट वॉइस मॉडल जारी किए हैं जो सामान्य फोन कॉल पर हिंदी, मराठी, तमिल और बुंदेली में फसल रोग और मंडी भाव की जानकारी देते हैं।',
    category: 'technology',
    language: 'hi',
    translationGroup: 'indic-voice-ai-2026',
    location: LOCATIONS.bengaluru,
    tags: ['एआई', 'भारतीय-भाषाएं', 'कृषि-तकनीक'],
    isShort: true,
    views: 1840,
  },
  {
    title: 'इसरो के थर्मल इमेजिंग पेलोड ने 25 भारतीय शहरों में शहरी हीट आइलैंड का मानचित्रण किया',
    subtitle: 'डेमोंस्ट्रेशन विज्ञान रिपोर्ट: उच्च-रिज़ॉल्यूशन इन्फ्रारेड डेटा से कूल-रूफ योजना को मिलेगी मदद।',
    summary: 'अंतरिक्ष वैज्ञानिकों द्वारा जारी तापीय मानचित्रों से पता चलता है कि घने कंक्रीट क्षेत्रों में सतह का तापमान हरित क्षेत्रों की तुलना में 7 डिग्री सेल्सियस तक अधिक रहता है।',
    category: 'science',
    language: 'hi',
    translationGroup: 'isro-heat-islands-2026',
    location: LOCATIONS.bengaluru,
    tags: ['इसरो', 'विज्ञान', 'शहरी-ताप'],
    isShort: true,
    views: 2010,
  },
  {
    title: 'नर्मदा बेसिन में मिट्टी की नमी मापने वाले सेंसर से किसानों को मिली सटीक सिंचाई की सुविधा',
    subtitle: 'डेमोंस्ट्रेशन ग्राउंड रिपोर्ट: होशंगाबाद और सीहोर की सहकारी समितियों ने अपनाई ओपन-सोर्स तकनीक।',
    summary: 'नर्मदा घाटी के 14,000 से अधिक छोटे किसान कम लागत वाले सेंसर और स्थानीय मौसम अलर्ट की मदद से भूजल बचाते हुए रबी फसलों की सिंचाई कर रहे हैं।',
    category: 'madhya-pradesh',
    language: 'hi',
    location: LOCATIONS.bhopal,
    tags: ['नर्मदा', 'सिंचाई', 'मध्य-प्रदेश'],
    views: 1590,
  },
  {
    title: 'जिलों में पोर्टेबल जांच किट से एनीमिया और मधुमेह की त्वरित स्क्रीनिंग शुरू',
    subtitle: 'डेमोंस्ट्रेशन जनस्वास्थ्य रिपोर्ट: ग्रामीण प्राथमिक स्वास्थ्य केंद्रों में जांच समय में बड़ी कमी।',
    summary: 'मध्य प्रदेश और ओडिशा के जिला अस्पतालों में हाथ में पकड़े जाने वाले गैर-आक्रामक उपकरणों को डिजिटल हेल्थ आईडी से जोड़ा गया है ताकि उसी दिन उपचार शुरू हो सके।',
    category: 'health',
    language: 'hi',
    location: LOCATIONS.bhopal,
    tags: ['स्वास्थ्य', 'ग्रामीण-चिकित्सा', 'स्क्रीनिंग'],
    views: 1430,
  },
  {
    title: 'विचार: शहरी नियोजन में छायादार फुटपाथ और सार्वजनिक बेंच भी बुनियादी ढांचे का हिस्सा हों',
    subtitle: 'डेमोंस्ट्रेशन संपादकीय: बढ़ती गर्मी के बीच पैदल यात्रियों के अनुकूल शहर समय की मांग हैं।',
    summary: 'जैसे-जैसे ग्रीष्मकालीन तापमान बढ़ रहा है, नगर निकायों के बजट में फ्लाईओवर के साथ-साथ छायादार गलियारों, पेयजल केंद्रों और हरित पट्टियों को प्राथमिकता मिलनी चाहिए।',
    category: 'opinion',
    language: 'hi',
    location: LOCATIONS.delhi,
    tags: ['विचार', 'शहरी-नियोजन', 'जलवायु'],
    views: 1380,
  },
];

function buildRichBody(item) {
  const isHi = item.language === 'hi';
  if (isHi) {
    return `
      <p><strong>डेमोंस्ट्रेशन आर्काइव नोट:</strong> यह लेख RASHTRAREPORT प्लेटफ़ॉर्म के प्रदर्शन और परीक्षण के लिए तैयार एक मूल काल्पनिक रिपोर्ट है।</p>
      <p>${item.summary}</p>
      <h2>मुख्य पृष्ठभूमि और क्षेत्रीय प्रभाव</h2>
      <p>स्थानीय प्रशासन, शोध संस्थानों और क्षेत्रीय विशेषज्ञों के प्रारंभिक आंकड़ों से संकेत मिलता है कि दीर्घकालिक योजना और पारदर्शी निगरानी के बिना ऐसी पहलें पूर्ण क्षमता तक नहीं पहुंच पातीं। ${item.location?.city || 'भारत'} में काम कर रहे नीति विश्लेषकों ने इस मॉडल के क्रियान्वयन और बजट उपयोग पर विशेष ध्यान दिया है।</p>
      <blockquote>"सटीक डेटा और जमीनी जवाबदेही ही किसी भी सार्वजनिक कार्यक्रम को टिकाऊ बनाती है।" — RASHTRAREPORT डेमोंस्ट्रेशन रिसर्च डेस्क</blockquote>
      <h3>आगे की राह</h3>
      <p>आगामी तिमाहियों में नियामक निकाय स्वतंत्र मूल्यांकन रिपोर्ट प्रकाशित करेंगे, जिससे अन्य राज्यों और जिलों को भी इस ढांचे को अपनाने में स्पष्ट मार्गदर्शन मिल सकेगा।</p>
    `.trim();
  }

  return `
    <p><em>Demonstration Archive Notice: This is an original fictional demonstration report created for the RASHTRAREPORT platform.</em></p>
    <p>${item.summary}</p>
    <h2>On the Ground in ${item.location?.city || 'India'}</h2>
    <p>Field interviews, municipal filings, and sector benchmarks reviewed for this demonstration dispatch indicate that coordinated execution between local agencies and technical institutions is proving decisive. Analysts tracking developments in ${item.location?.state || 'the region'} note that transparent milestones and predictable funding remain central to sustaining momentum.</p>
    <blockquote>"Measurable outcomes depend on pairing engineering capacity with plain-language public accountability." — RASHTRAREPORT Demonstration Research Desk</blockquote>
    <h3>Structural Context & Next Steps</h3>
    <p>Over the coming quarters, oversight bodies and participating operators are scheduled to publish independent performance audits. Those disclosures will clarify whether pilot gains can scale smoothly across secondary hubs without straining regional budgets or infrastructure.</p>
  `.trim();
}

function buildExplanation(item) {
  const isHi = item.language === 'hi';
  if (isHi) {
    return {
      whatHappened: item.summary,
      whyItHappened: 'बढ़ती क्षेत्रीय मांग, तकनीकी आधुनिकीकरण और नीतिगत सुधारों के समन्वय के कारण यह पहल आगे बढ़ी है।',
      whyItMatters: item.whyItMatters || 'यह बदलाव नागरिकों की रोजमर्रा की सेवाओं, लागत और क्षेत्रीय विकास को सीधे प्रभावित करता है।',
      whoIsAffected: `${item.location?.city || 'देश'} के नागरिक, स्थानीय उद्योग, शोधकर्ता और नीति-निर्माता।`,
      whatNext: 'अगले चरण में स्वतंत्र ऑडिट और अन्य जिलों में इसके विस्तार की समीक्षा की जाएगी।',
    };
  }

  return {
    whatHappened: item.summary,
    whyItHappened: `Shifts in infrastructure capacity, regulatory modernization, and regional demand across ${item.location?.city || 'India'} accelerated this milestone.`,
    whyItMatters:
      item.whyItMatters ||
      `It directly shapes service reliability, operating economics, and long-term resilience for communities in ${item.location?.state || 'India'}.`,
    whoIsAffected: `Residents, local enterprises, sector planners, and public institutions connected to ${item.location?.city || 'national'} operations.`,
    whatNext: 'Independent oversight reviews and quarterly implementation benchmarks are scheduled for release over the next two quarters.',
  };
}

async function seed() {
  await connectDB();
  console.log('[Seed] Connected to MongoDB:', env.mongoUri);

  // Clear existing data cleanly for idempotent seeding
  await Promise.all([
    Article.deleteMany({}),
    Category.deleteMany({}),
    Bookmark.deleteMany({}),
    Like.deleteMany({}),
    ReadingHistory.deleteMany({}),
    SiteSettings.deleteMany({}),
  ]);

  // Ensure users exist without clobbering real accounts if already created
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@rashtrareport.local').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'RashtraAdmin!2026';
  const adminName = process.env.SEED_ADMIN_NAME || 'Rashtra Editor-in-Chief';

  const demoUsersSpec = [
    {
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      bio: 'Managing Editor overseeing editorial standards and newsroom operations at RASHTRAREPORT.',
      avatar: '',
    },
    {
      name: 'Nandini Kulkarni',
      email: 'editor@rashtrareport.local',
      password: 'RashtraEditor!2026',
      role: 'editor',
      bio: 'Senior Desk Editor curating national explainers, timelines, and bilingual verification.',
      avatar: '',
    },
    {
      name: 'Ananya Deshmukh',
      email: 'ananya@rashtrareport.local',
      password: 'RashtraAuthor!2026',
      role: 'author',
      bio: 'National Policy & Infrastructure Correspondent covering corridors, railways, and federal finance.',
      avatar: '',
    },
    {
      name: 'Vikramaditya Rao',
      email: 'vikram@rashtrareport.local',
      password: 'RashtraAuthor!2026',
      role: 'author',
      bio: 'Science, Space & Deep-Tech Reporter tracking semiconductors, ISRO payloads, and Indic AI.',
      avatar: '',
    },
    {
      name: 'Meera Nair',
      email: 'meera@rashtrareport.local',
      password: 'RashtraAuthor!2026',
      role: 'author',
      bio: 'Madhya Pradesh & Rural Systems Bureau Chief reporting from Bhopal and Indore.',
      avatar: '',
    },
    {
      name: 'Kabir Malhotra',
      email: 'kabir@rashtrareport.local',
      password: 'RashtraAuthor!2026',
      role: 'author',
      bio: 'Markets, Global Trade & Sports Analytics Journalist.',
      avatar: '',
    },
    {
      name: 'Aarav Sharma',
      email: 'reader@rashtrareport.local',
      password: 'RashtraReader!2026',
      role: 'reader',
      bio: 'Subscribed reader following India policy, Madhya Pradesh, and technology explainers.',
      avatar: '',
    },
  ];

  const usersByEmail = {};
  for (const spec of demoUsersSpec) {
    const passwordHash = await bcrypt.hash(spec.password, 10);
    const user = await User.findOneAndUpdate(
      { email: spec.email },
      {
        $set: {
          name: spec.name,
          role: spec.role,
          bio: spec.bio,
          passwordHash,
        },
      },
      { upsert: true, new: true }
    );
    usersByEmail[spec.email] = user;
  }

  const authors = [
    usersByEmail['ananya@rashtrareport.local'],
    usersByEmail['vikram@rashtrareport.local'],
    usersByEmail['meera@rashtrareport.local'],
    usersByEmail['kabir@rashtrareport.local'],
  ];

  // Create Categories
  const categoryDocs = await Category.insertMany(CATEGORIES);
  const categoryBySlug = Object.fromEntries(categoryDocs.map((c) => [c.slug, c]));

  // Build Articles
  const now = Date.now();
  const articleDocs = STORY_TEMPLATES.map((tpl, index) => {
    const categoryDoc = categoryBySlug[tpl.category];
    const authorDoc = authors[index % authors.length];
    const content = buildRichBody(tpl);
    const publishedAt = new Date(now - index * 3.5 * 60 * 60 * 1000);
    const slugBase = slugify(tpl.title) || `demo-story-${index + 1}`;
    const slug = tpl.language === 'hi' ? `${slugBase}-hi-${index + 1}` : `${slugBase}-${index + 1}`;
    const imgName = index === 0 ? 'lead-india' : tpl.category;

    return {
      title: tpl.title,
      slug,
      subtitle: tpl.subtitle,
      summary: tpl.summary,
      content,
      explanation: buildExplanation(tpl),
      whyItMatters:
        tpl.whyItMatters ||
        'Provides verified context on how regional decisions reshape national resilience and everyday life.',
      category: categoryDoc._id,
      author: authorDoc._id,
      tags: tpl.tags || [tpl.category],
      featuredImage: tpl.isShort ? `/editorial/short-${imgName}.svg` : `/editorial/${imgName}.svg`,
      imageCaption: `${tpl.subtitle} (Original Demonstration Illustration)`,
      imageCredit: 'RASHTRAREPORT Design Desk — Demonstration Archive',
      sources: [
        {
          title: 'RASHTRAREPORT Demonstration Research Dossier',
          url: '',
          publisher: 'RASHTRAREPORT Archive (Fictional Demo Data)',
        },
      ],
      timeline: tpl.timeline || [
        {
          date: '2026-08',
          title: 'Initial Framework Announced',
          description: 'Stakeholders publish preliminary benchmarks for public review.',
        },
        {
          date: '2026-12',
          title: 'Current Implementation Phase',
          description: 'Field rollout and verification metrics enter public reporting.',
        },
      ],
      location: tpl.location || LOCATIONS.delhi,
      language: tpl.language || 'en',
      translationGroup: tpl.translationGroup || '',
      seoTitle: tpl.title.slice(0, 150),
      metaDescription: tpl.summary.slice(0, 280),
      readingTime: estimateReadingTime(content),
      isCinematic: Boolean(tpl.isCinematic),
      isVisualStory: Boolean(tpl.isVisualStory),
      status: 'published',
      isFeatured: Boolean(tpl.isFeatured),
      isBreaking: Boolean(tpl.isBreaking),
      isShort: Boolean(tpl.isShort),
      views: tpl.views || Math.max(400, 1900 - index * 25),
      likesCount: Math.max(12, Math.floor((tpl.views || 900) / 45)),
      publishedAt,
    };
  });

  const insertedArticles = await Article.insertMany(articleDocs);

  await SiteSettings.create({
    siteName: 'RASHTRAREPORT',
    tagline: 'Beyond the Headlines.',
    socialLinks: {
      twitter: 'https://x.com/rashtrareport',
      youtube: 'https://youtube.com/@rashtrareport',
      instagram: 'https://instagram.com/rashtrareport',
      linkedin: 'https://linkedin.com/company/rashtrareport',
    },
    homepageConfiguration: {
      showDailyBrief: true,
      showAskAi: true,
      showVisualStories: true,
      leadArticleSlug: insertedArticles[0].slug,
    },
    breakingNewsConfiguration: {
      enabled: true,
      customAlertText: '',
    },
  });

  // Add sample bookmark & history for demo reader
  const demoReader = usersByEmail['reader@rashtrareport.local'];
  await Bookmark.create({ user: demoReader._id, article: insertedArticles[0]._id });
  await Bookmark.create({ user: demoReader._id, article: insertedArticles[1]._id });
  await Like.create({ user: demoReader._id, article: insertedArticles[0]._id });
  await ReadingHistory.create({
    user: demoReader._id,
    article: insertedArticles[0]._id,
    readingProgress: 75,
  });

  const shortsTotal = insertedArticles.filter((a) => a.isShort).length;
  const hiTotal = insertedArticles.filter((a) => a.language === 'hi').length;

  console.log(`[Seed] Seeded ${categoryDocs.length} categories, ${insertedArticles.length} articles (${shortsTotal} Rashtra Shorts, ${hiTotal} Hindi articles).`);
  console.log(`[Seed] Dev Admin: ${adminEmail} | Dev Reader: reader@rashtrareport.local`);
  await disconnectDB();
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
