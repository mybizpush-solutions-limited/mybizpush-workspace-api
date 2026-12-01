import type { AccessLevel, ProductStage, WorkMode } from "../../models";

// The products MyBizPush runs. Owners and members are set in the app; the COO owns them until then.
export const PRODUCTS: ProductSpec[] = [
  { name: "Plemuz", slug: "plemuz", description: "", stage: "live", tint: "#D400D1", owner: "stephen", members: [] },
  { name: "Hyparrow", slug: "hyparrow", description: "", stage: "live", tint: "#0EA5E9", owner: "stephen", members: [] },
  { name: "Ceremotik", slug: "ceremotik", description: "", stage: "live", tint: "#F59E0B", owner: "stephen", members: [] },
  { name: "Womaney", slug: "womaney", description: "", stage: "live", tint: "#EC4899", owner: "stephen", members: [] },
  { name: "Hempay", slug: "hempay", description: "", stage: "live", tint: "#10B981", owner: "stephen", members: [] },
  { name: "Agrocom", slug: "agrocom", description: "", stage: "live", tint: "#65A30D", owner: "stephen", members: [] },
  { name: "Esthipay", slug: "esthipay", description: "", stage: "live", tint: "#14B8A6", owner: "stephen", members: [] },
  { name: "Conifer", slug: "conifer", description: "", stage: "live", tint: "#5B30FF", owner: "stephen", members: [] },
];

export interface ProductSpec {
  name: string;
  slug: string;
  description: string;
  stage: ProductStage;
  tint: string;
  owner: string;
  senderName?: string;
  senderEmail?: string;
  members: [person: string, title: string][];
}

export const EMAIL_DOMAIN = "mybizpush.com";
// Demo names from earlier seeds, mapped to whoever now does that kind of work, so seeded work still has owners.
export const LEGACY_ALIASES: Record<string, string> = {
  ada: "stephen", sam: "samson", chiamaka: "oluwaseun", tunde: "sandra", femi: "gift", ngozi: "ifeanyi", kola: "sunday", bisi: "vincent",
  seyi: "olivia", esther: "habib", ifeoma: "habib", emeka: "ifeanyi", halima: "samson", zainab: "gift", uche: "habib", amaka: "joseph",
  bolu: "etinyene", tobi: "onyekachi", funke: "thobechi", grace: "gift", yusuf: "teryila", kemi: "aliyu", musa: "joy", chidi: "destiny",
};
export const legacyDemoEmail = (key: string) => `${key}@${EMAIL_DOMAIN}`;

export const POSITIONS = [
  { title: "Chief Technical Officer", email: "cto@mybizpush.com", holder: "samson" },
  { title: "Chief Risk Officer", email: "cro@mybizpush.com", holder: "samson" },
  { title: "Chief Financial Officer", email: "cfo@mybizpush.com", holder: "gift" },
  { title: "Chief Operating Officer", email: "coo@mybizpush.com", holder: "stephen" },
  { title: "Chief Information Officer", email: "cio@mybizpush.com", holder: "ifeanyi" },
];

export interface PersonSpec {
  key: string;
  name: string;
  email: string;
  titles: string[];
  accessLevel: AccessLevel;
  workMode: WorkMode;
  color: string;
  joinedDaysAgo: number;
  reportsTo?: string;
}


// The real MyBizPush team. Everyone else the seed once created is suspended by seedPeople.
export const PEOPLE: PersonSpec[] = [
  { key: "andrew", name: "Andy Suek", email: "ceo@mybizpush.com", titles: ["Chief Executive Officer"], accessLevel: "chief", workMode: "remote", color: "#1E293B", joinedDaysAgo: 1500 },
  { key: "stephen", name: "Stephen Ekele", email: "stephen.ekele@mybizpush.com", titles: ["Backend Engineer", "Chief Operating Officer"], accessLevel: "executive_admin", workMode: "remote", color: "#960095", joinedDaysAgo: 900 },
  { key: "samson", name: "Samson Agbo", email: "samson.agbo@mybizpush.com", titles: ["Backend Engineer", "Chief Technical Officer", "Chief Risk Officer"], accessLevel: "chief", workMode: "remote", color: "#3906FE", joinedDaysAgo: 1400 },
  { key: "gift", name: "Gift Amadi", email: "gift.amadi@mybizpush.com", titles: ["Frontend/Mobile Engineer", "Chief Financial Officer"], accessLevel: "chief", workMode: "remote", color: "#0EA5E9", joinedDaysAgo: 1000 },
  { key: "ifeanyi", name: "Ifeanyi Nwogu", email: "ifeanyi.david@mybizpush.com", titles: ["Backend Engineer", "Chief Information Officer"], accessLevel: "chief", workMode: "remote", color: "#10B981", joinedDaysAgo: 700, reportsTo: "samson" },
  { key: "habib", name: "Habib Abdulwasiu", email: "habib.abdulwasiu@mybizpush.com", titles: ["Frontend/Mobile Engineer"], accessLevel: "member", workMode: "remote", color: "#14B8A6", joinedDaysAgo: 600, reportsTo: "samson" },
  { key: "sandra", name: "Sandra-Ann Ndukwe", email: "sandra.ndukwe@mybizpush.com", titles: ["Administrative Manager", "HR Manager"], accessLevel: "admin", workMode: "onsite", color: "#BE185D", joinedDaysAgo: 800, reportsTo: "stephen" },
  { key: "vincent", name: "Basse Vincent", email: "vincent.bassey@mybizpush.com", titles: ["Graphic Designer"], accessLevel: "member", workMode: "remote", color: "#EF4444", joinedDaysAgo: 500, reportsTo: "sandra" },
  { key: "sunday", name: "Sunday Richards", email: "sunday.richard@mybizpush.com", titles: ["Product Designer"], accessLevel: "member", workMode: "remote", color: "#F59E0B", joinedDaysAgo: 550, reportsTo: "sandra" },
  { key: "thobechi", name: "Thobechi Odeh Njoku", email: "thobechi.njoku@mybizpush.com", titles: ["HR Manager"], accessLevel: "member", workMode: "hybrid", color: "#7C2D12", joinedDaysAgo: 400, reportsTo: "stephen" },
  { key: "onyekachi", name: "Onyekachi Ude", email: "onyekachi.ude@mybizpush.com", titles: ["Video Editor"], accessLevel: "member", workMode: "onsite", color: "#7C3AED", joinedDaysAgo: 450, reportsTo: "sandra" },
  { key: "olivia", name: "Olivia Augustine", email: "olivia.augustine@mybizpush.com", titles: ["Social Media Manager"], accessLevel: "member", workMode: "hybrid", color: "#EC4899", joinedDaysAgo: 480, reportsTo: "sandra" },
  { key: "joseph", name: "Ezike Joseph", email: "joseph.ezike@mybizpush.com", titles: ["Marketer"], accessLevel: "member", workMode: "onsite", color: "#DB2777", joinedDaysAgo: 420, reportsTo: "sandra" },
  { key: "teryila", name: "Teryilla Ville", email: "teryila.ville@mybizpush.com", titles: ["Marketer"], accessLevel: "member", workMode: "onsite", color: "#2563EB", joinedDaysAgo: 380, reportsTo: "sandra" },
  { key: "oluwaseun", name: "Oluwaseun Bashorun", email: "bashorun.oluwaseun@mybizpush.com", titles: ["Media Strategist"], accessLevel: "member", workMode: "hybrid", color: "#790278", joinedDaysAgo: 650, reportsTo: "sandra" },
  { key: "joy", name: "Joy Ugwu Michael", email: "joy.ugwu@mybizpush.com", titles: ["Receptionist"], accessLevel: "member", workMode: "onsite", color: "#0F766E", joinedDaysAgo: 300, reportsTo: "sandra" },
  { key: "daniel", name: "Daniel Basil", email: "daniel.kelechi@mybizpush.com", titles: ["Graphic Designer"], accessLevel: "member", workMode: "hybrid", color: "#F97316", joinedDaysAgo: 350, reportsTo: "sandra" },
  { key: "aliyu", name: "Aliyu Adamu", email: "aliyu.adamu@mybizpush.com", titles: ["Digital Marketer"], accessLevel: "member", workMode: "onsite", color: "#84CC16", joinedDaysAgo: 330, reportsTo: "sandra" },
  { key: "etinyene", name: "Etinyene Umoh", email: "etinyene.david@mybizpush.com", titles: ["Social Media Manager"], accessLevel: "member", workMode: "onsite", color: "#A855F7", joinedDaysAgo: 320, reportsTo: "sandra" },
  { key: "destiny", name: "Ekuma Emeka Destiny", email: "emeka.destiny@mybizpush.com", titles: ["Social Media Manager"], accessLevel: "member", workMode: "hybrid", color: "#06B6D4", joinedDaysAgo: 250, reportsTo: "sandra" },
  { key: "jonathan", name: "Jonathan Abhulimen", email: "jonathan.abhulimen@mybizpush.com", titles: ["Media Broadcaster"], accessLevel: "member", workMode: "onsite", color: "#64748B", joinedDaysAgo: 200, reportsTo: "sandra" },
];

// Departments as the staff list describes them.
export const DEPARTMENTS = [
  { slug: "development", name: "Development", description: "Backend, frontend and mobile engineering.", head: "samson", members: ["samson", "stephen", "gift", "ifeanyi", "habib"] },
  { slug: "design", name: "Design and Media", description: "Graphic design, product design, video and broadcast.", head: "sunday", members: ["sunday", "vincent", "daniel", "onyekachi", "jonathan"] },
  { slug: "marketing", name: "Marketing", description: "Marketing, social media and media strategy.", head: "oluwaseun", members: ["oluwaseun", "olivia", "joseph", "teryila", "aliyu", "etinyene", "destiny"] },
  { slug: "hr", name: "Administration and HR", description: "Administration, people and front desk.", head: "sandra", members: ["sandra", "thobechi", "joy"] },
];

export const TEAMS: { slug: string; name: string; description: string; lead: string; members: string[]; projects: string[] }[] = [];

export const LABELS = [
  { name: "bug", color: "#EF4444" },
  { name: "frontend", color: "#0EA5E9" },
  { name: "backend", color: "#10B981" },
  { name: "design", color: "#F59E0B" },
  { name: "mobile", color: "#8B5CF6" },
  { name: "infra", color: "#64748B" },
  { name: "content", color: "#F97316" },
  { name: "payments", color: "#14B8A6" },
];

export interface ProjectSpec {
  name: string;
  product?: string;
  department: string;
  manager: string;
  description: string;
  techStack?: string;
  progress: number;
  members: string[];
  labels: string[];
  tasks: string[];
}

export const PROJECTS: ProjectSpec[] = [];

export const CUSTOM_TITLES = [
  "Backend Engineer", "Frontend/Mobile Engineer", "Chief Operating Officer", "Chief Technical Officer", "Chief Risk Officer", "Chief Financial Officer", "Chief Executive Officer", "Chief Information Officer",
  "Administrative Manager", "HR Manager", "Graphic Designer", "Product Designer", "Video Editor", "Social Media Manager", "Marketer",
  "Media Strategist", "Receptionist", "Digital Marketer", "Media Broadcaster","Product Manager", "QA Engineer", "Content Writer", "HR Officer", "Accountant", "Sales Lead", "Account Executive", "Customer Success", "Support Specialist"];

export const ROLE_ASSIGNMENTS: { role: string; person: string; scope: "organization" | "product"; product?: string }[] = [
  { role: "hr_officer", person: "sandra", scope: "organization" },
  { role: "hr_officer", person: "thobechi", scope: "organization" },
  ...["vincent", "daniel", "sunday", "onyekachi", "jonathan"].map((person) => ({ role: "creative", person, scope: "organization" as const })),
  ...["olivia", "etinyene", "destiny", "oluwaseun"].map((person) => ({ role: "social_media", person, scope: "organization" as const })),
  { role: "content_lead", person: "oluwaseun", scope: "organization" },
  ...["joseph", "teryila", "aliyu"].map((person) => ({ role: "marketer", person, scope: "organization" as const })),
  { role: "front_desk", person: "joy", scope: "organization" },
];
