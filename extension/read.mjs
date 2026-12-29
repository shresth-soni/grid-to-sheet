// This function is injected on a user click and must be self-contained.
export function readTables() {
  const tables=[]
  let total=0,occupied=0
  for (const table of document.querySelectorAll('table')) {
    if (!table.getClientRects().length || !table.rows.length) continue
    const rows=[]
    let width=0
    for (const row of table.rows) {
      const i=row.rowIndex
      const cells=rows[i] ||= []
      let col=0
      for (const cell of row.cells) {
        while (cells[col]!==undefined) col++
        const value=cell.innerText.trim()
        const h=cell.rowSpan || (table.rows.length-i)
        const w=cell.colSpan
        if (col+w>1024 || (total+=value.length)>2000000) return {error:'Table is too large. Try a smaller page.'}
        for (let r=i;r<Math.min(i+h,table.rows.length);r++) {
          if (table.rows[r].parentElement!==row.parentElement) break
          if ((occupied+=w)>200000) return {error:'This page exceeds the 200,000 cell limit.'}
          const dest=rows[r] ||= []
          for (let c=0;c<w;c++) dest[col+c]=r===i && !c?value:''
        }
        col+=w
        width=Math.max(width,col,cells.length)
        if (width*rows.length>200000) return {error:'This table exceeds the 200,000 cell limit.'}
      }
    }
    if (width && rows.length) {
      tables.push({name:table.caption?.innerText || table.getAttribute('aria-label') || 'Table '+(tables.length+1),
        rows:rows.map(row=>Array.from({length:width},(_,i)=>row[i]??''))})
    }
  }
  return {tables}
}
