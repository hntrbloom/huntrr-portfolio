import type { ProjectGalleryEntry, ProjectShowcaseContent } from '../data';
import { Badge } from './RetroBox';
import ProjectPhotoGallery from './ProjectPhotoGallery';

export default function ProjectShowcase({ title, showcase, photos, skills }: {
  title: string;
  showcase: ProjectShowcaseContent;
  photos: ProjectGalleryEntry[];
  skills: string[];
}) {
  const skillTags = <div className="tags">{skills.map(skill => <Badge key={skill}>{skill}</Badge>)}</div>;
  return <div className="project-showcase">
    <ProjectPhotoGallery projectTitle={title} featured={showcase.image} photos={photos} />
    <section className="project-breakdown-section project-showcase-overview">
      <h2>Project overview</h2>
      {showcase.overview.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    </section>
    {showcase.kind === 'application' ? <>
      <section className="project-breakdown-section">
        <h2>Application features</h2>
        <dl className="project-features">
          {showcase.features.map(feature => <div key={feature.title}>
            <dt>{feature.title}</dt>
            <dd>{feature.description}</dd>
          </div>)}
        </dl>
      </section>
      <section className="project-breakdown-section project-showcase-copy">
        <h2>Building My Own Digital Environment</h2>
        {showcase.development.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      </section>
      <section className="project-breakdown-section project-showcase-copy">
        <h2>Technical competencies</h2>
        <p>{showcase.implementation}</p>
        {skillTags}
      </section>
      <section className="project-breakdown-section project-showcase-copy">
        <h2>An Evolving Software Project</h2>
        {showcase.evolution.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <aside className="project-release-snapshot">{showcase.snapshot}</aside>
      </section>
    </> : <>
      <section className="project-breakdown-section">
        <h2>Technical workflow</h2>
        <ol className="project-workflow" role="list">
          {showcase.workflow.map((step, index) => <li key={step.title}>
            <h3><span>{String(index + 1).padStart(2, '0')}</span>{step.title}</h3>
            <p>{step.description}</p>
          </li>)}
        </ol>
      </section>
      <section className="project-breakdown-section">
        <h2>Technical skills and tools</h2>
        {skillTags}
      </section>
      <section className="project-breakdown-section">
        <h2>More Than a Creative Process</h2>
        <ul className="project-notes">
          {showcase.competencies.map(competency => <li key={competency}>{competency}</li>)}
        </ul>
      </section>
      <blockquote className="project-showcase-quote"><p>“{showcase.statement}”</p></blockquote>
    </>}
  </div>;
}
