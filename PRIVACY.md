# Grid to Sheet privacy policy

Effective December 29, 2026 · Version 1.1.1

Grid to Sheet helps you select web tables and export them to spreadsheets and other file formats. It works on the active page when you invoke the toolbar action or its shortcut. It does not monitor browsing in the background.

## Data handled on your device

The extension reads the page hostname, table names, displayed cell text, structure and HTTP or HTTPS link destinations. The editor may include other visible tables on the same page. Link destinations can contain private query parameters, so review URLs before sharing exports. Table data stays in Chrome's in-memory session storage until the editor reads it. If the editor does not open, the handoff can remain until the browser session ends. The open editor works in memory. Reloading or closing it discards the preview.

The light or dark theme preference is stored in local storage until cleared or uninstalled. Copies and downloads are created only on request. Clipboard contents and downloaded files remain under your control. The extension does not read the clipboard or upload files.

## Optional page collection

If you choose Collect pages, the extension can request additional public HTML pages from the current origin with credentials and referrer omitted. Alternatively, it can activate the site's own Next control. In that case the site may use its usual signed-in session, update the source page and make its own network requests. The source site can observe requests as it normally would. No extracted table data is sent to the developer or to a spreadsheet service.

## Optional support

The “Buy me a coffee” link opens [Buy Me a Coffee](https://buymeacoffee.com/shresth.soni) in a separate tab only when you click it. No table content, page address or referral identifier is attached. That website handles its own visits and payments. All extension features are free.

## Limited Use

Grid to Sheet complies with the Chrome Web Store User Data Policy, including its Limited Use requirements. Data accessed through Chrome APIs is used solely to provide the user-requested table capture, editing and export features. The developer does not receive, sell, share or review table data, browsing history or usage analytics. Data is not used for advertising, profiling, credit decisions or model training.

The separate GitHub Pages demo uses example records and cannot access your Chrome tabs. GitHub handles site requests and public issue reports under its [privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

For privacy questions, use the [project issue tracker](https://github.com/shresth-soni/grid-to-sheet/issues). Leave out private URLs, personal data and confidential tables.
