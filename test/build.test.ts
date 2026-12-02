import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { HtmlValidate } from "html-validate";
import { beforeAll, describe, expect, it } from "vitest";
import { build, escapeHtml, type Operator, type Project } from "../src/build";
import { findForeignCommits } from "../scripts/check-authors";
import operatorJson from "../src/data/operator.json";
import projectsJson from "../src/data/projects.json";

const operator: Operator = operatorJson;
const projects: Project[] = projectsJson;
const extra: Project = {
  name: "test-tool",
  description: "Ein <Testeintrag> & mehr",
  pageUrl: "https://bramblebit.github.io/test-tool/",
  codeUrl: "https://github.com/bramblebit/test-tool",
};

let out: string;
const read = (f: string) => readFileSync(path.join(out, f), "utf8");
const pages = ["index.html", "impressum.html", "datenschutz.html"];

beforeAll(() => {
  out = path.join(mkdtempSync(path.join(tmpdir(), "site-")), "dist");
  build({ outDir: out, operator, projects: [...projects, extra] });
});

describe("Build", () => {
  it("erzeugt alle Dateien", () => {
    expect(readdirSync(out).sort()).toEqual(
      ["datenschutz.html", "favicon.svg", "impressum.html", "index.html", "style.css"],
    );
  });
  it("bricht bei fehlendem Betreiberfeld ab", () => {
    expect(() => build({ outDir: path.join(tmpdir(), "x"), operator: { ...operator, city: "" }, projects })).toThrow(/city/);
  });
  it("lehnt Projekt-URLs ohne https:// ab", () => {
    const dir = path.join(mkdtempSync(path.join(tmpdir(), "site-")), "d");
    expect(() => build({ outDir: dir, operator, projects: [{ ...extra, codeUrl: "javascript:alert(1)" }] })).toThrow(/https/);
    expect(() => build({ outDir: dir, operator, projects: [extra] })).not.toThrow();
  });
  it("escaped HTML in Daten", () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
    expect(read("index.html")).toContain("Ein &lt;Testeintrag&gt; &amp; mehr");
  });
});

describe("Impressum", () => {
  it("enthält die Betreiberdaten exakt", () => {
    const h = read("impressum.html");
    for (const s of ["Michael Zydek", "Johannesstr. 9", "52525 Waldfeucht", "Deutschland",
      "Angaben gemäß § 18 Abs. 1 Medienstaatsvertrag (MStV)", "Kontakt",
      "This legal notice is required under German law and is therefore in German."]) {
      expect(h).toContain(s);
    }
    expect(h).toContain('<a href="mailto:info@ecom-house.com">info@ecom-house.com</a>');
    expect(h).toContain('href="index.html"');
    expect(h).toContain('href="datenschutz.html"');
  });
  it("übernimmt geänderte Betreiberdaten (negativ: alte Daten verschwinden)", () => {
    const dir = path.join(mkdtempSync(path.join(tmpdir(), "site-")), "d");
    build({ outDir: dir, operator: { ...operator, name: "Erika Muster", email: "a@b.de" }, projects });
    const h = readFileSync(path.join(dir, "impressum.html"), "utf8");
    const d = readFileSync(path.join(dir, "datenschutz.html"), "utf8");
    for (const t of [h, d]) {
      expect(t).toContain("Erika Muster");
      expect(t).toContain("mailto:a@b.de");
      expect(t).not.toContain("Zydek");
    }
  });
});

describe("Datenschutz", () => {
  it("enthält Betreiberdaten, GitHub-Link und alle Abschnitte", () => {
    const h = read("datenschutz.html");
    for (const s of ["Michael Zydek", "Johannesstr. 9", "52525 Waldfeucht", "Deutschland", "mailto:info@ecom-house.com",
      'href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"',
      "Verantwortlicher", "Hosting", "Keine Cookies, kein Tracking", "Lokale Verarbeitung in den Werkzeugen",
      "Ihre Rechte", "Stand", "Dezember 2026", "Art. 6 Abs. 1 lit. f DSGVO", "Art. 15–21 DSGVO", "Art. 77 DSGVO",
      "GitHub, Inc.", "USA"]) {
      expect(h).toContain(s);
    }
    expect(h).toContain('href="index.html"');
    expect(h).toContain('href="impressum.html"');
  });
});

describe("Startseite", () => {
  it("zeigt für jedes Projekt eine Karte mit beiden Links", () => {
    const h = read("index.html");
    for (const p of [...projects, extra]) {
      expect(h).toContain(`href="${p.pageUrl}"`);
      expect(h).toContain(`href="${p.codeUrl}"`);
    }
    expect((h.match(/class="card"/g) ?? []).length).toBe(projects.length + 1);
    expect(h).toContain("Small, local-first open-source tools. No tracking, no accounts.");
    expect(h).toContain("<h1>bramblebit</h1>");
  });
  it("zeigt ohne Zusatzprojekt nur die echten Einträge (negativ)", () => {
    const dir = path.join(mkdtempSync(path.join(tmpdir(), "site-")), "d");
    build({ outDir: dir, operator, projects });
    expect(readFileSync(path.join(dir, "index.html"), "utf8")).not.toContain("test-tool");
  });
});

describe("Alle Seiten", () => {
  it.each(pages)("%s: lang, Footer, kein Script, CSP", (f) => {
    const h = read(f);
    expect(h).toContain(f === "index.html" ? '<html lang="en">' : '<html lang="de">');
    const footer = h.slice(h.indexOf("<footer>"));
    expect(footer).toContain('href="impressum.html"');
    expect(footer).toContain('href="datenschutz.html"');
    expect(h).not.toMatch(/<script/i);
    expect(h).toContain(
      `content="default-src 'self'; script-src 'none'; connect-src 'none'; img-src 'self'; style-src 'self'; base-uri 'none'; form-action 'none'"`,
    );
  });
  it("Footer der Startseite nennt die geforderten Linktexte", () => {
    const h = read("index.html");
    expect(h).toContain("Legal notice (Impressum)");
    expect(h).toContain("Privacy (Datenschutz)");
  });
  it("enthält keine externen Ressourcen", () => {
    for (const f of [...pages, "style.css", "favicon.svg"]) {
      const t = read(f);
      expect(t).not.toMatch(/<(script|iframe|object|embed)\b/i);
      expect(t).not.toMatch(/@import|url\(\s*["']?(https?:)?\/\//i);
      if (f.endsWith(".html")) {
        for (const m of t.matchAll(/<(link|img|source|video|audio)\b[^>]*>/gi)) {
          expect(m[0]).not.toMatch(/(?:src|href)="(?:https?:)?\/\//i);
        }
        for (const m of t.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/gi)) {
          expect(new URL(m[1] as string).hostname).toMatch(/^(github\.com|bramblebit\.github\.io|docs\.github\.com)$/);
        }
      } else {
        expect(t).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
      }
    }
  });
  it("Erkennung externer Ressourcen schlägt bei Fremdlink an (negativ)", () => {
    const dir = path.join(mkdtempSync(path.join(tmpdir(), "site-")), "d");
    build({ outDir: dir, operator, projects: [{ ...extra, pageUrl: "https://evil.example/x" }] });
    const t = readFileSync(path.join(dir, "index.html"), "utf8");
    const hosts = [...t.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/gi)].map((m) => new URL(m[1] as string).hostname);
    expect(hosts).toContain("evil.example");
  });
  it.each(pages)("%s ist valides HTML", async (f) => {
    const report = await new HtmlValidate().validateString(read(f));
    const msgs = report.results.flatMap((r) => r.messages.map((m) => `${m.line}:${m.column} ${m.ruleId} ${m.message}`));
    expect(msgs).toEqual([]);
  });
});

describe("check-authors", () => {
  const git = (dir: string, env: Record<string, string>, ...args: string[]) =>
    execFileSync("git", args, { cwd: dir, env: { ...process.env, ...env }, stdio: "pipe" });
  const mk = (name: string, email: string) => {
    const dir = mkdtempSync(path.join(tmpdir(), "repo-"));
    mkdirSync(dir, { recursive: true });
    git(dir, {}, "init", "-q");
    writeFileSync(path.join(dir, "a"), "x");
    git(dir, {}, "add", "a");
    git(dir, { GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email },
      "commit", "-q", "-m", "test");
    return dir;
  };
  it("besteht bei nur Factory", () => {
    expect(findForeignCommits(mk("Factory", "factory@localhost"))).toEqual([]);
  });
  it("meldet fremden Autor", () => {
    const bad = findForeignCommits(mk("Jemand", "j@example.com"));
    expect(bad).toHaveLength(1);
    expect(bad[0]).toContain("j@example.com");
  });
  it("Skript endet mit Exit-Code 1 bei fremdem Autor, 0 sonst", () => {
    const run = (dir: string) => {
      try {
        execFileSync(path.resolve("node_modules/.bin/tsx"), [path.resolve("scripts/check-authors.ts")], { cwd: dir, stdio: "pipe" });
        return 0;
      } catch (e) {
        return (e as { status: number }).status;
      }
    };
    expect(run(mk("Jemand", "j@example.com"))).toBe(1);
    expect(run(mk("Factory", "factory@localhost"))).toBe(0);
  });
});
