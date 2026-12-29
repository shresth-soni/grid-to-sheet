import {$,demo,incoming,node,guard,download,status} from './ui.mjs'
import {letters,csv,tsv,markdown,xlsx} from './formats.mjs'
const sample=[{name:'Orders · April',rows:[
  ['Order ID','Product','Quantity','Country','Total'],
  ['000231499083000163','Desk lamp','2','India','₹3,600'],
  ['000231499083000164','Sketchbook','14','India','₹4,200'],
  ['000231499083000165','Oak tray','4','India','₹2,140'],
  ['000231499083000166','Plant pot','6','India','₹1,200'],
  ['000231499083000167','Desk mat','1','India','₹925']]},
  {name:'Warehouse',rows:[['Location','In stock'],['Delhi','260'],['Pune','420']]}]
const buttons=['copy','excel','csv','md']
let rows=[],checked=[]
function update() {
  const n=checked.filter(Boolean).length
  $('size').textContent=rows.length+' rows · '+n+' of '+checked.length+' columns'
  buttons.forEach(k=>$(k).disabled=!n)
  $('toggle').textContent=n===checked.length?'Clear columns':'Select all'
  $('sheet').querySelectorAll('tr').forEach(row=>checked.forEach((on,i)=>{
    row.cells[i+1].classList.toggle('skip',!on)
  }))
}
function draw() {
  const table=node('table')
  const header=table.createTHead().insertRow()
  header.append(node('th','#'))
  checked.forEach((on,i)=>{
    const th=node('th'),label=node('label',null,'check'),box=node('input')
    box.type='checkbox'
    box.checked=on
    box.onchange=()=>{checked[i]=box.checked;update()}
    box.setAttribute('aria-label','Column '+letters(i)+' '+rows[0][i])
    label.append(box,letters(i))
    th.append(label)
    header.append(th)
  })
  const body=table.createTBody()
  rows.slice(0,100).forEach((row,i)=>{
    const tr=body.insertRow()
    tr.insertCell().textContent=i+1
    row.forEach(v=>tr.insertCell().textContent=v)
  })
  $('sheet').replaceChildren(table)
  update()
}
const chosen=()=>rows.map(row=>row.filter((_,i)=>checked[i]))
$('copy').onclick=guard(async()=>{
  await navigator.clipboard.writeText(tsv(chosen()))
  status('Copied '+rows.length+' rows. Paste into Excel or Google Sheets.')
})
for (const [id,ext,fn,type] of [['excel','xlsx',xlsx,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['csv','csv',csv,'text/csv'],['md','md',markdown,'text/markdown']]) {
  $(id).onclick=guard(()=>download('web-table.'+ext,fn(chosen()),type))
}
$('toggle').onclick=()=>{checked.fill(!checked.every(Boolean));draw()}
guard(async()=>{
  const data=demo?{tables:sample}:await incoming()
  if (!data?.tables?.length) {
    $('sheet').append(node('p',data?.error || 'No HTML tables found. Click Grid to Sheet on a page with a table.','empty'))
    buttons.concat('toggle','source').forEach(k=>$(k).disabled=true)
    return
  }
  const select=$('source')
  data.tables.forEach((t,i)=>select.add(new Option(t.name.slice(0,85),i)))
  select.onchange=()=>{
    status()
    rows=data.tables[select.value].rows
    checked=rows[0].map(()=>true)
    draw()
  }
  select.onchange()
})()
