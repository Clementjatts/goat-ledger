import type { PhotoCredit as Credit } from "@/lib/credits";

/** One credit sentence. Spaces live inside the text nodes so React does not
 * emit a whitespace-only child (the "via <!-- --> <a" hydration mismatch). */
export function PhotoCredit({ credit, prefix = "" }: { credit: Credit; prefix?: string }) {
  return (
    <>
      {`${prefix}“${credit.title}” by ${credit.author}, `}
      <a href={credit.licenceHref}>{credit.licence}</a>
      {` (`}
      <a href={credit.licenceHref}>{credit.licenceHref}</a>
      {`), via `}
      <a href={credit.fileHref}>Wikimedia Commons</a>
      {`, cropped and tinted.`}
    </>
  );
}
