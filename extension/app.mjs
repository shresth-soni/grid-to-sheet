import {$,node,button,check,icon,status,demo,guard,incoming,download,show,close} from './ui.mjs'
import {letters,csv,tsv,markdown,workbook} from './formats.mjs'
import {createSheet,view,matrix,json,asNumber} from './sheet.mjs'

const perPage=50
let sheets=[],s,data,chosen=0,queryTimer
const count=(n,word)=>n.toLocaleString('en-US')+' '+word+(n===1?'':'s')
const system=matchMedia('(prefers-color-scheme: dark)')
function theme(dark){
  document.body.classList.add('switching')
  document.documentElement.dataset.theme=dark?'dark':'light'
  $('theme').replaceChildren(icon(dark?'sun':'moon'))
  $('theme').title=dark?'Use light theme':'Use dark theme'
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove('switching')))
}
const saved=localStorage.getItem('theme')
theme(saved?saved==='dark':system.matches)
$('theme').onclick=()=>{
  theme(document.documentElement.dataset.theme!=='dark')
  localStorage.setItem('theme',document.documentElement.dataset.theme)
}
const small=matchMedia('(max-width: 860px)')
function sidebar(on){
  $('workspace').classList.toggle('collapsed',!on)
  $('sidebarToggle').setAttribute('aria-expanded',on)
}
sidebar(!small.matches)
small.onchange=()=>sidebar(!small.matches)
$('sidebarToggle').onclick=()=>sidebar($('workspace').classList.contains('collapsed'))

function choose(i){
  clearTimeout(queryTimer)
  chosen=i
  s=sheets[i]
  $('title').textContent=s.table.name
  $('title').title=s.table.name
  $('pages').hidden=!(s.table.pages>1)
  $('pages').textContent=s.table.pages+' pages'
  $('search').value=s.query
  $('links').disabled=!s.linked.size
  $('links').title=s.linked.size?'Include adjacent URL columns for linked cells':'No web links found in these rows'
  $('tables').replaceChildren(...sheets.map((v,j)=>{
    const option=button('',()=>{choose(j);if(small.matches)sidebar(false)},'source','table-2')
    option.setAttribute('aria-current',String(i===j))
    option.title=v.table.name
    option.append(node('span',v.table.name),node('small',String(v.table.rows.length-v.table.headers)))
    return option
  }))
  drawColumns()
  render(true)
}
function drawColumns(){
  $('columns').replaceChildren(...s.labels.map((label,i)=>{
    const line=node('div',null,'column')
    const edit=button('',()=>rename(i),'plain square','pencil')
    edit.title='Rename '+label
    edit.setAttribute('aria-label',edit.title)
    const field=node('label')
    field.title=label
    field.append(check('Include '+label,s.enabled[i],on=>{
      s.enabled[i]=on
      render()
    }),node('small',letters(i)),node('span',label))
    line.append(field,edit)
    return line
  }))
}
function controls(...buttons){
  const actions=node('div',null,'actions')
  actions.append(...buttons)
  return actions
}
function field(title,input){
  const label=node('label',title,'field')
  label.append(input)
  return label
}
function option(label,on,change){
  const item=node('label',null,'choice')
  item.append(check(label,on,change),label)
  return item
}
function rename(i){
  const input=node('input')
  input.value=s.labels[i]
  input.maxLength=160
  const save=()=>{
    if(!input.value.trim())return input.focus()
    s.labels[i]=input.value.trim()
    close()
    drawColumns()
    render(true)
  }
  input.onkeydown=e=>{if(e.key==='Enter')save()}
  show('Rename column',field('Column '+letters(i),input),controls(
    button('Original name',()=>{input.value=s.original[i];input.focus()}),
    button('Save name',save,'primary')))
  input.select()
}
function toggleRows(on){
  for(const row of data.rows){
    if(on)s.excluded.delete(row.id)
    else s.excluded.add(row.id)
  }
  render(true)
}
function drawTable(preserve){
  const area=$('sheet'),left=area.scrollLeft,top=area.scrollTop
  const table=node('table')
  const head=table.createTHead().insertRow()
  const first=node('th')
  const all=check('Select all matching rows',data.selected.length===data.rows.length,toggleRows)
  all.indeterminate=data.selected.length>0 && data.selected.length<data.rows.length
  all.disabled=!data.rows.length
  first.append(all,node('span','#'))
  head.append(first)
  for(const f of data.fields){
    const th=node('th')
    const active=!f.url && s.sort?.col===f.col
    const direction=active?s.sort.dir:0
    const title=node('span',f.label)
    if(f.url)th.append(title)
    else {
      const sort=button('',()=>{
        s.sort=direction===-1?null:{col:f.col,dir:direction===1?-1:1}
        render()
        $('sheet').querySelector('[data-sort="'+f.col+'"]')?.focus({preventScroll:true})
      },'plain sort')
      sort.dataset.sort=f.col
      sort.title='Sort by '+f.label
      sort.append(title,icon(direction===1?'arrow-up':direction===-1?'arrow-down':'arrow-up-down'))
      th.setAttribute('aria-sort',direction===1?'ascending':direction===-1?'descending':'none')
      th.append(sort)
    }
    head.append(th)
  }
  const start=s.page*perPage
  const subset=data.rows.slice(start,start+perPage)
  const body=table.createTBody()
  for(const row of subset){
    const tr=body.insertRow()
    const cell=tr.insertCell()
    const selected=!s.excluded.has(row.id)
    tr.classList.toggle('excluded',!selected)
    const n=row.id-s.table.headers+1
    cell.append(check('Select row '+n,selected,on=>{
      if(on)s.excluded.delete(row.id)
      else s.excluded.add(row.id)
      tr.classList.toggle('excluded',!on)
      data.selected=data.rows.filter(r=>!s.excluded.has(r.id))
      all.checked=data.selected.length===data.rows.length
      all.indeterminate=!!data.selected.length && !all.checked
      updateCount()
    }),node('span',n))
    row.values.forEach((v,i)=>{
      const td=tr.insertCell()
      td.textContent=v
      td.title=v
      if(data.fields[i].url)td.className='url'
    })
  }
  if(!data.fields.length || !data.rows.length){
    const text=data.fields.length?'No matching rows. Try another search or clear the filter.':'Select a column in the sidebar to continue.'
    area.replaceChildren(node('p',text,'blank'))
  }else area.replaceChildren(table)
  area.scrollLeft=left
  area.scrollTop=preserve?top:0
  $('range').textContent=data.rows.length?(start+1)+'–'+(start+subset.length)+' of '+data.rows.length.toLocaleString('en-US'):'0 rows'
  $('prev').disabled=!s.page
  $('next').disabled=start+perPage>=data.rows.length
  updateCount()
}
function updateCount(){
  $('size').textContent=count(data.selected.length,'row')+' selected · '+count(data.fields.length,'column')
  $('copy').disabled=!data.selected.length || !data.fields.length
  $('export').disabled=$('copy').disabled && sheets.length===1
}
function render(preserve=false){
  if(!preserve)s.page=0
  data=view(s)
  s.page=Math.min(s.page,Math.max(0,Math.ceil(data.rows.length/perPage)-1))
  $('links').setAttribute('aria-pressed',s.links)
  $('clean').setAttribute('aria-pressed',s.empty || s.unique)
  $('filter').setAttribute('aria-pressed',!!s.filter)
  $('toggle').textContent=s.enabled.every(Boolean)?'Clear all':'Select all'
  const notes=[]
  if(s.filter)notes.push(s.labels[s.filter.col]+' '+s.filter.label.toLowerCase()+' '+s.filter.value)
  if(s.unique)notes.push(count(data.duplicate,'duplicate')+' hidden')
  if(s.empty)notes.push(count(data.empty,'empty row')+' hidden')
  $('summary').textContent=notes.join('  ·  ')
  drawTable(preserve)
}
$('toggle').onclick=()=>{s.enabled.fill(!s.enabled.every(Boolean));drawColumns();render()}
$('prev').onclick=()=>{s.page--;drawTable(false)}
$('next').onclick=()=>{s.page++;drawTable(false)}
$('search').oninput=()=>{
  clearTimeout(queryTimer)
  const run=()=>{s.query=$('search').value;render()}
  if(s.table.rows.length>3000)queryTimer=setTimeout(run,120)
  else run()
}
$('links').onclick=()=>{s.links=!s.links;render()}
$('reset').onclick=()=>{
  sheets[chosen]=createSheet(s.table)
  choose(chosen)
  status('Table edits reset.')
}
$('filter').onclick=()=>{
  const col=node('select'),op=node('select'),input=node('input')
  s.labels.forEach((label,i)=>col.add(new Option(label,i)))
  for (const [key,label] of Object.entries({has:'Contains',not:'Does not contain',is:'Equals',starts:'Starts with',gt:'Greater than',lt:'Less than',empty:'Is empty'})){
    op.add(new Option(label,key))
  }
  col.value=s.filter?.col??0
  op.value=s.filter?.op || 'has'
  input.value=s.filter?.value || ''
  const value=field('Value',input)
  op.onchange=()=>{value.hidden=op.value==='empty';input.setCustomValidity('')}
  input.oninput=()=>input.setCustomValidity('')
  op.onchange()
  const apply=()=>{
    if(!value.hidden && !input.value.trim())return input.focus()
    if(['gt','lt'].includes(op.value) && !Number.isFinite(asNumber(input.value))){
      input.setCustomValidity('Enter a number.')
      return input.reportValidity()
    }
    s.filter={col:+col.value,op:op.value,value:value.hidden?'':input.value.trim(),label:op.selectedOptions[0].text}
    close()
    render()
  }
  input.onkeydown=e=>{if(e.key==='Enter')apply()}
  show('Filter rows',field('Column',col),field('Condition',op),value,controls(
    button('Clear filter',()=>{s.filter=null;close();render()}),
    button('Apply filter',apply,'primary')))
}
$('clean').onclick=()=>{
  let empty=s.empty,unique=s.unique
  show('Clean up rows',node('p','Hide rows from the preview and export. Duplicates use the selected columns and keep the first match.'),
    option('Remove empty rows',empty,on=>empty=on),option('Remove duplicate rows',unique,on=>unique=on),
    controls(button('Cancel',close),button('Apply changes',()=>{s.empty=empty;s.unique=unique;close();render()},'primary')))
}
function flush(){
  if(s.query!==$('search').value){
    clearTimeout(queryTimer)
    s.query=$('search').value
    render()
  }
}
$('copy').onclick=guard(async()=>{
  flush()
  const rows=matrix(s,data)
  await navigator.clipboard.writeText(tsv(rows))
  status('Copied '+count(rows.length-1,'row')+' with headings.')
})
const formats={
  xlsx:['Excel workbook','file-spreadsheet','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  csv:['CSV','file-text','text/csv',csv],
  json:['JSON','file-braces','application/json',json],
  md:['Markdown','file-code','text/markdown',markdown]
}
$('export').onclick=()=>{
  flush()
  const input=node('input')
  input.value=s.table.name
  input.maxLength=90
  const formatsList=node('div',null,'formats')
  const sheetsList=node('div',null,'sheets')
  const note=node('p')
  const selected=new Set()
  const options=sheets.map((sheet,i)=>{
    const result=i===chosen?data:view(sheet)
    const n=result.fields.length?result.selected.length:0
    if(n && i===chosen)selected.add(i)
    const label=option(sheet.table.name+' · '+count(n,'row'),selected.has(i),on=>{
      if(on)selected.add(i)
      else selected.delete(i)
      update()
    })
    label.querySelector('input').disabled=!n
    return label
  })
  sheetsList.append(node('h3','Worksheets'),...options)
  let ext='xlsx'
  const save=button('Download',guard(()=>{
    const filename=input.value.trim().replace(/[\\/:*?"<>|]/g,'-') || 'Web table'
    const content=ext==='xlsx'?workbook(sheets.flatMap((sheet,i)=>selected.has(i)?[{name:sheet.table.name,rows:matrix(sheet)}]:[])):
      formats[ext][3](matrix(s,data))
    download(filename+'.'+ext,content,formats[ext][2])
    close()
    status('Prepared '+filename+'.'+ext)
  }),'primary','download')
  function update(){
    ;[...formatsList.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.ext===ext))
    sheetsList.hidden=ext!=='xlsx' || sheets.length<2
    save.disabled=ext==='xlsx'?!selected.size:$('copy').disabled
    note.textContent=ext==='xlsx'?'Each selected table gets its own sheet. Values stay as text to preserve IDs.':
      'Exports the current table with its selected rows and columns.'
    save.lastChild.textContent='Download .'+ext
  }
  for(const [key,[label,symbol]] of Object.entries(formats)){
    const b=button(label,()=>{ext=key;update()},'',symbol)
    b.dataset.ext=key
    formatsList.append(b)
  }
  update()
  show('Export tables',formatsList,field('File name',input),sheetsList,note,controls(button('Cancel',close),save))
}
function help(){
  const lines=[
    'Click the extension on a web page, then click a table. The editor includes other visible tables when they fit.',
    'For more pages, choose Collect pages in the picker. Select a table and confirm the limit. The tool follows same-site public links or advances supported Next buttons.',
    'Click a heading to sort. Use the pencil in Columns to rename it. Search and filters narrow the export. The top checkbox affects every matching row, including other preview pages.',
    'The first header rows become column names. Tables without headers get generated names. Reset restores the current table. Closing or refreshing discards the capture.',
    'Use Excel to preserve long IDs. Clipboard and CSV guard against formula-like text and may change numeric formatting.'
  ]
  const list=node('div',null,'tips')
  for(const [key,label] of [['Alt Shift G','Pick on a website'],['/','Search rows'],['Ctrl / ⌘ C','Copy table if no text selected'],['Ctrl / ⌘ Enter','Export'],['?','Show help'],['Esc','Close picker or dialog']]){
    const line=node('div')
    line.append(label,node('kbd',key))
    list.append(line)
  }
  show('Using Grid to Sheet',...lines.map(t=>node('p',t)),list)
}
$('help').onclick=$('instructions').onclick=help
document.addEventListener('keydown',e=>{
  if($('dialog').open || (e.target.type!=='checkbox' && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)))return
  if(e.key==='?')return help()
  if(!s)return
  if(e.key==='/'){e.preventDefault();$('search').focus()}
  if((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && ['KeyC','Enter'].includes(e.code)){
    if(e.code==='KeyC' && !getSelection().isCollapsed)return
    e.preventDefault()
    $(e.code==='KeyC'?'copy':'export').click()
  }
})
async function init(){
  const payload=await incoming()
  $('get').hidden=!demo
  $('mode').textContent=demo?'Interactive demo':payload?.site || 'Table editor'
  if(!payload?.tables?.length){
    $('empty').hidden=false
    $('copy').disabled=$('export').disabled=true
    $('reason').textContent=payload?.error || 'This temporary preview has expired. Click Grid to Sheet on the original website to capture it again.'
    return
  }
  $('workspace').hidden=false
  $('warning').hidden=!payload.warning
  $('warning').textContent=payload.warning || ''
  sheets=payload.tables.map(createSheet)
  $('tableCount').textContent=sheets.length
  choose(payload.focus || 0)
}
guard(init)()
