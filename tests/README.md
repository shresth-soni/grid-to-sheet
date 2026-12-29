# Grid to Sheet 1.1.1 checks

Run from the repository root. Unit tests use Node 22 or newer. Browser checks use Python 3.11+, Playwright and openpyxl with Chrome for Testing 149 or newer. Set TEST_CHROME to the executable path if it is outside the default Playwright installation.

```sh
node --test
python -m pip install playwright openpyxl
python -m playwright install chromium
python tests/package.py ..
python tests/browser.py --zip ../grid-to-sheet-1.1.1.zip
python tests/browser.py --zip ../grid-to-sheet-1.1.1.zip --live
```

The browser suite uses an isolated profile and Chrome DevTools Protocol Extensions.triggerAction to exercise the actual packaged toolbar action. It tests local HTML, ARIA and DIV grids, hidden cells and rows, grouped headers, column and row controls, filters, sorting, duplicate removal, link extraction, the clipboard action, and downloaded workbooks and text formats. Pass --screenshots to regenerate the three listing screenshots from fictional data.

The optional live run visits public pages and downloads Excel files to a disposable test directory. The following checks passed on December 29, 2026 in Chrome for Testing 149. Counts exclude the exported header. Sites can change.

| Website | Data rows | Result |
|---|---:|---|
| [W3Schools](https://www.w3schools.com/html/html_tables.asp) | 6 | HTML table and company name verified |
| [W3C APG](https://www.w3.org/WAI/ARIA/apg/patterns/grid/examples/data-grids/) | 6 | Transaction grid and first date verified |
| [DataTables](https://datatables.net/examples/basic_init/zero_configuration.html) | 50 | Five in-page updates collected with unique rows |
| [Scrape This Site](https://www.scrapethissite.com/pages/forms/) | 125 | Five public pages collected with unique rows |
| [Wikipedia](https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population) | 240 | Large table opened, preview paged and link addresses exported |

Excel workbooks are opened with openpyxl to inspect the structure and cells. These checks do not exercise the desktop Excel app or a signed-in Google Sheets account. The tested browser version is newer than the declared minimum.
