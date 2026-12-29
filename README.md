# Grid to Sheet

Pick the columns you need from an HTML table. Download a workbook that keeps long order numbers and leading zeros as text.

[Try the demo](https://shresth-soni.github.io/grid-to-sheet/extension/) · [Download the ZIP](https://github.com/shresth-soni/grid-to-sheet/releases/latest) · [Privacy](https://github.com/shresth-soni/grid-to-sheet/blob/main/PRIVACY.md)

![Grid to Sheet preview](assets/review.png)

## Install

Download **grid-to-sheet-1.0.0.zip** from [Releases](https://github.com/shresth-soni/grid-to-sheet/releases/latest) and extract it to a permanent folder. In desktop Chrome 134 or newer, open `chrome://extensions`, enable **Developer mode**, select **Load unpacked** and choose the folder containing `manifest.json`. From the source repository, select the `extension` directory. Pin the toolbar icon for easy access. Unpacked installs require manual updates.

## Use Grid to Sheet

1. Click Grid to Sheet on a page with a visible HTML table. Choose the table from the list.
2. Preview the first 100 rows and uncheck unwanted columns. Merged cells keep their value in the upper-left corner.
3. Copy the selected columns or save Excel, CSV or Markdown. Exports include the full captured table.

Only HTML tables in the main page are supported. The extension cannot fetch unrendered rows, additional pages, canvas tables or embedded documents. Large pages may hit the 200,000-cell, 1,024-column, two-million-character or Chrome session storage limits. Excel output stores text rather than calculating formulas. CSV and clipboard output prefix potentially active formulas with an apostrophe. Clipboard output flattens line breaks. Use XLSX to preserve exact IDs and numeric-looking text.

## Development

Self-contained Chrome Manifest V3 extension. No build step, account, server or API key is required. Use a local static web server from the repository root to preview the demo at `/extension/` with sample data. The demo has no access to your browser profile.

Run `node --test` with Node 22+ for the unit tests. See [browser checks](tests/README.md) for an integration test procedure. To package a release, ZIP the contents of `extension/` with the manifest at the archive root.

Active tab and scripting read tables on the page you select. Storage passes table data in memory to the preview tab. There is no permanent access to sites.

Excel packaging uses [fflate 0.8.4](https://github.com/101arrowz/fflate) under the MIT license. The browser ESM build and its license ship in the vendor directory.

[Report an issue](https://github.com/shresth-soni/grid-to-sheet/issues) with your Chrome version and a public or synthetic example. Keep private information out of reports.

MIT license for the project code. Third-party components retain their respective licenses.
