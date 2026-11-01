# Getting started

Curve Digitizer turns a graph in a PDF or an image into numbers. Everything happens in your browser: files are never uploaded, and the app works offline once it has loaded.

> [!NOTE]
> Curve Digitizer works best in Chromium browsers such as Chrome and Edge.

<!-- docs:workflow -->

## The workspace

![The app with the pump curves sample open and one curve traced; six numbered badges mark its parts](images/workspace.webp "The workspace with a sample open. The numbers match the list below.")

1. **Sidebar**: the project with its graphs and PDFs, and **Add PDF or image…**, **Save .cdz** and **Export**.
2. **Tool rail**: the tools that act on the canvas, each with a one-key shortcut, then the loupe, magnetic snap, undo and redo.
3. **Canvas**: the graph image with your calibration and points. Zoom with the mouse wheel; the buttons at the bottom right fit the image.
4. **Inspector**: the settings of the graph and the current tool: calibration, datasets, points, pre-processing and the tracers.
5. **Data dock**: the table of points, curve fits and the calculator. Collapse it with its arrow and drag its top edge to resize it.
6. **Getting started** checklist: the four steps below. Each step ticks itself when it is done, and the current step says what to do next. Hide it with its close button and bring it back with **Show the getting-started guide**.

## Try a sample first

The home screen lists four samples under **Try a sample**: clean pump curves, a tilted 1970s scan, a log-log S-N family with crossing curves, and a dark-background chart.

![The Try a sample section of the home screen: four sample cards with a preview and an Open button each](images/home-samples.webp)

**Open** one and it becomes a new project with the graph already calibrated and an empty dataset for each curve, so you can go straight to step 3. Samples load from the app itself and work offline.

## 1. Crop

Open a PDF with **Open PDF or image…** on the home screen, or drop the file anywhere on the window. Pick a page under **PDFs**, drag a rectangle around the graph and choose **Crop to new graph**. An image (PNG, JPEG, WebP) becomes a graph straight away; you can also paste one with <kbd>Ctrl+V</kbd>.

See [PDFs and images](pdf-and-images.md).

## 2. Calibrate

Press <kbd>C</kbd> for the calibrate tool. Click two labelled ticks on the X axis and two on the Y axis, and type the value of each tick in the **Calibration** panel.

See [Calibration](calibration.md).

## 3. Digitize

Press <kbd>P</kbd> for the add points tool and click along the curve. Points snap onto the line. Add a dataset for each further curve.

Or let the app follow the curve for you: <kbd>T</kbd> traces one curve from a click, through crossings and grid lines; <kbd>M</kbd> finds every curve of the colour you click; <kbd>X</kbd> places one point at each X value you ask for. On a faded scan or a dark chart, [pre-processing](preprocessing.md) makes the curves easier to follow.

See [Digitizing points](digitizing.md) and [The data table](data-table.md).

## 4. Export

Use **Export** in the sidebar: CSV for the shown graph, or an Excel workbook with every graph.

See [Exporting](export.md).

> [!TIP]
> Every change can be undone with <kbd>Ctrl+Z</kbd>, and <kbd>?</kbd> shows every keyboard shortcut.

## Next

- [Projects, autosave and .cdz files](projects.md)
- [Keyboard shortcuts](keyboard-shortcuts.md)
- [Roadmap](roadmap.md)
