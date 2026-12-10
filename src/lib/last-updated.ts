import maj from "@/data/date-maj.json";

/**
 * Dates de mise à jour, affichées en toutes lettres (RECETTE §8.4) et déclarées dans dateModified et le sitemap.
 * Elles viennent de git, page par page (scripts/date-maj.mjs, lancé avant chaque build ; MASTERFACTORY IV.8.2) :
 * plus aucune date saisie à la main.
 */
export const ACCUEIL_MAJ: string = maj.accueil;
/** Page /mycard/ (nom historique, importé par MyCardLanding.tsx). */
export const LAST_UPDATED: string = maj.mycard;
const OUTILS: Record<string, string> = maj.outils;

/** Date du dernier changement de la page-outil `id`. */
export const majOutil = (id: string): string => OUTILS[id];

export function displayDate(iso: string, lang: 'fr' | 'en'): string {
  const s = new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return lang === 'fr' ? s.replace(/^1 /, '1er ') : s;
}
