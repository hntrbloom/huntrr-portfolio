import UiIcon from './UiIcon';
import { useEffect, useId, useRef, useState } from 'react';
import type { ProjectGalleryEntry, ProjectPhoto } from '../data';

type GalleryFrame = { photo: ProjectPhoto; stage?: 'Before' | 'After' };

export default function ProjectPhotoGallery({ photos, projectTitle, heading, compact = false }: {
  photos: ProjectGalleryEntry[];
  projectTitle: string;
  heading?: string;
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
  const frames = groups.flat();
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

  function renderThumbnail(frame: GalleryFrame) {
    const { photo, stage } = frame;
    const index = frames.indexOf(frame);
    const caption = [stage, compact ? undefined : photo.caption].filter(Boolean).join(' — ');
    const label = [stage, photo.caption || photo.alt].filter(Boolean).join(' — ');
    return <figure className="project-photo" key={photo.src}>
      <button className="project-photo-button" type="button" aria-haspopup="dialog" aria-label={`Enlarge photo ${index + 1}: ${label}`} onClick={event => {
        triggerRef.current = event.currentTarget;
        setActiveIndex(index);
      }}>
        <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
        <span className="photo-enlarge" aria-hidden="true"><UiIcon name="external" /></span>
      </button>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>;
  }

  return <section className={compact ? 'project-art project-photo-gallery project-photo-gallery--card' : 'project-photo-gallery'} aria-label={`${projectTitle} photo gallery`}>
    {!compact && (heading ? <h2>{heading}</h2> : <h3>Photo gallery</h3>)}
    {frames.length === 0 ? <p className="project-gallery-help project-gallery-empty">Product photos coming soon.</p> : <>
      {!compact && <p className="project-gallery-help">{heading ? 'Select a photo to see it larger.' : 'A few moments to keep. Select a photo to see it larger.'}</p>}
      <div className="project-photo-grid">
        {groups.map(group => group.length === 1
          ? renderThumbnail(group[0])
          : <div className="project-photo-pair" key={group[0].photo.src}>{group.map(renderThumbnail)}</div>)}
      </div>
    </>}
    {frames.length > 0 && <dialog className="project-lightbox" ref={dialogRef} aria-labelledby={headingId} aria-describedby={activeCaption ? captionId : undefined} onClose={() => setActiveIndex(null)} onKeyDown={event => {
      if (event.key === 'Tab') {
        const controls = event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([disabled])');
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
          <div aria-live="polite">{activeCaption && <p id={captionId}>{activeCaption}</p>}<span>{selectedIndex + 1} / {frames.length}</span></div>
          {frames.length > 1 && <button className="button" type="button" aria-label="Next photo" onClick={() => movePhoto(1)}>→</button>}
        </div>
      </div>}
    </dialog>}
  </section>;
}
