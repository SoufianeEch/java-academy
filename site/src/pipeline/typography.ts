/**
 * French typography, applied to every rendered text (Markdown text nodes and the frontmatter strings the pages show).
 * It prevents the line breaks that strand a lone punctuation mark or split a number from what it counts:
 *   - narrow no-break space (U+202F) before ? ! ; : » and after «   → "quel cas ?" never breaks before "?"
 *   - no-break space (U+00A0) between digit groups and after a number → "96 000 kg", "200 conteneurs", "3 h"
 */
const NNBSP = " ";
const NBSP = " ";

export function frenchTypography(text: string): string {
  return text
    .replace(/[  ]+([?!;:»])/g, `${NNBSP}$1`)
    .replace(/«[  ]+/g, `«${NNBSP}`)
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NBSP}`)
    .replace(/(\d) (?=[\p{L}%€$])/gu, `$1${NBSP}`);
}
