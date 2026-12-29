import {letters} from './formats.mjs'

export function createSheet(table){
  const {rows,urls=[],headers=0}=table
  const labels=rows[0].map((_,i)=>{
    const names=rows.slice(0,headers).map(r=>r[i].replace(/\s+/g,' ').trim()).filter(Boolean)
    return [...new Set(names)].join(' / ') || 'Column '+letters(i)
  })
  const linked=new Set()
  for(const row of urls.slice(headers)) row.forEach((v,i)=>{if(v)linked.add(i)})
  return {
    table,labels,original:[...labels],linked,
    enabled:labels.map(()=>true),excluded:new Set(),query:'',filter:null,sort:null,
    empty:false,unique:false,links:false,page:0
  }
}
const lower=value=>value.trim().toLowerCase()
export function asNumber(s){
  const plain=s.trim().replace(/^[£₹$€¥]\s*/,'')
  return /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(plain) ? Number(plain.replaceAll(',','')) : NaN
}
const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'})
function compare(a,b){
  const left=asNumber(a),right=asNumber(b)
  if(Number.isFinite(left) && Number.isFinite(right) && Math.max(Math.abs(left),Math.abs(right))<=Number.MAX_SAFE_INTEGER)return left-right
  return collator.compare(a,b)
}
export function accepts(row,filter){
  if(!filter)return true
  const a=lower(row[filter.col]||''), b=lower(filter.value)
  switch(filter.op){
    case 'is':return a===b
    case 'not':return !a.includes(b)
    case 'starts':return a.startsWith(b)
    case 'empty':return a===''
    case 'gt':return asNumber(a)>asNumber(b)
    case 'lt':return asNumber(a)<asNumber(b)
    default:return a.includes(b)
  }
}
export function view(s){
  const {table,labels,enabled,links,linked,filter,sort}=s
  const fields=[]
  labels.forEach((label,col)=>{
    if(!enabled[col])return
    fields.push({col,label,url:false})
    if(links && linked.has(col))fields.push({col,label:label+' URL',url:true})
  })
  const seen=new Set(),rows=[]
  let duplicate=0,empty=0
  const query=lower(s.query)
  for(let id=table.headers||0;id<table.rows.length;id++){
    const row=table.rows[id]
    if(!accepts(row,filter))continue
    const values=fields.map(f=>f.url?table.urls[id]?.[f.col] || '':row[f.col])
    if(query && !values.some(v=>lower(v).includes(query)))continue
    if(s.empty && values.every(v=>!v.trim())){empty++;continue}
    if(s.unique){
      const key=JSON.stringify(values.map(v=>v.trim()))
      if(seen.has(key)){duplicate++;continue}
      seen.add(key)
    }
    rows.push({id,values})
  }
  if(sort)rows.sort((a,b)=>sort.dir*compare(table.rows[a.id][sort.col],table.rows[b.id][sort.col]))
  return {fields,rows,empty,duplicate,selected:rows.filter(r=>!s.excluded.has(r.id))}
}
export function matrix(s,data=view(s)){
  if(!data.fields.length || !data.selected.length)throw Error('Select at least one row and one column in '+s.table.name+'.')
  return [data.fields.map(f=>f.label),...data.selected.map(r=>r.values)]
}
export function json(rows){
  const used=new Set()
  const keys=rows[0].map((value,i)=>{
    const base=value.trim() || 'Column '+letters(i)
    let key=base,n=1
    while(used.has(key))key=base+' '+(++n)
    used.add(key)
    return key
  })
  return JSON.stringify(rows.slice(1).map(row=>Object.fromEntries(keys.map((k,i)=>[k,row[i]]))),null,2)
}
