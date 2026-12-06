/**
 * The `sizes` attribute for an image shown with `object-fit: cover` in a box at most `boxRem` wide and tall.
 *
 * A wide image fills the box's height and is cropped at the sides, so the browser needs it wider than the box:
 * a 2:1 photo in a 16rem box is drawn 32rem wide. Without this, a wide photo would come out blurry.
 */
export function coverSizes({ width, height }: { width: number; height: number }, boxRem: number): string {
  const aspect = width / height;
  return `${Math.ceil(boxRem * Math.max(1, aspect))}rem`;
}

/** The row height of a gallery's thumbnails, on phones and on wider screens. Keep in step with Gallery.module.scss. */
export const GALLERY_ROW_REM = { narrow: 7, wide: 10 };
const GALLERY_BREAKPOINT_REM = 40;
const GALLERY_MAX_WIDTH_REM = 64;

/**
 * The `sizes` attribute for a gallery thumbnail.
 *
 * A thumbnail starts at the row height and grows with the others in its row until the row is full, usually by
 * less than half. Ask for one half again as large, so photos stay sharp when they grow, but never wider than
 * the screen or the page.
 */
export function gallerySizes({ width, height }: { width: number; height: number }): string {
  const aspect = width / height;
  const narrow = Math.ceil(aspect * GALLERY_ROW_REM.narrow * 1.5);
  const wide = Math.min(Math.ceil(aspect * GALLERY_ROW_REM.wide * 1.5), GALLERY_MAX_WIDTH_REM);
  return `(max-width: ${GALLERY_BREAKPOINT_REM}rem) min(${narrow}rem, 100vw), ${wide}rem`;
}
