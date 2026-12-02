# bramblebit-site

Zentrale GitHub-Pages-Startseite der Organisation bramblebit (Projektübersicht, Impressum, Datenschutz). Rein statisch, kein JavaScript.

## Stack
Node 22, TypeScript (strict), `tsx`, Vitest, ESLint, html-validate. Keine Frameworks.

## Befehle
- `npm run build` – erzeugt `dist/` aus `src/templates`, `src/static` und `src/data/*.json`
- `npm test` – Tests inkl. HTML-Validierung, CSP- und Externe-Ressourcen-Prüfung
- `npm run lint` – ESLint + `tsc --noEmit`
- `npm run check-authors` – alle Commits müssen `Factory <factory@localhost>` sein

## Standards
- Betreiberdaten nur in `src/data/operator.json`, Projekte nur in `src/data/projects.json`.
- Kein `<script>`, keine externen Ressourcen; CSP-Meta steht in `layout.html`.
- Platzhalter-Werte werden HTML-escaped (`fill` in `src/build.ts`).
- Commits auf Deutsch, Autor/Committer `Factory <factory@localhost>`.
