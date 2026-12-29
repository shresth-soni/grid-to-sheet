import test from 'node:test'
import assert from 'node:assert/strict'
import {createSheet,view,matrix,json} from '../extension/sheet.mjs'
import {workbook,tsv,csv} from '../extension/formats.mjs'
import {unzipSync,strFromU8} from '../extension/vendor/fflate.mjs'
const make=()=>createSheet({name:'Orders',headers:1,rows:[
  ['ID','Item','Quantity'],['001','Lamp','12'],['002','Desk','1,234'],['003','Lamp','2'],
  ['001','Lamp','12'],['','','']],urls:[[],['','https://example.org/product','']]})
test('numeric sorting, query and selection use stable source indices',()=>{
  const s=make()
  s.query='lAmP'
  s.sort={col:2,dir:1}
  s.excluded.add(1)
  assert.deepEqual(view(s).selected.map(r=>r.id),[3,4])
  s.filter={col:2,op:'gt',value:'11'}
  assert.deepEqual(view(s).selected.map(r=>r.id),[4])
  s.query=''
  assert.deepEqual(view(s).selected.map(r=>r.id),[4,2])
})
test('cleanup is reversible and scoped to selected columns, including optional URL columns',()=>{
  const s=make()
  s.unique=s.empty=true
  assert.equal(view(s).empty,1)
  assert.equal(view(s).duplicate,1)
  s.enabled=[false,true,false]
  assert.deepEqual(matrix(s),[['Item'],['Lamp'],['Desk']])
  s.links=true
  assert.deepEqual(matrix(s)[0],['Item','Item URL'])
  assert.equal(matrix(s)[1][1],'https://example.org/product')
  assert.equal(view(s).duplicate,1)
  assert.equal(s.table.rows.length,6)
})
test('JSON export handles equal labels, punctuation and reserved keys',()=>{
  const data=JSON.parse(json([['ID','ID','ID 2','__proto__'],['001','002','003','text']]))
  assert.deepEqual(Object.values(data[0]),['001','002','003','text'])
  assert.equal(data[0]['ID 2'],'002')
})
test('headerless tables keep the first row and empty selections are not exported',()=>{
  const s=createSheet({name:'X',headers:0,rows:[['1','2']]})
  assert.deepEqual(matrix(s),[['Column A','Column B'],['1','2']])
  s.enabled.fill(false)
  assert.throws(()=>matrix(s),/Select/)
})
test('multi-sheet workbook names are short, safe and unique',()=>{
  const bytes=workbook(['Orders/Today','Orders:Today','History','A'.repeat(48)].map(name=>({name,rows:[['Name'],['<link>']]})))
  const files=unzipSync(bytes)
  const xml=strFromU8(files['xl/workbook.xml'])
  assert.ok(xml.includes('Orders Today (2)'))
  assert.ok(xml.includes('History (2)'))
  assert.ok(!xml.includes('A'.repeat(32)))
  const sheet=strFromU8(files['xl/worksheets/sheet4.xml'])
  assert.ok(sheet.includes('&lt;link&gt;'))
  assert.ok(sheet.includes('<autoFilter'))
})
test('strings that look like formulas remain text through clipboard and CSV',()=>{
  for(const v of ['=SUM(A1:A9)','+3','-4','@ref','  =2']){
    assert.ok(tsv([[v]]).startsWith("'"))
    assert.ok(csv([[v]]).includes('"\''))
  }
})
test('an oversized cell fails with a useful alternate export',()=>{
  assert.throws(()=>workbook([{name:'Sheet',rows:[['x'.repeat(32768)]]}]),/Try CSV/)
})
