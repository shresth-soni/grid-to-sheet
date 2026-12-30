# How to keep 0081734 intact when moving a web table into Excel

An order lookup can fail even when a spreadsheet looks right. A seven-digit number format can display `81734` as `0081734`, while the underlying value is still a number. For a join against a text key, check the stored value as well as its appearance.

## Check the first ID before moving the whole table

If you are pasting manually, format the destination ID column as **Text** before pasting plain text. If Excel already dropped digits, go back to the source and paste again. A missing prefix is hard to reconstruct when IDs vary in length.

With the first ID in A2, enter these in two empty cells.

| Formula | Expected result | What it checks |
| --- | --- | --- |
| `=ISTEXT(A2)` | TRUE | The cell stores text. |
| `=EXACT(A2,"0081734")` | TRUE | The characters match the original, including both zeros. |

Test a second ID of a different length if your source has one. Keep quantities in a separate column so you can convert those to numbers for arithmetic.

## Try it with a messy sample

I built Grid to Sheet and included a [sample editor you can open without installing anything](https://shresth-soni.github.io/grid-to-sheet/extension/). It uses fictional orders.

1. Open **Studio orders**. Leave all six columns selected. The first ID is `0081734`.
2. Open **Clean up**, select **Remove empty rows** and **Remove duplicate rows**, then **Apply changes**. The preview should go from 29 to 27 rows. It drops one blank row and one repeated order.
3. Select **Export** and **Excel workbook**. Download the workbook and open the Studio orders sheet. Check A2 with both formulas above.

![Order table and column selection in Grid to Sheet](assets/review.png)

**Why keep all six columns during cleanup?** The editor compares selected columns. If you keep only Product and Destination, two legitimate purchases of the same product in the same city can look identical. Keep the ID until you know which rows represent the same order.

The [workbook writer](extension/formats.mjs) stores values as inline strings, including quantities. A CSV has no column types, so reopening it can trigger conversion again. For an existing CSV, use Excel’s text/CSV import and set the ID column to Text before loading. If a conversion step has already removed the zeros, remove that step first.

[Watch the export](https://youtu.be/ONxDdGxjunU) · [Use Grid to Sheet on your own tables](https://chromewebstore.google.com/detail/obilklhfjjdcilopjpecghklfhnkaeac?utm_source=github&utm_medium=tutorial&utm_campaign=order_ids)
