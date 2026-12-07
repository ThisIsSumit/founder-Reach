import type { Line } from "./normalize";
import type { ParsedField, ParsedResume } from "./types";
import { EMAIL_RE, LOCATION_RE, PHONE_RE, URL_RE } from "./patterns";

const field = (value: string, evidence: string): ParsedField => ({ value, evidence, method: "rules" });

function withScheme(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/**
 * Name, headline, location and profile links from the lines above the first
 * section heading. Email and phone are detected only to avoid mistaking them
 * for other fields — FoundrReach does not store them in the profile.
 */
export function parseContact(header: Line[], allText: string): ParsedResume["contact"] {
  const contact: ParsedResume["contact"] = {
    full_name: null,
    headline: null,
    location: null,
    linkedin_url: null,
    github_url: null,
    portfolio_url: null,
  };

  const isContactish = (t: string) => EMAIL_RE.test(t) || PHONE_RE.test(t) || /https?:|www\.|\.com|\.in\b|\.dev\b|linkedin|github/i.test(t);

  // Name: first short line of 2–4 alphabetic words.
  const nameLine = header.slice(0, 3).find((l) => /^[\p{L}][\p{L}.'’-]*(\s+[\p{L}][\p{L}.'’-]*){1,3}$/u.test(l.text) && !isContactish(l.text));
  if (nameLine) contact.full_name = field(nameLine.text, nameLine.text);

  // Headline: a short descriptive line right after the name that isn't contact info or a location.
  if (nameLine) {
    const next = header[header.indexOf(nameLine) + 1];
    if (next && !isContactish(next.text) && next.text.split(/\s+/).length <= 12 && !/[|·•]/.test(next.text) && !LOCATION_RE.test(next.text)) {
      contact.headline = field(next.text, next.text);
    }
  }

  // Search header lines first, then the whole text, for profile links.
  // Remove emails first so their domains aren't mistaken for links.
  const stripEmails = (t: string) => t.replace(new RegExp(EMAIL_RE.source, "gi"), " ");
  const headerText = stripEmails(header.map((l) => l.text).join("\n"));
  const links = [...headerText.matchAll(URL_RE)].map((m) => m[1]);
  const allLinks = [...stripEmails(allText).matchAll(URL_RE)].map((m) => m[1]);
  const linkedin = [...links, ...allLinks].find((u) => /linkedin\.com\/in\/[\w-]+/i.test(u));
  if (linkedin) contact.linkedin_url = field(withScheme(linkedin.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w-]+/i)![0]), linkedin);
  const github = [...links, ...allLinks].find((u) => /github\.com\/[\w-]+/i.test(u));
  if (github) contact.github_url = field(withScheme(github.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i)![0]), github);
  const portfolio = links.find(
    (u) => !/linkedin\.com|github\.com|@/i.test(u) && /^(https?:\/\/|www\.)|\.(dev|me|io|site|app|page|in|com)(\/|$)/i.test(u) && !EMAIL_RE.test(u),
  );
  if (portfolio) contact.portfolio_url = field(withScheme(portfolio), portfolio);

  // Location: a contact segment naming an Indian city/state (or Remote).
  for (const line of header) {
    if (contact.location) break;
    for (const seg of line.text.split(/\s*[|·•]\s*/)) {
      if (LOCATION_RE.test(seg) && !EMAIL_RE.test(seg) && !/\d/.test(seg) && seg.split(/\s+/).length <= 6) {
        contact.location = field(seg.trim(), line.text);
        break;
      }
    }
  }
  return contact;
}
