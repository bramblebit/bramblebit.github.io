# bramblebit-site

Statische Organisations-Seite für `https://bramblebit.github.io/`: Projektübersicht, Impressum und Datenschutzhinweis. Kein JavaScript, kein Tracking, keine externen Ressourcen.

## Pflege

- Betreiberdaten (Impressum und Datenschutz): `src/data/operator.json`
- Projekte: `src/data/projects.json` – ein neues Projekt ist ein neuer Eintrag (`name`, `description`, `pageUrl`, `codeUrl`).
- Vorlagen: `src/templates/`, Stile und Favicon: `src/static/`

## Befehle

```sh
npm install
npm test            # Tests inkl. HTML-Validierung
npm run lint
npm run build       # erzeugt dist/
npm run check-authors
```

## Veröffentlichen (macht der Betreiber selbst)

1. **Pflichtschritt vor dem ersten Push:** `npm run check-authors` ausführen. Es bricht ab und listet Commits, deren Autor oder Committer nicht `Factory <factory@localhost>` ist.
2. In der GitHub-Organisation `bramblebit` das Repository `bramblebit.github.io` anlegen (öffentlich, **ohne** README).
3. Remote setzen und pushen:
   ```sh
   git remote add origin git@github.com:bramblebit/bramblebit.github.io.git
   git push -u origin main
   ```
4. Unter *Settings → Pages* als Quelle **GitHub Actions** wählen. Der Workflow `.github/workflows/pages.yml` installiert, testet, baut und veröffentlicht `dist/` bei jedem Push auf `main`.

## Lizenz

Der Code steht unter der MIT-Lizenz (siehe `LICENSE`). Die Inhalte (Impressum, Datenschutztext, Betreiberdaten) sind davon nicht umfasst. Die Texte sind keine Rechtsberatung; der Betreiber prüft sie vor der Veröffentlichung.
