# Browser checks

Use a disposable Chrome profile with no personal information.

Download **grid-to-sheet-1.0.0.zip** from [Releases](https://github.com/shresth-soni/grid-to-sheet/releases/latest) and extract it to a permanent folder. In desktop Chrome 134 or newer, open `chrome://extensions`, enable **Developer mode**, select **Load unpacked** and choose the folder containing `manifest.json`. From the source repository, select the `extension` directory. Pin the toolbar icon for easy access. Unpacked installs require manual updates.

Open an HTML table with a two-row header, long leading-zero IDs and a formula-like value. Exclude a column, export to Excel and confirm the remaining values are literal text. Test CSV, Markdown and clipboard exports.

Check that unavailable inputs produce an actionable message. Verify that the popup or tab fits a narrow window and that all primary controls respond to a keyboard. Run the sample website separately to confirm that it works without an installed extension.
