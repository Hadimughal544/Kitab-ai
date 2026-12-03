const ARABIC_SCRIPT = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g;
const LATIN = /[A-Za-z]/g;

/** True when most letters are Arabic-script (Urdu). Used to switch to the Nastaliq font and taller line-height. */
export function isUrduText(text: string): boolean {
  const arabic = text.match(ARABIC_SCRIPT)?.length ?? 0;
  const latin = text.match(LATIN)?.length ?? 0;
  return arabic > 0 && arabic / (arabic + latin) > 0.4;
}

/** Spread onto any element showing student or answer text: direction follows the text, and Urdu gets lang="ur". */
export function textAttrs(text: string) {
  return { dir: "auto" as const, lang: isUrduText(text) ? "ur" : undefined };
}
