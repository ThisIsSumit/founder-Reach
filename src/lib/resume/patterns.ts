const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const POINT = `(?:${MONTH}\\.?,?\\s*'?\\d{2,4}|\\d{1,2}\\s*/\\s*(?:19|20)\\d{2}|(?:19|20)\\d{2})`;
const OPEN_END = "present|current|now|ongoing|till date|to date";

/** "May 2025 – Jul 2025", "2022 - 2026", "Aug 2024 – Present", "06/2023 to 08/2023" */
export const DATE_RANGE_RE = new RegExp(`(${POINT})\\s*(?:–|—|-|to|until)\\s*(${POINT}|${OPEN_END})`, "i");
/** A single date such as "2024" or "Expected May 2026". */
export const SINGLE_DATE_RE = new RegExp(`(?:expected\\s+|graduating\\s+)?(${POINT})`, "i");

export const GRADE_RE = /((?:c?gpa|cpi|sgpa|percentage|score)\s*[:\-]?\s*\d{1,2}(?:\.\d{1,2})?\s*(?:\/\s*\d{1,2}(?:\.\d+)?)?|\d{2}(?:\.\d{1,2})?\s*%)/i;

export const DEGREE_RE =
  /\b(B\.?\s?Tech|B\.?\s?E\.?|M\.?\s?Tech|M\.?\s?E\.?|B\.?\s?Sc\.?|M\.?\s?Sc\.?|BCA|MCA|MBA|PGDM|B\.?\s?Com\.?|M\.?\s?Com\.?|B\.?\s?A\.?|M\.?\s?A\.?|B\.?\s?Des|M\.?\s?Des|B\.?\s?Arch|Ph\.?\s?D\.?|Bachelor(?:'s)?(?: of [A-Z][a-z]+)?|Master(?:'s)?(?: of [A-Z][a-z]+)?|Diploma|Class\s+(?:XII|X|12(?:th)?|10(?:th)?)|HSC|SSC|Higher Secondary|Senior Secondary|Secondary)(?=[\s,()|·:;–—-]|$)/i;

export const INSTITUTION_RE =
  /\b(University|Universit[ée]|College|Institute|Institution|School|Vidyalaya|Vidyapeeth|Academy|Polytechnic|IIT|IIIT|NIT|BITS|IIM|IISc|Mahavidyalaya)\b/i;

export const ROLE_RE =
  /\b(intern(?:ship)?|engineer|developer|analyst|manager|lead|founder|co-founder|associate|consultant|designer|scientist|researcher|assistant|trainee|contributor|architect|specialist|executive|officer|head|director|fellow|volunteer|member|coordinator|administrator|programmer|sde|swe|tutor|teaching assistant)\b/i;

/** Lines that start with an action verb are descriptions, not entry headers. */
export const ACTION_VERB_RE =
  /^(built|led|designed|developed|created|implemented|wrote|written|managed|worked|own(?:ed)?|improved|reduced|increased|migrated|fixed|added|launched|shipped|automated|optimi[sz]ed|collaborated|conducted|analy[sz]ed|researched|deployed|maintained|integrated|mentored|organi[sz]ed|served|achieved|won|delivered|contributed|engineered|architected|refactored|tested|trained|used|helped|handled|supported|coordinated|prepared|presented|wrote|set up|spearheaded|streamlined)\b/i;

export const URL_RE = /\b((?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s|,·•)]*)?)/gi;
export const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
export const PHONE_RE = /(?:\+?91[\s-]?)?\d(?:[\s-]?\d){9}/;

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal", "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry", "Chandigarh", "India",
];
export const INDIAN_CITIES = [
  "Bengaluru", "Bangalore", "Mumbai", "Delhi", "New Delhi", "Delhi NCR", "Gurugram", "Gurgaon", "Noida", "Hyderabad", "Pune",
  "Chennai", "Kolkata", "Ahmedabad", "Jaipur", "Kochi", "Cochin", "Thiruvananthapuram", "Trivandrum", "Coimbatore", "Indore",
  "Bhopal", "Lucknow", "Chandigarh", "Nagpur", "Surat", "Vadodara", "Visakhapatnam", "Mysuru", "Mysore", "Mangaluru",
  "Bhubaneswar", "Patna", "Guwahati", "Dehradun", "Kanpur", "Nashik", "Madurai", "Vijayawada", "Ranchi", "Remote",
];
export const LOCATION_RE = new RegExp(`\\b(${[...INDIAN_CITIES, ...INDIAN_STATES].map((s) => s.replace(/ /g, "\\s+")).join("|")})\\b`, "i");

export function splitDateRange(text: string): { start: string; end: string; rest: string } | null {
  const m = text.match(DATE_RANGE_RE);
  if (!m) return null;
  const end = m[2].replace(/^(\w)/, (c) => c.toUpperCase());
  return { start: m[1].trim(), end: end.trim(), rest: text.replace(m[0], " ").replace(/\s{2,}/g, " ").trim() };
}

/** Remove separators left dangling after cutting a date or grade out of a line. */
export function tidy(s: string): string {
  return s
    .replace(/\(\s*\)/g, "")
    .replace(/\s*[|·•,;:–—-]+\s*$/g, "")
    .replace(/^\s*[|·•,;:–—-]+\s*/g, "")
    .replace(/\s*[|·•]\s*[|·•]\s*/g, " · ")
    .replace(/\s{2,}/g, " ")
    .trim();
}
