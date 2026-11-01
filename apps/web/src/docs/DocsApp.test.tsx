import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { WORKFLOW_STEPS } from '../help/workflow';
import { RAIL_TOOLS } from '../tools/railTools';
import DocsApp from './DocsApp';
import { TOOL_HINTS } from './DocWidgets';
import { DOC_GROUPS, DOC_ICONS } from './nav';
import { DOC_PAGES } from './pages';

afterEach(cleanup);

describe('DocsApp', () => {
  it('shows the page with every page in the navigation', () => {
    render(<DocsApp slug="calibration" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Calibration' })).toBeTruthy();
    const nav = within(screen.getByRole('navigation', { name: 'Documentation' }));
    expect(nav.getAllByRole('link')).toHaveLength(DOC_PAGES.length);
    expect(nav.getByRole('link', { name: 'Calibration' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Back to the app' }).getAttribute('href')).toBe('/');
    expect(document.title).toBe('Calibration · Curve Digitizer docs');
  });

  it('groups the navigation, every page once, in reading order, each with an icon', () => {
    expect(DOC_GROUPS.flatMap((g) => g.slugs)).toEqual(DOC_PAGES.map((p) => p.slug));
    for (const page of DOC_PAGES) expect(DOC_ICONS[page.slug], page.slug).toBeDefined();
    render(<DocsApp slug="calibration" />);
    const nav = screen.getByRole('navigation', { name: 'Documentation' });
    for (const group of DOC_GROUPS) {
      const list = within(nav).getByRole('list', { name: group.title });
      expect(within(list).getAllByRole('link')).toHaveLength(group.slugs.length);
    }
    // The icon is decoration: the link's name is the page title alone.
    expect(within(nav).getByRole('link', { name: 'Calibration' }).querySelector('svg')).not.toBeNull();
  });

  it('shows callouts with their kind, and screenshots as figures that open full size', async () => {
    const user = userEvent.setup();
    render(<DocsApp slug="calibration" />);
    const tip = screen.getByRole('note', { name: 'Tip' });
    expect(tip.textContent).toMatch(/^Tip.*ticks far apart/);
    expect(tip.querySelector('svg')).not.toBeNull();
    expect(screen.getByRole('note', { name: 'Important' })).toBeTruthy();

    const figure = screen.getByRole('figure');
    const image = within(figure).getByRole('img');
    expect(image.getAttribute('loading')).toBe('lazy');
    expect(within(figure).getByText(/calibration clicks/)).toBeTruthy();
    await user.click(within(figure).getByRole('button', { name: /^Enlarge: A calibrated pump chart/ }));
    const dialog = await screen.findByRole('dialog', { name: /calibration clicks/ });
    expect(within(dialog).getByRole('img').getAttribute('src')).toBe(image.getAttribute('src'));
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the four steps on Getting started, each linking to its page', () => {
    render(<DocsApp slug="getting-started" />);
    const steps = within(screen.getByRole('list', { name: 'The four steps' })).getAllByRole('link');
    expect(steps.map((a) => a.getAttribute('href'))).toEqual(WORKFLOW_STEPS.map((s) => `/docs/${s.docs}`));
    expect(steps[0]?.textContent).toMatch(/^1\. Crop/);
  });

  it('shows the tool rail tools with their keys on Digitizing points', () => {
    render(<DocsApp slug="digitizing" />);
    const tools = within(screen.getByRole('list', { name: 'Tools' })).getAllByRole('listitem');
    expect(tools.map((t) => t.textContent)).toEqual(
      RAIL_TOOLS.map((t) => `${t.label}${t.shortcut}${TOOL_HINTS[t.id]}`),
    );
  });

  it('links to the previous and next page', () => {
    render(<DocsApp slug="calibration" />);
    const pager = within(screen.getByRole('navigation', { name: 'Previous and next page' }));
    expect(pager.getByRole('link', { name: /Previous\s*PDFs and images/ }).getAttribute('href')).toBe(
      '/docs/pdf-and-images',
    );
    expect(pager.getByRole('link', { name: /Next\s*Digitizing points/ }).getAttribute('href')).toBe(
      '/docs/digitizing',
    );
  });

  it('says when a page does not exist', () => {
    render(<DocsApp slug="nope" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeTruthy();
  });
});
