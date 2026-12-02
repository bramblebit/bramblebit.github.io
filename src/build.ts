import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface Operator {
  name: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
  email: string;
}

export interface Project {
  name: string;
  description: string;
  pageUrl: string;
  codeUrl: string;
}

export interface BuildOptions {
  outDir: string;
  operator: Operator;
  projects: Project[];
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const templateDir = path.join(root, "src", "templates");
const staticDir = path.join(root, "src", "static");

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Ersetzt {{name}}-Platzhalter. Werte in `raw` bleiben unverändert, alle anderen werden HTML-escaped. */
export function fill(
  template: string,
  values: Record<string, string>,
  raw: readonly string[] = [],
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_m, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`Platzhalter {{${key}}} ohne Wert`);
    return raw.includes(key) ? value : escapeHtml(value);
  });
}

function readTemplate(name: string): string {
  return readFileSync(path.join(templateDir, name), "utf8");
}

function requireStrings(obj: object, keys: string[], what: string): void {
  const record = obj as Record<string, unknown>;
  for (const key of keys) {
    const v = record[key];
    if (typeof v !== "string" || v.trim() === "") {
      throw new Error(`${what}: Feld "${key}" fehlt oder ist leer`);
    }
  }
}

export function validate(operator: Operator, projects: Project[]): void {
  requireStrings(operator, ["name", "street", "postalCode", "city", "country", "email"], "operator.json");
  projects.forEach((p, i) =>
    requireStrings(p, ["name", "description", "pageUrl", "codeUrl"], `projects.json[${i}]`),
  );
  projects.forEach((p, i) => {
    for (const key of ["pageUrl", "codeUrl"] as const) {
      if (!/^https:\/\//.test(p[key])) {
        throw new Error(`projects.json[${i}]: "${key}" muss mit https:// beginnen`);
      }
    }
  });
}

export function build({ outDir, operator, projects }: BuildOptions): void {
  validate(operator, projects);
  const layout = readTemplate("layout.html");
  const page = (
    file: string,
    lang: string,
    title: string,
    description: string,
    labels: [string, string, string],
    body: string,
  ): void => {
    const html = fill(
      layout,
      {
        lang,
        title,
        description,
        body,
        footerLabel: labels[0],
        footerImpressum: labels[1],
        footerDatenschutz: labels[2],
      },
      ["body"],
    );
    writeFileSync(path.join(outDir, file), html);
  };

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  cpSync(staticDir, outDir, { recursive: true });

  const card = readTemplate("card.html");
  const cards = projects.map((p) => fill(card, { ...p })).join("");
  const en: [string, string, string] = ["Legal", "Legal notice (Impressum)", "Privacy (Datenschutz)"];
  const de: [string, string, string] = ["Rechtliches", "Impressum", "Datenschutz"];
  const op = { ...operator };

  page(
    "index.html",
    "en",
    "bramblebit",
    "Small, local-first open-source tools. No tracking, no accounts.",
    en,
    fill(readTemplate("index.html"), { cards }, ["cards"]),
  );
  page(
    "impressum.html",
    "de",
    "Impressum – bramblebit",
    "Impressum von bramblebit",
    de,
    fill(readTemplate("impressum.html"), op),
  );
  page(
    "datenschutz.html",
    "de",
    "Datenschutz – bramblebit",
    "Datenschutzhinweis von bramblebit",
    de,
    fill(readTemplate("datenschutz.html"), op),
  );
}

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(path.join(root, "src", "data", file), "utf8")) as T;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build({
    outDir: path.join(root, "dist"),
    operator: readJson<Operator>("operator.json"),
    projects: readJson<Project[]>("projects.json"),
  });
  console.log("dist/ erzeugt");
}
