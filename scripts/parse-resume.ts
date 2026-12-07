/** Debug helper: pnpm tsx scripts/parse-resume.ts <file.pdf> — prints the parsed JSON. */
import { readFileSync } from "node:fs";
import { extractPdfText } from "../src/lib/resume/extract";
import { parseResume } from "../src/lib/resume/parse";

const file = process.argv[2];
if (!file) {
  console.error("Usage: tsx scripts/parse-resume.ts <file.pdf>");
  process.exit(1);
}
async function main() {
const res = await extractPdfText(new Uint8Array(readFileSync(file)));
if (!res.ok) {
  console.error(res.error);
  process.exit(1);
}
const parsed = parseResume(res.text);
const brief = (o: unknown) => JSON.stringify(o, (k, v) => (k === "evidence" || k === "method" ? undefined : v), 1);
console.log(brief(parsed));
}
void main();
