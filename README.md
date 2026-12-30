# Grid to Sheet

[![Install from the Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-Install_in_Chrome-116B54?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/obilklhfjjdcilopjpecghklfhnkaeac?utm_source=github&utm_medium=readme&utm_campaign=grid_launch)

Pick a table in Chrome, select the rows and columns you want and download a clean spreadsheet. Grid to Sheet can collect multiple pages, keep order IDs as text and put several tables in one Excel workbook.

[Interactive demo](https://shresth-soni.github.io/grid-to-sheet/extension/) · [Download v1.1.1](https://github.com/shresth-soni/grid-to-sheet/releases/tag/v1.1.1) · [Privacy](PRIVACY.md) · [Store materials](store.md)

![Editor with a table picker, column controls and selected order rows](assets/review.png)

[Try the two-minute Excel exercise](keep-leading-zeros.md) · Clean 29 sample rows and check that `0081734` survives export.

## Install

[Open the Chrome Web Store listing](https://chromewebstore.google.com/detail/obilklhfjjdcilopjpecghklfhnkaeac?utm_source=github&utm_medium=readme&utm_campaign=grid_launch) in desktop Chrome and select **Add to Chrome**.

### Manual installation

Download **grid-to-sheet-1.1.1.zip** from [Releases](https://github.com/shresth-soni/grid-to-sheet/releases/latest). Extract the ZIP to a folder you can leave in place. Open `chrome://extensions` in desktop Chrome 134 or newer, enable Developer mode, choose **Load unpacked** and select the folder that contains `manifest.json`. From a checkout use the `extension` directory. Unpacked versions need manual updates.

## Capture and export

1. Click the toolbar icon or press **Alt + Shift + G**. Click a highlighted table to focus it or choose **Open all**. The sidebar includes other tables that fit the capture limits. Press Escape to cancel.
2. To combine pages of one table, choose **Collect pages** before picking it. Choose a limit from 2 to 20 pages including the current one. Confirm to follow same-origin public links or advance supported in-page Next buttons. The source tab may advance. Use **Stop and preview** to keep partial results.
3. Search selected columns, click headings to sort and choose a column filter. Use the checkboxes to select rows and columns. The header checkbox changes all matching rows across preview pages. The pencil renames a column.
4. **Clean up** hides empty or repeated rows based on the included columns. For duplicates, the first source row wins. **Include links** adds adjacent URL columns for supported web links. Reset restores the current table. Each table has separate edits.
5. Copy for Excel or Google Sheets, or export Excel, CSV, JSON or Markdown. Excel can include multiple tables, each on its own sheet with a frozen header and filters. Other formats use the current table. Check the selected count before exporting.

Use **/** to search, **Ctrl/Cmd + C** to copy the table when no text is selected, **Ctrl/Cmd + Enter** to export, and **?** for help. Chrome shortcut conflicts can be managed at `chrome://extensions/shortcuts`.

## Data and limits

- Captures rendered main-document HTML tables, ARIA grids and some repeated aligned DIV rows. It ignores hidden rows and columns in the rendered page. In a merged region, the upper-left cell holds the value. Header rows become column labels. Headerless tables get generated labels.
- Pagination is opt-in. Public link requests omit credentials and redirects. Additional HTML pages are parsed without running scripts or applying external stylesheets. Inline hidden markers are respected, but external CSS-only hiding on those pages may differ. Always check the output. Table changes, slow responses and repeated pages can stop collection early.
- Infinite scrolling, virtual rows that have not loaded, frames, canvas grids, PDFs and restricted Chrome pages are unsupported. A capture is bounded by 200,000 cells, 1,024 source columns, size limits on text and storage, and up to 4 MB per additional public page. Use smaller captures when prompted.
- Excel writes text cells to protect leading zeros, large identifiers and formula-like strings. Choose numeric conversion in the spreadsheet if needed. Clipboard and CSV prefix potentially active formula strings with an apostrophe. Clipboard converts embedded tabs and newlines to spaces. JSON uses the exported headings as keys and adds numeric suffixes to duplicates.
- Chrome passes the capture through temporary session storage. Reloading or closing the editor discards the preview. Theme preference is saved locally. No analytics, remote code, developer server, account or AI credits are required.

## Support

[Buy me a coffee](https://buymeacoffee.com/shresth.soni) to support development. All features are free. For bugs and feature requests, [open an issue](https://github.com/shresth-soni/grid-to-sheet/issues).

## Development

The extension uses plain Manifest V3 modules and packaged assets. No build step is needed for local development. Serve the repository root as a static website and visit `/extension/` for sample tables. See [testing and packaging](tests/README.md).

The project is MIT licensed. [fflate 0.8.4](https://github.com/101arrowz/fflate) provides ZIP packaging for Excel. [Lucide 1.96.0](https://lucide.dev/) supplies the local icon paths. Both licenses ship in `extension/vendor`.

[Report an issue](https://github.com/shresth-soni/grid-to-sheet/issues) with your Chrome version and a reproducible public example. Avoid sharing sensitive data.
