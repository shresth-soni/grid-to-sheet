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
export function xlsx(rows) {
  const ns='http://schemas.openxmlformats.org/'
  const office=ns+'officeDocument/2006/relationships'
  const sheet=ns+'spreadsheetml/2006/main'
  const rel=(type,path)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+office+'/'+type+'" Target="'+path+'"/></Relationships>'
  const files={
    '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':rel('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml':'<workbook xmlns="'+sheet+'" xmlns:r="'+office+'"><sheets><sheet name="Web table" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':rel('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+sheet+'"><cols><col min="1" max="'+rows[0].length+'" width="25" customWidth="1"/></cols><sheetData>'+
      rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((s,j)=>'<c r="'+letters(j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(s)+'</t></is></c>').join('')+'</row>').join('')+
      '</sheetData></worksheet>'
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([path,data])=>[path,strToU8(data)])))
}
