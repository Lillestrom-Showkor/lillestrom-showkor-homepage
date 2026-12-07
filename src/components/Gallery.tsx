'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';

import CloseIcon from 'src/components/icons/CloseIcon';
import ChevronIcon from 'src/components/icons/ChevronIcon';
import { describePhoto } from 'src/lib/gallery';
import { gallerySizes } from 'src/lib/imageSizes';

import style from 'src/styles/components/Gallery.module.scss';

export type GalleryImage = {
  src: string;
  alt: string;
  title?: string;
  /** Missing for remote images, whose size isn't known when the site is built. */
  width?: number;
  height?: number;
};

type Props = {
  images: GalleryImage[];
};

// Used for the shape of remote images, whose size isn't known.
const FALLBACK_ASPECT = 3 / 2;
// How far a finger has to move sideways to go to the next or previous photo.
const SWIPE_PX = 50;

const aspect = (image: GalleryImage) => (image.width && image.height ? image.width / image.height : FALLBACK_ASPECT);

/**
 * A `:::galleri` block in a post (src/lib/directives/gallery.ts): rows of thumbnails that keep each photo's
 * shape, and a full-screen viewer to step through them.
 *
 * Each thumbnail links to the full photo, so it works without JavaScript too. With it, the link opens the
 * viewer instead: a modal `<dialog>`, which keeps focus inside it, closes on Esc and hands focus back to the
 * thumbnail. Full-size photos are only loaded once the viewer is opened.
 */
const Gallery = ({ images }: Props) => {
  const [current, setCurrent] = useState<number | null>(null);
  // Whether the photo was changed inside the viewer, so the new one is announced. On opening, the dialog's
  // name already says which photo it is.
  const [stepped, setStepped] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);

  const go = (step: number) => {
    setStepped(true);
    setCurrent((index) => (index == null ? index : (index + step + images.length) % images.length));
  };

  const openAt = (index: number) => (event: MouseEvent) => {
    // Let ctrl/cmd-click and middle-click open the photo in a new tab as usual.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Render the photo first, so the dialog has its buttons when it opens and focus goes to «Lukk».
    flushSync(() => {
      setStepped(false);
      setCurrent(index);
    });
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'ArrowRight') go(1);
    else return;
    event.preventDefault();
  };

  // A click on the dialog itself, not on anything in it, is a click on the dark area around the photo.
  const onDialogClick = (event: MouseEvent) => {
    if (event.target === event.currentTarget) dialog.current?.close();
  };

  const onPointerDown = (event: PointerEvent) => {
    // A zoomed-in finger drag moves around the photo, so it shouldn't change photo.
    const zoomed = (window.visualViewport?.scale ?? 1) > 1;
    swipeStart.current = event.pointerType === 'mouse' || zoomed ? null : event.clientX;
  };
  const onPointerUp = (event: PointerEvent) => {
    if (swipeStart.current == null) return;
    const distance = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(distance) >= SWIPE_PX) go(distance < 0 ? 1 : -1);
  };

  return (
    <>
      <ul className={style.gallery} role="list">
        {images.map((image, index) => (
          <li key={index} style={{ '--aspect': aspect(image) } as CSSProperties}>
            <a href={image.src} className={style.thumbnailLink} onClick={openAt(index)} aria-haspopup="dialog">
              <Photo image={image} className={style.thumbnail} sizes={gallerySizes} />
            </a>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        className={style.viewer}
        aria-label={current == null ? 'Bilder' : describePhoto(images, current)}
        // The close event comes a moment after the dialog closes. If a photo was opened again in between, the
        // dialog is open and showing it, so the late event mustn't empty it.
        onClose={() => {
          if (!dialog.current?.open) setCurrent(null);
        }}
        onKeyDown={onKeyDown}
        onClick={onDialogClick}
      >
        {/* Kept in the page while the dialog is open, so screen readers notice when its text changes. */}
        <p className="visually-hidden" aria-live="polite">
          {stepped && current != null ? describePhoto(images, current) : ''}
        </p>
        {current != null && (
          <>
            <p className={style.counter}>
              Bilde {current + 1} av {images.length}
            </p>
            <button type="button" className={style.close} onClick={() => dialog.current?.close()}>
              <CloseIcon className={style.icon} />
              <span className="visually-hidden">Lukk</span>
            </button>
            {images.length > 1 && (
              <>
                <button type="button" className={style.previous} onClick={() => go(-1)}>
                  <ChevronIcon className={style.icon} direction="left" />
                  <span className="visually-hidden">Forrige bilde</span>
                </button>
                <button type="button" className={style.next} onClick={() => go(1)}>
                  <ChevronIcon className={style.icon} direction="right" />
                  <span className="visually-hidden">Neste bilde</span>
                </button>
              </>
            )}
            <figure
              className={style.figure}
              style={{ '--aspect': aspect(images[current]) } as CSSProperties}
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
            >
              <Photo key={current} image={images[current]} className={style.photo} sizes={() => '100vw'} eager />
              {images[current].title && <figcaption className={style.caption}>{images[current].title}</figcaption>}
            </figure>
            {/* Load the photos on either side, so stepping to them is instant. */}
            {images.length > 1 &&
              [...new Set([(current + 1) % images.length, (current - 1 + images.length) % images.length])]
                .filter((index) => index !== current)
                .map((index) => (
                  <Photo key={index} image={images[index]} className={style.preload} sizes={() => '100vw'} eager />
                ))}
          </>
        )}
      </dialog>
    </>
  );
};

type PhotoProps = {
  image: GalleryImage;
  className: string;
  sizes: (size: { width: number; height: number }) => string;
  eager?: boolean;
};

const Photo = ({ image, className, sizes, eager }: PhotoProps) => {
  const loading = eager ? 'eager' : 'lazy';
  if (image.width && image.height) {
    return (
      <Image
        className={className}
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes={sizes({ width: image.width, height: image.height })}
        loading={loading}
      />
    );
  }
  // Remote images
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={image.src} alt={image.alt} loading={loading} />;
};

export default Gallery;
