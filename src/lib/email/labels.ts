/** Human label for an email_drafts.generator value ("manual", "template:1", "gemini:<model>+edited"). */
export function generatorLabel(generator: string): string {
  const edited = generator.endsWith("+edited");
  const base = edited ? generator.slice(0, -"+edited".length) : generator;
  let label: string;
  if (base === "manual") return "written by you";
  if (base.startsWith("template:")) label = "no-AI template";
  else if (base.startsWith("gemini:")) label = `AI (${base.slice("gemini:".length)})`;
  else if (base.startsWith("ollama:")) label = `AI (Ollama ${base.slice("ollama:".length)})`;
  else label = base;
  return edited ? `${label}, edited by you` : label;
}
