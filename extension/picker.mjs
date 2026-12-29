// Only runs after the user invokes the action. All UI lives in a closed shadow root.
export function pickTables(){
  globalThis.stopGridPicker?.()
  const {detect,read,name,visible}=globalThis.gridToSheetReader
  const tables=detect()
  const host=document.createElement('div')
  const shadow=host.attachShadow({mode:'closed'})
  const css=document.createElement('style')
  css.textContent=':host{all:initial}*{box-sizing:border-box}aside{position:fixed;display:flex;align-items:center;flex-wrap:wrap;gap:9px;bottom:20px;left:50%;transform:translateX(-50%);width:max-content;max-width:95vw;background:#152d29;color:white;padding:13px 15px;border-radius:14px;box-shadow:0 6px 30px #10271e50;font:14px/1.45 system-ui;z-index:2147483647}b{color:#94edca;padding-right:7px}span{max-width:420px}button,select{border:0;border-radius:8px;background:#315048;color:white;font:600 14px system-ui;padding:9px 12px;cursor:pointer}button:first-of-type{background:#a5f3cf;color:#103829}button:hover{filter:brightness(1.15)}button:active{transform:scale(.97)}section{outline:3px solid #129769;position:fixed;z-index:2147483646;background:#13ba7a12;pointer-events:none;border-radius:3px}'
  const bar=document.createElement('aside'),frame=document.createElement('section')
  frame.hidden=true
  shadow.append(css,frame,bar)
  document.documentElement.append(host)
  let hovered,mode='pick',finished=false,controller
  const listeners=new AbortController()
  function cleanup(){
    finished=true
    controller?.abort()
    listeners.abort()
    host.remove()
    delete globalThis.stopGridPicker
  }
  globalThis.stopGridPicker=cleanup
  function show(message,...options) {
    const logo=document.createElement('b'),label=document.createElement('span')
    logo.textContent='Grid to Sheet'
    label.textContent=message
    frame.hidden=true
    bar.replaceChildren(logo,label)
    for(const choice of options){
      if(choice instanceof Element){bar.append(choice);continue}
      const b=document.createElement('button')
      b.textContent=choice[0]
      b.onclick=choice[1]
      bar.append(b)
    }
    const close=document.createElement('button')
    close.textContent='Close'
    close.onclick=cleanup
    bar.append(close)
  }
  async function preview(items,focus=0,warning=''){
    if(finished)return
    mode='opening'
    show('Opening preview…')
    try {
      const ok=await chrome.runtime.sendMessage({type:'preview',data:{tables:items,focus,warning,site:location.hostname}})
      if(ok) return cleanup()
    } catch {}
    show('Could not open the preview. Try a smaller table or reload the page.')
  }
  function capture(target){
    mode='loading'
    const items=[],errors=[]
    let cells=0,chars=0
    const order=target?[target,...tables.filter(t=>t!==target)]:tables
    for(const table of order){
      try {
        const item=read(table,tables.indexOf(table))
        const size=item.rows.length*item.rows[0].length
        const length=JSON.stringify(item).length
        if(cells+size>200000 || chars+length>3500000){
          if(table===target) throw Error('Selected table is too large.')
          errors.push('Other tables exceeded the capture limit.')
          break
        }
        cells+=size
        chars+=length
        items.push(item)
      } catch(e) {
        if(table===target) return show(e.message,['Back',initial])
        errors.push(e.message)
      }
    }
    if(!items.length) return show(errors[0] || 'No visible cells found.',['Back',initial])
    preview(items,0,errors.length?'Skipped some tables. '+errors[0]:'')
  }
  function initial(){
    mode='pick'
    if (!tables.length) return show('No visible tables detected. Load the data, then try again.')
    show('Click a table to open it · '+tables.length+' found',['Open all',()=>capture()],['Collect pages',()=>{
      mode='paginate'
      show('Click the table you want to follow across pages.',['Back',initial])
    }])
  }
  function nextControl(doc,table){
    let container=table.parentElement
    while(container){
      const base=doc===document?location.href:doc.baseURI
      const pagers=container.querySelectorAll('.pagination')
      if(pagers.length===1){
        const numbered=[...pagers[0].querySelectorAll('a[href]')].filter(a=>/^\d+$/.test(a.textContent.trim()) && visible(a))
        const here=new URL(base)
        for(const param of ['page_num','page','p']){
          const index=Number(here.searchParams.get(param)||1)
          const link=numbered.find(a=>Number(a.textContent)===index+1)
          if(!link)continue
          const url=new URL(link.getAttribute('href'),base)
          if(url.origin===location.origin && url.pathname===here.pathname && !url.username && !url.password &&
            url.searchParams.get(param)===String(index+1)) return {url:url.href}
        }
      }
      const possible=container.querySelectorAll('a[rel~="next"],.pagination a,.pagination button,.dt-paging-button.next,.paginate_button.next,button[aria-label*="next" i],a[aria-label*="next" i],a.next,button.next,nav a,nav button')
      const candidates=[...possible].filter(n=>!table.contains(n) && visible(n) &&
        (n.matches('a[rel~="next"],.dt-paging-button.next,.paginate_button.next') ||
        /^(next( page)?|go to next page|›|»|→|>)$/i.test((n.getAttribute('aria-label')||n.textContent).trim())))
      if(candidates.length) {
        if(candidates.length>1) throw Error('Multiple Next controls found. Choose a page with one clear pager.')
        const el=candidates[0]
        if(el.matches(':disabled,.disabled,[aria-disabled=true]') || el.closest('li.disabled'))return null
        if (el.matches('a[href]') && !el.getAttribute('href').startsWith('#')) {
          const url=new URL(el.getAttribute('href'),doc===document?location.href:doc.baseURI)
          if(url.origin!==location.origin || !/^https?:$/.test(url.protocol) || url.username || url.password) throw Error('Next must point to the same site.')
          return {url:url.href}
        }
        if(doc!==document || el.matches('button[type=submit],form button:not([type])'))return null
        return {el}
      }
      container=container.parentElement
    }
    return null
  }
  const delay=ms=>new Promise(done=>setTimeout(done,ms))
  async function nextPage(next,index,previous){
    if(next.url){
      const response=await fetch(next.url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
      if(!response.ok || !response.headers.get('content-type')?.includes('text/html'))throw Error('Next page did not return HTML.')
      const reader=response.body.getReader(),decoder=new TextDecoder()
      let html='',size=0
      while(true){
        const chunk=await reader.read()
        if(chunk.done)break
        if((size+=chunk.value.length)>4000000){await reader.cancel();throw Error('Next page exceeds 4 MB.')}
        html+=decoder.decode(chunk.value,{stream:true})
      }
      // Parse inside an inert template, never attach the fetched markup to the page.
      const template=document.createElement('template')
      template.innerHTML=html+decoder.decode()
      const doc=document.implementation.createHTMLDocument()
      const base=doc.createElement('base')
      base.href=next.url
      doc.head.append(base)
      doc.body.append(template.content)
      const table=detect(doc)[index]
      if(!table)throw Error('Matching table was unavailable on the next page.')
      return {doc,table,item:read(table,index,next.url)}
    }
    next.el.click()
    let last=''
    for(let i=0;i<24;i++){
      await delay(250)
      if(controller.signal.aborted)throw Error('Stopped.')
      const table=detect()[index]
      if(!table)continue
      const item=read(table,index),signature=JSON.stringify(item.rows)
      if(signature!==previous && signature===last)return {doc:document,table,item}
      last=signature
    }
    throw Error('Next page did not load or repeated the previous rows.')
  }
  async function collect(table,max){
    controller=new AbortController()
    const index=tables.indexOf(table)
    const all=read(table,index)
    let signature=JSON.stringify(all.rows),reason=''
    const seen=new Set([signature]),visited=new Set([location.href])
    let doc=document
    const stopped=()=>finished || controller.signal.aborted
    try{
      while(all.pages<max && !stopped()){
        const next=nextControl(doc,table)
        if(!next)break
        if(next.url && visited.has(next.url))throw Error('The Next link repeated.')
        if(next.url)visited.add(next.url)
        show('Collected '+all.pages+' of up to '+max+' pages…',['Stop and preview',()=>controller.abort()])
        await delay(850)
        if(stopped())break
        const page=await nextPage(next,index,signature)
        if(stopped())break
        const item=page.item
        signature=JSON.stringify(item.rows)
        if(seen.has(signature))throw Error('A repeated page was skipped.')
        if(item.rows[0].length!==all.rows[0].length || item.headers!==all.headers ||
          JSON.stringify(all.rows.slice(0,all.headers))!==JSON.stringify(item.rows.slice(0,item.headers)))throw Error('Columns changed on the next page.')
        if((all.rows.length+item.rows.length)*all.rows[0].length>200000 || JSON.stringify(all).length+JSON.stringify(item).length>3400000)
          throw Error('Capture limit reached.')
        seen.add(signature)
        all.rows=all.rows.concat(item.rows.slice(item.headers))
        all.urls=all.urls.concat(item.urls.slice(item.headers))
        all.pages++
        doc=page.doc
        table=page.table
      }
    } catch(e){reason=e.message}
    if(finished)return
    if(controller.signal.aborted)reason='Collection stopped by you.'
    if(!reason && all.pages===max)reason='Reached your page limit.'
    preview([all],0,reason?'Collected '+all.pages+' page(s). '+reason:'')
  }
  function confirmPages(table){
    mode='confirm'
    try{
      const next=nextControl(document,table)
      if(!next)throw Error('No supported Next button found. You can still capture this page.')
      const max=document.createElement('select')
      max.setAttribute('aria-label','Page limit')
      for(const n of [2,3,5,10,20])max.add(new Option(n+' pages',n,false,n===5))
      show('Include this page and '+(next.url?'follow public Next links on this site.':'click Next on this tab. The page will advance.'),
        max,['Collect',()=>{mode='running';collect(table,Number(max.value)).catch(e=>show(e.message,['Back',initial]))}],['Back',initial])
    }catch(e){show(e.message,['Open this page',()=>capture(table)],['Back',initial])}
  }
  function locate(e){
    if(e.target===host || !['pick','paginate'].includes(mode))return null
    return e.composedPath().find(n=>tables.includes(n))
  }
  function highlight(){
    if(!hovered || !['pick','paginate'].includes(mode)){frame.hidden=true;return}
    const r=hovered.getBoundingClientRect()
    frame.hidden=false
    Object.assign(frame.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
  }
  const options={capture:true,signal:listeners.signal}
  document.addEventListener('pointerover',e=>{hovered=locate(e);highlight()},options)
  window.addEventListener('scroll',highlight,options)
  window.addEventListener('resize',highlight,options)
  document.addEventListener('click',e=>{
    const table=locate(e)
    if(!table)return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(mode==='paginate')confirmPages(table)
    else capture(table)
  },options)
  document.addEventListener('keydown',e=>{if(e.key==='Escape')cleanup()},options)
  initial()
}
