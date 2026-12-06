/** What a screen reader hears about the photo at `index` in the viewer: where it is in the gallery, and what it shows. */
export function describePhoto(images: ReadonlyArray<{ alt: string }>, index: number): string {
  return `Bilde ${index + 1} av ${images.length}: ${images[index].alt}`;
}
