// Injected into Chrome's isolated world. Keep this function self-contained.
export function installReader() {
  const TABLE='table,[role="grid"],[role="table"],[role="treegrid"]'
  const ROW='tr,[role="row"]'
  const CELL='th,td,[role="columnheader"],[role="rowheader"],[role="gridcell"],[role="cell"]'
  const plain=s=>(s||'').replace(/\s+/g,' ').trim()
  const num=(s,limit=1024)=>Math.min(limit,Math.max(1,parseInt(s,10)||1))
  function visible(el) {
    if (!el || el.closest('[hidden],[aria-hidden="true" i],template,script,style,noscript')) return false
    if (!el.ownerDocument.defaultView) {
      for(let n=el;n;n=n.parentElement) {
        if(n.style.display==='none'||['hidden','collapse'].includes(n.style.visibility)||n.style.opacity==='0') return false
      }
      return true
    }
    if (getComputedStyle(el).display==='contents') return [...el.children].some(visible)
    return el.checkVisibility({opacityProperty:true,visibilityProperty:true})
  }
  function detect(doc=document) {
    const found=[]
    for(const el of doc.querySelectorAll(TABLE)) {
      if (visible(el) && el.querySelector(CELL)) found.push(el)
    }
    // Unmarked div grids must have a repeated, aligned row/column layout.
    const candidates=new Set()
    for (const el of doc.querySelectorAll('div[class*="row" i],div[class*="grid" i],div[class*="table" i]')) {
      if(el.closest(TABLE)) continue
      if (el.parentElement?.matches('div')) candidates.add(el.parentElement)
      candidates.add(el)
    }
    for (const el of candidates) {
      if(el.children.length<2 || el.querySelector(TABLE) || !visible(el)) continue
      const rows=[...el.children].filter(visible)
      const n=rows[0]?.children.length
      if(!n || n<2 || rows.length<2 || !rows.every(r=>r.tagName==='DIV' && r.children.length===n)) continue
      if(!rows.every(r=>/grid|table|row/i.test(String(r.className)) ||
        ['grid','flex','table-row'].includes(doc.defaultView?getComputedStyle(r).display:r.style.display))) continue
      if(doc.defaultView && !rows.every(r=>[...r.children].every((cell,i)=>
        Math.abs(cell.getBoundingClientRect().left-rows[0].children[i].getBoundingClientRect().left)<6))) continue
      found.push(el)
    }
    return found.sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1)
  }
  function name(el,i) {
    const labelled=(el.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>el.ownerDocument.getElementById(id)?.textContent).join(' ')
    return plain(el.caption?.innerText || el.caption?.textContent || el.getAttribute('aria-label') || plain(labelled) ||
      el.getAttribute('data-title') || (el.previousElementSibling?.matches('h1,h2,h3,h4,h5') && el.previousElementSibling.textContent) ||
      'Table '+(i+1)).slice(0,100)
  }
  function text(cell) {
    if (!cell.querySelector('table,[role=grid],[role=table],[hidden],[aria-hidden=true],script,style,[style]') && cell.ownerDocument.defaultView)
      return cell.innerText.trim()
    const pieces=[]
    function visit(n) {
      if(n.nodeType===3) pieces.push(n.data)
      if(n.nodeType!==1 || n.matches(TABLE) || !visible(n))return
      if(n.matches('br,p,div,li')) pieces.push(' ')
      n.childNodes.forEach(visit)
      if(n.matches('p,div,li')) pieces.push(' ')
    }
    cell.childNodes.forEach(visit)
    return plain(pieces.join(''))
  }
  function links(cell,base) {
    const urls=new Set()
    for(const a of cell.querySelectorAll('a[href]')) {
      if (!visible(a) || a.closest(TABLE)!==cell.closest(TABLE)) continue
      try {
        const url=new URL(a.getAttribute('href'),base)
        if(/^https?:$/.test(url.protocol) && !url.username && !url.password) urls.add(url.href)
      } catch {}
    }
    return [...urls].join(' ')
  }
  function read(el,index=0,base=document.baseURI) {
    const native=el.matches('table'),div=!el.matches(TABLE)
    const source=native?[...el.rows]:div?[...el.children]:[...el.querySelectorAll(ROW)].filter(r=>r.closest(TABLE)===el)
    const matrix=[], hiddenCols=new Set()
    let colIndex=0
    if(native) for(const col of el.querySelectorAll(':scope > colgroup > col,:scope > colgroup:empty')){
      for(let n=0;n<num(col.span);n++) {
        if(!visible(col))hiddenCols.add(colIndex)
        colIndex++
      }
    }
    let width=0,count=0,total=0,headers=0
    const shown=[]
    for (const [ri,row] of source.entries()) {
      const cells=native?[...row.cells]:div?[...row.children]:
        [...row.querySelectorAll(CELL)].filter(c=>c.closest(ROW)===row && c.closest(TABLE)===el)
      if(!cells.length)continue
      const line=matrix[ri] ||= []
      const show=visible(row)
      if(show){
        if(shown.length===headers && (row.parentElement.tagName==='THEAD' || cells.every(c=>c.matches('th,[role="columnheader"]')))) headers++
        shown.push(ri)
      }
      let col=0
      for(const c of cells) {
        if(c.hasAttribute('aria-colindex')) col=Math.max(col,num(c.getAttribute('aria-colindex'))-1)
        while(line[col]!==undefined) col++
        const span=num(c.colSpan || c.getAttribute('aria-colspan'))
        const height=c.rowSpan===0?source.length:num(c.rowSpan || c.getAttribute('aria-rowspan'),source.length)
        if(col+span>1024) throw Error('More than 1,024 columns. Choose a smaller table.')
        const display=show && visible(c) && !hiddenCols.has(col)
        const value=display?{text:text(c),url:links(c,base)}:null
        if(value) total+=value.text.length+value.url.length
        if(total>2000000) throw Error('Table text and links exceed two million characters.')
        for(let j=ri;j<Math.min(ri+height,source.length);j++) {
          if(native && source[j].parentElement!==row.parentElement) break
          const dest=matrix[j] ||= []
          for(let k=0;k<span;k++){
            if(++count>200000)throw Error('This table exceeds 200,000 cells.')
            dest[col+k]=j===ri && k===0?value:display?{text:'',url:''}:null
          }
        }
        col+=span
        width=Math.max(width,col)
      }
      if(width*shown.length>200000) throw Error('This table exceeds 200,000 cells.')
    }
    const cols=Array.from({length:width},(_,i)=>i).filter(i=>!hiddenCols.has(i) && shown.some(r=>matrix[r][i]))
    if(!cols.length || !shown.length) throw Error('There are no visible cells in this table.')
    const rows=[],urls=[]
    for (const r of shown) {
      rows.push(cols.map(c=>matrix[r][c]?.text || ''))
      urls.push(cols.map(c=>matrix[r][c]?.url || ''))
    }
    // Some pagers repeat their headings in a footer. Keep genuine totals.
    if(headers && rows.length>headers && source[shown.at(-1)].parentElement.tagName==='TFOOT' &&
      JSON.stringify(rows.at(-1))===JSON.stringify(rows[0])){
      rows.pop()
      urls.pop()
    }
    return {name:name(el,index),rows,urls,headers:headers<rows.length?headers:0,pages:1}
  }
  globalThis.gridToSheetReader={detect,read,name,visible}
}
