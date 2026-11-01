# User docs

Markdown pages served at /docs by apps/web. Created during M1 task 1.11. Keep file names kebab-case; the first H1 is the page title.

The pages read well on GitHub too, and the app adds visual hints on top of plain Markdown:

- **Screenshots** live in `images/` as WebP and are referenced as `![Alt text](images/name.webp "Caption")`. An image alone in a paragraph becomes a figure that opens full size when clicked. Every image needs alt text that says what the picture shows.
- **Callouts** use GitHub's alert syntax: `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]` or `> [!CAUTION]` on the first line of a quote.
- **Widgets** are placed by an HTML comment, which GitHub hides: `<!-- docs:workflow -->` (the four steps as cards) and `<!-- docs:tools -->` (the tool rail with each tool's key).
- **Numbered lists** are shown as steps with a numbered badge, and `<kbd>Ctrl+Z</kbd>` as a keycap.

The screenshots are taken from the real app by `apps/web/e2e/docs-screenshots.spec.ts`. After a UI change they show, run `pnpm docs:screenshots` (it builds the app if no preview server is running) and commit the images with `images/images.json`, which records each picture's size. `scripts/docs-images.test.ts` keeps each picture under 100 kB and all of them under 700 kB, since they are precached for offline use.
