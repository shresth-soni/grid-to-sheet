import {zipSync,strToU8} from './vendor/fflate.mjs'
export function letters(index) {
  let out=''
  for (let i=index+1;i;i=Math.floor((i-1)/26)) out=String.fromCharCode(65+(i-1)%26)+out
  return out
}
function safe(value) {
  return /^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(value) ? "'"+value : value
}
export function csv(rows) {
  return '\ufeff'+rows.map(row=>row.map(s=>'"'+safe(s).replaceAll('"','""')+'"').join(',')).join('\r\n')
}
export function tsv(rows) {
  return rows.map(row=>row.map(s=>safe(s.replace(/[\t\r\n]+/g,' '))).join('\t')).join('\n')
}
export function markdown(rows) {
  const fmt=r=>'| '+r.map(v=>v.replaceAll('\\','\\\\').replaceAll('|','\\|').replace(/\r?\n/g,'<br>')).join(' | ')+' |'
  return [fmt(rows[0]),fmt(rows[0].map(()=>'---')),...rows.slice(1).map(fmt)].join('\n')
}
function xml(s) {
  if (s.length>32767) throw Error('A cell exceeds the Excel limit of 32,767 characters. Try CSV.')
  return s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'')
    .replace(/_x([a-f\d]{4})_/ig,'_x005F_x$1_').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}

function worksheetName(value,used){
  const base=value.replace(/[\\/?*:[\]\x00-\x1f]/g,' ').trim().replace(/^'+|'+$/g,'') || 'Sheet'
  let id=1, name
  do {
    const suffix=id===1?'':' ('+id+')'
    name=base.slice(0,31-suffix.length).replace(/[\uD800-\uDBFF]$/,'').replace(/'+$/,'')+suffix
    id++
  }while(used.has(name.toLowerCase()) || name.toLowerCase()==='history')
  used.add(name.toLowerCase())
  return xml(name)
}
export function workbook(sheets){
  if(!sheets.length)throw Error('Choose at least one sheet.')
  const ns='http://schemas.openxmlformats.org/'
  const office=ns+'officeDocument/2006/relationships'
  const sheet=ns+'spreadsheetml/2006/main'
  const rels=content=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+content+'</Relationships>'
  const rel=(type,path,id)=>'<Relationship Id="rId'+id+'" Type="'+office+'/'+type+'" Target="'+path+'"/>'
  const override=(p,t)=>'<Override PartName="/xl/'+p+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+t+'+xml"/>'
  const used=new Set(),files={}
  let types=override('workbook.xml','sheet.main')+override('styles.xml','styles')
  let entries='',links=rel('styles','styles.xml',sheets.length+1)
  sheets.forEach(({name,rows},idx)=>{
    const id=idx+1,path='worksheets/sheet'+id+'.xml'
    types+=override(path,'worksheet')
    entries+='<sheet name="'+worksheetName(name,used)+'" sheetId="'+id+'" r:id="rId'+id+'"/>'
    links+=rel('worksheet',path,id)
    const columns=rows[0].map((_,col)=>{
      const width=Math.max(12,Math.min(56,Math.max(...rows.slice(0,120).map(r=>r[col].length))+5))
      return '<col min="'+(col+1)+'" max="'+(col+1)+'" width="'+width+'" customWidth="1"/>'
    }).join('')
    const data=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((s,j)=>
      '<c r="'+letters(j)+(i+1)+'" s="'+(i===0?1:0)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(s)+'</t></is></c>').join('')+'</row>').join('')
    const end=letters(rows[0].length-1)+rows.length
    files['xl/'+path]=strToU8('<worksheet xmlns="'+sheet+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+columns+'</cols><sheetData>'+data+'</sheetData><autoFilter ref="A1:'+end+'"/></worksheet>')
  })
  files['[Content_Types].xml']=strToU8('<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+types+'</Types>')
  files['_rels/.rels']=strToU8(rels(rel('officeDocument','xl/workbook.xml',1)))
  files['xl/workbook.xml']=strToU8('<workbook xmlns="'+sheet+'" xmlns:r="'+office+'"><sheets>'+entries+'</sheets></workbook>')
  files['xl/_rels/workbook.xml.rels']=strToU8(rels(links))
  files['xl/styles.xml']=strToU8('<styleSheet xmlns="'+sheet+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF09624E"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf xfId="0" numFmtId="49" fontId="0" fillId="0" borderId="0"/><xf xfId="0" numFmtId="49" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>')
  return zipSync(files)
}
export function xlsx(rows){return workbook([{name:'Web table',rows}])}
