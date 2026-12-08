import UiIcon from './UiIcon';
import { useEffect, useId, useRef, useState } from 'react';
import type { ProjectGalleryEntry, ProjectPhoto } from '../data';

type GalleryFrame = { photo: ProjectPhoto; stage?: 'Before' | 'After' };

export default function ProjectPhotoGallery({ photos, projectTitle, heading, featured, compact = false }: {
  photos: ProjectGalleryEntry[];
  projectTitle: string;
  heading?: string;
  featured?: ProjectPhoto;
  compact?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const captionId = useId();
  const groups = photos.map<GalleryFrame[]>(entry => 'before' in entry
    ? [{ photo: entry.before, stage: 'Before' }, { photo: entry.after, stage: 'After' }]
    : [{ photo: entry }]);
  const featuredFrame: GalleryFrame | undefined = featured ? { photo: featured } : undefined;
  const hero = !compact || groups.length === 0 ? featuredFrame : undefined;
  const thumbnails = featuredFrame && !hero ? [[featuredFrame], ...groups] : groups;
  const frames = hero ? [hero, ...thumbnails.flat()] : thumbnails.flat();
  const selectedIndex = activeIndex ?? -1;
  const activeFrame = frames[selectedIndex];
  const activeCaption = [activeFrame?.stage, activeFrame?.photo.caption].filter(Boolean).join(' — ');
  const isOpen = Boolean(activeFrame);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog?.showModal();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog?.open) dialog.close();
      if (trigger?.isConnected) trigger.focus();
    };
  }, [isOpen]);

  function movePhoto(direction: number) {
    setActiveIndex(index => index === null ? null : (index + direction + frames.length) % frames.length);
  }

  function renderPhoto(frame: GalleryFrame, fullWidth = false) {
    const { photo, stage } = frame;
    const index = frames.indexOf(frame);
    const caption = fullWidth && !compact
      ? photo.caption ?? 'Select the image to enlarge it.'
      : [stage, compact ? undefined : photo.caption].filter(Boolean).join(' — ');
    const label = [stage, photo.caption || photo.alt].filter(Boolean).join(' — ');
    return <figure className={fullWidth ? 'project-photo project-photo--featured' : 'project-photo'} key={photo.src}>
      <button className="project-photo-button" type="button" aria-haspopup="dialog" aria-label={`Enlarge photo ${index + 1}: ${label}`} onClick={event => {
        triggerRef.current = event.currentTarget;
        setActiveIndex(index);
      }}>
        <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading={fullWidth && !compact ? 'eager' : 'lazy'} />
        {!fullWidth && <span className="photo-enlarge" aria-hidden="true"><UiIcon name="external" /></span>}
      </button>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>;
  }

  const galleryClass = compact ? 'project-art project-photo-gallery project-photo-gallery--card' : 'project-photo-gallery';
  return <section className={hero ? `${galleryClass} project-photo-gallery--featured` : galleryClass} aria-label={`${projectTitle} photo gallery`}>
    {!compact && !hero && (heading ? <h2>{heading}</h2> : <h3>Photo gallery</h3>)}
    {hero && renderPhoto(hero, true)}
    {frames.length === 0 && <p className="project-gallery-help project-gallery-empty">Product photos coming soon.</p>}
    {thumbnails.length > 0 && <>
      {!compact && !hero && <p className="project-gallery-help">{heading ? 'Select a photo to see it larger.' : 'A few moments to keep. Select a photo to see it larger.'}</p>}
      <div className="project-photo-grid">
        {thumbnails.map(group => group.length === 1
          ? renderPhoto(group[0])
          : <div className="project-photo-pair" key={group[0].photo.src}>{group.map(frame => renderPhoto(frame))}</div>)}
      </div>
    </>}
    {frames.length > 0 && <dialog className={featured ? 'project-lightbox project-lightbox--featured' : 'project-lightbox'} ref={dialogRef} aria-labelledby={headingId} aria-describedby={activeCaption ? captionId : undefined} onClose={() => setActiveIndex(null)} onKeyDown={event => {
      if (event.key === 'Tab') {
        const controls = event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]');
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        movePhoto(event.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
      {activeFrame && <div className="project-lightbox-content">
        <div className="project-lightbox-toolbar"><h3 id={headingId}>{projectTitle} · Photo gallery</h3><button type="button" className="icon-button" aria-label="Close enlarged photo" autoFocus onClick={() => dialogRef.current?.close()}>×</button></div>
        <img className="project-lightbox-image" src={activeFrame.photo.src} alt={activeFrame.photo.alt} width={activeFrame.photo.width} height={activeFrame.photo.height} />
        <div className="project-lightbox-footer">
          {frames.length > 1 && <button className="button" type="button" aria-label="Previous photo" onClick={() => movePhoto(-1)}>←</button>}
          <div>
            <div aria-live="polite">{activeCaption && <p id={captionId}>{activeCaption}</p>}<span>{selectedIndex + 1} / {frames.length}</span></div>
            {activeFrame === featuredFrame && <a className="text-link project-lightbox-original" href={activeFrame.photo.src} target="_blank" rel="noreferrer">Open full-size image</a>}
          </div>
          {frames.length > 1 && <button className="button" type="button" aria-label="Next photo" onClick={() => movePhoto(1)}>→</button>}
        </div>
      </div>}
    </dialog>}
  </section>;
}
