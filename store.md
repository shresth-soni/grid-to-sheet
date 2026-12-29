# Grid to Sheet – Copy web tables to Excel

Choose columns from web tables, copy to a spreadsheet or export Excel, CSV and Markdown files locally.

## Store description

Pick the columns you need from an HTML table. Download a workbook that keeps long order numbers and leading zeros as text.

1. Click Grid to Sheet on a page with a visible HTML table. Choose the table from the list.
2. Preview the first 100 rows and uncheck unwanted columns. Merged cells keep their value in the upper-left corner.
3. Copy the selected columns or save Excel, CSV or Markdown. Exports include the full captured table.

Only HTML tables in the main page are supported. The extension cannot fetch unrendered rows, additional pages, canvas tables or embedded documents. Large pages may hit the 200,000-cell, 1,024-column, two-million-character or Chrome session storage limits. Excel output stores text rather than calculating formulas. CSV and clipboard output prefix potentially active formulas with an apostrophe. Clipboard output flattens line breaks. Use XLSX to preserve exact IDs and numeric-looking text.

Free and open source. No account, advertising, backend or paid API is required.

## Submission details

Suggested language is English. Suggested category is Workflow & Planning. Use the release ZIP and the following listing assets.

- [128 px store icon](extension/icons/128.png)
- [1280 × 800 screenshot](assets/review.png)
- [440 × 280 promo image](assets/promo-440.png)
- [1400 × 560 marquee](assets/promo-1400.png)
- [Homepage](https://shresth-soni.github.io/grid-to-sheet/) · [Support](https://github.com/shresth-soni/grid-to-sheet/issues) · [Privacy policy](https://github.com/shresth-soni/grid-to-sheet/blob/main/PRIVACY.md)

Single purpose — Choose columns from web tables, copy to a spreadsheet or export Excel, CSV and Markdown files locally.

Active tab and scripting read tables on the page you select. Storage passes table data in memory to the preview tab. There is no permanent access to sites.

Remote code — None.

Grid to Sheet reads table text and labels in the active page only when invoked. It passes the result to the preview through chrome.storage.session, removing the handoff when read. If a preview does not open, temporary session data can remain until the browser session ends. The open preview keeps the table in memory. Clipboard and export files are created only at your request.

## Reviewer instructions

Open an HTML table with a two-row header, long leading-zero IDs and a formula-like value. Exclude a column, export to Excel and confirm the remaining values are literal text. Test CSV, Markdown and clipboard exports.
