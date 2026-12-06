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
