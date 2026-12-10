#!/usr/bin/env node
/**
 * date-maj.mjs — écrit src/data/date-maj.json : la date du dernier vrai changement de chaque page (MASTERFACTORY IV.8.2).
 *
 * Pourquoi (2026-12-10) : les 46 outils affichaient « mis à jour le 27 octobre 2026 », constante posée à la main,
 * alors que des pages avaient changé depuis ; le sitemap portait la même date sur ses 99 adresses. Les dates
 * viennent désormais de git, page par page :
 *   - outil : dernier commit qui touche son fichier src/pages/outils/<Outil>.tsx ou sa fiche du registre
 *     src/lib/outils.ts (titre, H1, chapeau), la plus récente des deux ;
 *   - accueils /fr/ et /en/ : src/pages/Hub.tsx ; /mycard/ : src/pages/MyCardLanding.tsx.
 * Lancé avant chaque build (« prebuild »). Clone superficiel (CI, fetch-depth 1) ou pas de git : on garde le fichier
 * déjà enregistré (commité après le build local).
 * Usage : node scripts/date-maj.mjs [--test]
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';

const FICHIER = 'src/data/date-maj.json';
const REGISTRE = 'src/lib/outils.ts';
const sh = (c) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };
const dateFichier = (f) => sh(`git log -1 --format=%cs -- ${f}`);
const max = (...d) => d.filter(Boolean).sort().at(-1) || '';

/** Fiches du registre : { id: texte de la fiche }. */
const fiches = (src) => Object.fromEntries(
  src.split(/\n  \{\n/).slice(1).map((b) => [b.match(/id: "([^"]+)"/)?.[1], b]).filter(([id]) => id),
);

/** Date du dernier commit qui a changé la fiche de chaque outil dans le registre. */
function datesRegistre() {
  const r = {};
  for (const ligne of sh(`git log --format="%H %cs" -- ${REGISTRE}`).split('\n').filter(Boolean)) {
    const [sha, d] = ligne.split(' ');
    const apres = fiches(sh(`git show ${sha}:${REGISTRE}`));
    const avant = fiches(sh(`git show ${sha}^:${REGISTRE}`));
    for (const id of Object.keys(apres)) if (!r[id] && apres[id] !== avant[id]) r[id] = d;
  }
  return r;
}

export function datesGit() {
  if (sh('git rev-parse --is-shallow-repository') !== 'false') return null;
  const registre = datesRegistre();
  const outils = {};
  for (const f of readdirSync('src/pages/outils').filter((n) => n.endsWith('.tsx'))) {
    const chemin = `src/pages/outils/${f}`;
    const id = readFileSync(chemin, 'utf8').match(/<PageOutil\s+id="([^"]+)"/)?.[1];
    if (id) outils[id] = max(dateFichier(chemin), registre[id]);
  }
  return { accueil: dateFichier('src/pages/Hub.tsx'), mycard: dateFichier('src/pages/MyCardLanding.tsx'), outils };
}

const ok = (d) => /^\d{4}-\d\d-\d\d$/.test(d);
if (process.argv.includes('--test')) {
  const d = datesGit();
  if (d) {
    console.assert(ok(d.accueil) && ok(d.mycard), 'date d\'accueil mal formée');
    console.assert(Object.keys(d.outils).length === 46, `46 outils attendus, ${Object.keys(d.outils).length} trouvés`);
    console.assert(Object.values(d.outils).every(ok), 'date d\'outil mal formée');
  }
  console.log('date-maj :', d ? JSON.stringify(d.outils).slice(0, 200) : '(pas de git complet ici)');
} else {
  const ancien = existsSync(FICHIER) ? readFileSync(FICHIER, 'utf8') : '';
  const d = datesGit();
  if (!d) {
    if (!ancien) { console.error('date-maj : ni historique git ni dates enregistrées'); process.exit(1); }
    console.log('date-maj : clone sans historique, dates enregistrées gardées');
  } else {
    const json = JSON.stringify(d, null, 1) + '\n';
    mkdirSync('src/data', { recursive: true });
    if (json !== ancien) writeFileSync(FICHIER, json);
    const v = Object.values(d.outils).sort();
    console.log(`date-maj : accueil ${d.accueil}, outils du ${v[0]} au ${v.at(-1)}`);
  }
}
