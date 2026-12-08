import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer } from 'vite';

// Render the actual route tree without starting a network listener.
const server = await createServer({ cacheDir: path.join(os.tmpdir(), 'hunter-portfolio-route-check-cache'), optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
try {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const { projects, projectCategories, huntrrOsProjectId, profile, skillGroups, experiences, education, japanTrip } = await server.ssrLoadModule('/src/data.ts');
  const { getPageMetadata, seoPages, site } = await server.ssrLoadModule('/src/seo.ts');
  const pages = [
    ['/', 'HELLO, WORLD_'], ['/about', 'A curious mind.'], ['/projects', 'Things I&#x27;ve'],
    ['/skills', 'Tools I work'], ['/experience', 'Learning by'], ['/contact', 'Leave a little hello'],
    ['/resume', 'Hunter&#x27;s résumé'],
    ...projects.map(project => [`/projects/${project.id}`, project.title.replaceAll('&', '&amp;')]),
    ['/projects/missing-project', 'Project not found'], ['/missing-page', 'PAGE NOT FOUND'],
  ];
  const render = path => renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(App)));
  assert.deepEqual(seoPages.map(page => page.path).sort(), pages.map(([path]) => path).filter(path => !path.includes('missing')).sort(), 'Every real route should have SEO metadata and a sitemap entry');
  for (const [path, content] of pages) {
    const markup = render(path);
    assert.ok(!/huntrr[. _-]space/i.test(markup), `${path} should not advertise the removed project or old domain`);
    assert.doesNotMatch(markup, /huntrr[. _-]+workspace/i, `${path} should use current huntrr.os branding`);
    assert.ok(markup.includes(content), `${path} should render its own content`);
    assert.equal((markup.match(/<h1[ >]/g) || []).length, 1, `${path} should have one primary heading`);
    for (const href of ['/', '/about', '/projects', '/skills', '/experience', '/contact', '/resume']) {
      assert.ok(markup.includes(`href="${href}"`), `${path} should retain navigation to ${href}`);
    }
    assert.ok(markup.includes('id="main-content"'), `${path} should have a skip-link target`);
    assert.ok(!markup.includes('href="#"'), `${path} should not contain placeholder links`);
    for (const [, href] of markup.matchAll(/href="([^"]+)"/g)) {
      assert.ok(!href.startsWith(site.url) && !href.includes('huntrr-portfolio.vercel.app'), `${path} internal links should remain relative`);
    }
    const metadata = getPageMetadata(path);
    if (path.includes('missing')) {
      assert.equal(metadata.canonical, null, 'Missing pages should not claim another page as canonical');
      assert.equal(metadata.robots, 'noindex, follow');
    } else {
      assert.equal(metadata.canonical, new URL(path, 'https://huntrr.dev').href);
      assert.equal(getPageMetadata(`${path === '/' ? '' : path}/`).canonical, metadata.canonical, 'Trailing slashes should use the same canonical');
    }
    assert.ok(!/href="tel:|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/.test(markup), `${path} should not expose a personal phone number`);
    if (path.startsWith('/projects/') && path !== '/projects/missing-project') {
      assert.ok(/aria-current="page"[^>]*href="\/projects"/.test(markup), 'Projects navigation should remain active on details');
    }
    console.log(`PASS ${path}`);
  }
  const escape = value => value.replaceAll('&', '&amp;').replaceAll("'", '&#x27;').replaceAll('"', '&quot;');
  const gallery = render('/projects');
  for (const filter of ['All', ...projectCategories]) assert.ok(gallery.includes(`>${escape(filter)}</button>`), `Gallery should offer the ${filter} filter`);
  assert.ok(gallery.includes(`Showing ${projects.length} of ${projects.length} projects`), 'The initial project count should reflect the full collection');
  for (const project of projects) {
    for (const content of [project.title, project.subtitle, project.description, ...project.stack].filter(Boolean)) {
      assert.ok(gallery.includes(escape(content)), `Gallery should retain ${project.title} content`);
    }
    const details = render(`/projects/${project.id}`);
    for (const note of project.notes ?? []) assert.ok(details.includes(escape(note)), `Detail page should retain ${project.title} notes`);
  }
  const osProject = projects.find(project => project.id === huntrrOsProjectId);
  const osPath = `/projects/${huntrrOsProjectId}`;
  const osDetails = render(osPath);
  const osShowcase = osProject.showcase;
  const firstProjectLink = gallery.match(/<article class="project-card">[\s\S]*?<h3><a href="([^"]+)"/)?.[1];
  assert.equal(firstProjectLink, osPath, 'Lead the project gallery with the featured huntrr.os project');
  assert.equal(osShowcase.kind, 'application');
  for (const page of ['/', '/projects', '/about', '/experience']) {
    assert.ok(render(page).includes(`href="${osPath}"`), `${page} should link to the updated project`);
  }
  for (const heading of ['Application features', 'Building My Own Digital Environment', 'Technical competencies', 'An Evolving Software Project']) {
    assert.ok(osDetails.includes(`<h2>${heading}</h2>`), `The application showcase should include ${heading}`);
  }
  assert.equal(osShowcase.features.length, 8, 'Keep all eight verified features');
  for (const content of [...osShowcase.overview, ...osShowcase.features.flatMap(feature => [feature.title, feature.description]), ...osShowcase.development, osShowcase.implementation, ...osShowcase.evolution, osShowcase.snapshot]) {
    assert.ok(osDetails.includes(escape(content)), 'Render the complete application showcase');
  }
  assert.ok(osDetails.includes(`href="${osProject.demoUrl}"`), 'Link to the published application');
  assert.ok(osDetails.includes(`src="${osShowcase.image.src}"`), 'Show the current interface screenshot');
  const screenshot = await readFile(new URL(`../public${osShowcase.image.src}`, import.meta.url));
  assert.equal(screenshot.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([screenshot.readUInt32BE(16), screenshot.readUInt32BE(20)], [osShowcase.image.width, osShowcase.image.height], 'Reserve the original screenshot aspect ratio');
  for (const [id, categories] of [
    ['nailsbyhuntrr-precision-nail-design', ['Precision Design']],
    ['miniature-3d-modeling-fabrication', ['3D Fabrication', 'Precision Design']],
  ]) {
    const project = projects.find(item => item.id === id);
    assert.deepEqual(project?.categories, categories, `Keep the intended filters for ${id}`);
  }
  const nails = projects.find(project => project.id === 'nailsbyhuntrr-precision-nail-design');
  const nailDetails = render(`/projects/${nails.id}`);
  for (const heading of ['Project overview', 'Design and production process', 'Tools and materials', 'Challenges and problem-solving', 'Quality control and attention to detail', 'Completed work gallery', 'Transferable technical skills']) {
    assert.ok(nailDetails.includes(`<h2>${heading}</h2>`), `The nail project should include ${heading}`);
  }
  for (const paragraph of nails.breakdown.overview) assert.ok(nailDetails.includes(escape(paragraph)), 'Keep the full nail project overview');
  if (nails.photos.length === 0) assert.ok(nailDetails.includes('Product photos coming soon.'), 'An empty gallery should explain that photos are pending');

  const fabrication = projects.find(project => project.id === 'miniature-3d-modeling-fabrication');
  const fabricationDetails = render(`/projects/${fabrication.id}`);
  const { image, overview, workflow, competencies, statement } = fabrication.showcase;
  assert.ok(gallery.includes(`src="${image.src}"`) && fabricationDetails.includes(`src="${image.src}"`), 'Use the model collection in the gallery and showcase');
  for (const heading of ['Project overview', 'Technical workflow', 'Technical skills and tools', 'More Than a Creative Process']) {
    assert.ok(fabricationDetails.includes(`<h2>${heading}</h2>`), `The fabrication showcase should include ${heading}`);
  }
  assert.equal(workflow.length, 6, 'Show all six fabrication stages');
  for (const [index, step] of workflow.entries()) {
    assert.ok(fabricationDetails.includes(`<h3><span>${String(index + 1).padStart(2, '0')}</span>${escape(step.title)}</h3>`), `Number the ${step.title} stage`);
  }
  for (const content of [...overview, ...workflow.map(step => step.description), ...fabrication.stack, ...competencies, statement]) {
    assert.ok(fabricationDetails.includes(escape(content)), 'Include the requested fabrication showcase copy');
  }
  const modelImage = await readFile(new URL(`../public${image.src}`, import.meta.url));
  assert.equal(modelImage.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([modelImage.readUInt32BE(16), modelImage.readUInt32BE(20)], [image.width, image.height], 'Reserve the native model collection aspect ratio');
  const { default: ProjectPhotoGallery } = await server.ssrLoadModule('/src/components/ProjectPhotoGallery.tsx');
  const before = { src: '/before.webp', alt: 'Prototype before refinement', width: 1200, height: 900 };
  const after = { src: '/after.webp', alt: 'Prototype after refinement', width: 1200, height: 900, caption: 'Revised print' };
  const comparison = renderToStaticMarkup(React.createElement(ProjectPhotoGallery, { photos: [{ before, after }], projectTitle: 'Prototype' }));
  assert.ok(comparison.includes('class="project-photo-pair"'), 'Keep comparison photos together');
  assert.ok(comparison.includes('Enlarge photo 1: Before — Prototype before refinement'), 'A missing caption should fall back to the alt description');
  assert.ok(comparison.includes('<figcaption>After — Revised print</figcaption>'), 'Comparison stages should display alongside captions');
  for (const group of skillGroups) for (const skill of group.skills) assert.ok(render('/skills').includes(escape(skill)));
  for (const item of experiences) for (const content of [item.organization, item.role, item.dates, item.description, ...item.responsibilities, ...item.skills]) assert.ok(render('/experience').includes(escape(content)));
  assert.ok(render('/').includes(escape(profile.introduction)), 'Homepage introduction should be preserved');
  const about = render('/about');
  for (const item of education) for (const content of [item.heading, item.status, item.detail, item.body, ...(item.coursework || [])]) assert.ok(about.includes(escape(content)), 'Education and future plans should be visible');
  const resume = render('/resume');
  assert.ok(resume.includes(`data="${profile.resume}" type="application/pdf"`), 'Résumé should embed the supplied PDF');
  assert.ok(resume.includes(`href="${profile.resume}" download="Hunter_Bloom_Public_Resume.pdf"`), 'Résumé should offer a named download');
  assert.ok(resume.includes(`href="${profile.resume}" target="_blank"`), 'Full résumé should open the same PDF');
  assert.ok(render('/').includes('View My Résumé'), 'Homepage should prominently link to résumé');
  assert.ok(render('/contact').includes('mailto:hebloom@icloud.com'), 'Contact should use the professional email');
  const pdf = await readFile(new URL(`../public${profile.resume}`, import.meta.url));
  assert.ok(pdf.subarray(0, 5).toString() === '%PDF-', 'Résumé link must point to a real PDF');
  for (const content of [japanTrip.title, japanTrip.subtitle, ...japanTrip.story]) assert.ok(about.includes(escape(content)), 'Japan story should be included verbatim');
  for (const content of ['A curious mind.', 'My next', 'Associate of Applied Science']) assert.ok(about.includes(content), 'Existing About content should remain');
  const { default: japanPhotos } = await server.ssrLoadModule('/src/content/japan-photos.json');
  assert.ok(about.includes('Postcards from Japan'), 'About should include the photo gallery');
  if (japanPhotos.length === 0) assert.ok(about.includes('More photos from the trip are coming soon.'), 'The empty gallery should be honest about missing photos');
  for (const photo of japanPhotos) assert.ok(about.includes(escape(photo.src)) && (!photo.caption || about.includes(escape(photo.caption))), 'Saved photos and captions should be visible to visitors');
  const css = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');
  const siteStyles = css.match(/^\.site\s*\{([^}]*)\}/m)?.[1] ?? '';
  assert.match(siteStyles, /background-image:\s*radial-gradient\(circle at 7\.5px 7\.5px, var\(--dots\) 0\.6px, transparent 0\.6px\);/, 'Use subtle dots that render at standard pixel density');
  assert.match(siteStyles, /background-size:\s*16px 16px;/, 'Repeat the background dots every 16px');
  assert.doesNotMatch(css.replace(siteStyles, ''), /gradient\s*\(/i, 'Limit gradients to the shared site background');
  assert.ok(css.includes('prefers-reduced-motion: reduce'), 'Respect reduced motion');
  const borderTokens = [...css.matchAll(/border(?:-(?:top|right|bottom|left|inline)(?:-color)?)?\s*:[^;}]*var\(--([a-z-]+)\)/g)].map(match => match[1]);
  assert.ok(borderTokens.every(token => ['border', 'gray', 'light-gray', 'muted-gray', 'outline'].includes(token)), 'Border colors must use neutral tokens');
  console.log('PASS retained content, project notes, navigation, palette, and reduced motion');
} finally {
  await server.close();
}
