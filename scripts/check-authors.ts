import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const EXPECTED = "Factory <factory@localhost>";

/** Liefert Commits, deren Autor oder Committer nicht EXPECTED ist. */
export function findForeignCommits(repoDir: string): string[] {
  let out: string;
  try {
    out = execFileSync("git", ["log", "--all", "--format=%H%x09%an <%ae>%x09%cn <%ce>%x09%s"], {
      cwd: repoDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error("git log fehlgeschlagen (kein Git-Repository oder noch keine Commits)");
  }
  return out
    .split("\n")
    .filter((l) => l.trim() !== "")
    .filter((l) => {
      const [, author, committer] = l.split("\t");
      return author !== EXPECTED || committer !== EXPECTED;
    })
    .map((l) => {
      const [hash, author, committer, subject] = l.split("\t");
      return `${hash?.slice(0, 10)}  Autor: ${author}  Committer: ${committer}  ${subject}`;
    });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const bad = findForeignCommits(process.cwd());
  if (bad.length > 0) {
    console.error(`Commits mit anderem Autor/Committer als ${EXPECTED}:`);
    bad.forEach((b) => console.error(`  ${b}`));
    process.exit(1);
  }
  console.log(`Alle Commits stammen von ${EXPECTED}.`);
}
