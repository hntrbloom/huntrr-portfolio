import UiIcon from '../components/UiIcon';
import { Link, useParams } from 'react-router';
import { projects } from '../data';
import RetroBox, { Badge } from '../components/RetroBox';
import ProjectArtwork from '../components/ProjectArtwork';
import ProjectPhotoGallery from '../components/ProjectPhotoGallery';
import ProjectShowcase from '../components/ProjectShowcase';

export default function ProjectDetail() {
  const { projectId } = useParams();
  const index = projects.findIndex(project => project.id === projectId);
  const project = projects[index];
  if (!project) return <RetroBox title="Project not found" icon="?">
    <h1 className="page-heading">This project isn’t here.</h1><p>Explore the gallery to find something I’ve been working on.</p><Link className="button" to="/projects">← Back to projects</Link>
  </RetroBox>;
  const { breakdown, showcase } = project;
  const skillTags = <div className="tags">{project.stack.map(skill => <Badge key={skill} to="/skills">{skill}</Badge>)}</div>;
  return <>
    <Link className="text-link" to="/projects">← Back to the project gallery</Link>
    <RetroBox title="From Hunter's workbench" icon="▧">
      <div className="project-meta"><span>{project.categories.join(' · ')}</span><span>{project.yearLabel}</span></div>
      <h1 className="page-heading">{project.title}</h1><p className="section-description">{project.subtitle ?? project.description}</p>
      {showcase ? <ProjectShowcase title={project.title} showcase={showcase} photos={project.photos ?? []} skills={project.stack} /> : breakdown ? <>
        <section className="project-breakdown-section">
          <h2>Project overview</h2>
          {breakdown.overview.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </section>
        <section className="project-breakdown-section">
          <h2>Design and production process</h2>
          <ol className="project-notes">{breakdown.process.map(step => <li key={step}>{step}</li>)}</ol>
        </section>
        <section className="project-breakdown-section">
          <h2>Tools and materials</h2>
          <ul className="project-notes">{breakdown.tools.map(tool => <li key={tool}>{tool}</li>)}</ul>
        </section>
        <section className="project-breakdown-section">
          <h2>Challenges and problem-solving</h2>
          <p>{breakdown.challenges}</p>
        </section>
        <section className="project-breakdown-section">
          <h2>Quality control and attention to detail</h2>
          <p>{breakdown.quality}</p>
        </section>
        <ProjectPhotoGallery key={project.id} photos={project.photos ?? []} projectTitle={project.title} heading="Completed work gallery" />
        <section className="project-breakdown-section">
          <h2>Transferable technical skills</h2>
          <p>{breakdown.transferableSkills}</p>
          {skillTags}
        </section>
      </> : <>
        <div className="project-art detail-art"><ProjectArtwork project={project} variant="detail" /></div>
        {project.screenshot && <a className="text-link" href={project.screenshot} target="_blank" rel="noreferrer">Open full-size screenshot <UiIcon name="external" /></a>}
        <h3>About this project</h3><p>{project.description}</p>
        {skillTags}
        {project.photos && project.photos.length > 0 && <ProjectPhotoGallery key={project.id} photos={project.photos} projectTitle={project.title} />}
        {project.notes && project.notes.length > 0 && <>
          <h3 className="detail-subheading">Process & project notes</h3><ul className="project-notes">{project.notes.map(note => <li key={note}>{note}</li>)}</ul>
        </>}
      </>}
      {(project.demoUrl || project.codeUrl || project.artifacts?.length) && <div className="project-links">{project.demoUrl && <a className="button" href={project.demoUrl} target="_blank" rel="noreferrer">Live demo <UiIcon name="external" /></a>}{project.codeUrl && <a className="button" href={project.codeUrl} target="_blank" rel="noreferrer">GitHub <UiIcon name="external" /></a>}{project.artifacts?.map(artifact => <a className="button" href={artifact.url} target="_blank" rel="noreferrer" key={artifact.url}>{artifact.label} <UiIcon name="external" /></a>)}</div>}
    </RetroBox>
    <div className="project-pager">{projects.map((item, i) => <Link key={item.id} className={i === index ? 'current' : ''} aria-current={i === index ? 'page' : undefined} to={`/projects/${item.id}`}>{String(i + 1).padStart(2, '0')} · {item.title}</Link>)}</div>
  </>;
}
