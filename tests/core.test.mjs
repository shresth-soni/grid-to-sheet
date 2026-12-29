import test from 'node:test'
import assert from 'node:assert/strict'
import {letters,csv,markdown,xlsx,tsv} from '../extension/formats.mjs'
import {unzipSync,strFromU8} from '../extension/vendor/fflate.mjs'
const rows=[['Identifier','Note'],['0000045678901234567',' =A1'],['+2','red | blue'],['-5','x\ny']]
test('workbook stores IDs and formula-looking values as text',()=>{
  const files=unzipSync(xlsx(rows))
  const sheet=strFromU8(files['xl/worksheets/sheet1.xml'])
  assert.ok(sheet.includes(rows[1][0]))
  assert.equal(sheet.match(/inlineStr/g).length,8)
  assert.ok(!sheet.includes('<f>'))
  assert.equal(letters(26),'AA')
})
test('CSV and clipboard neutralize formulas and markdown escapes delimiters',()=>{
  assert.ok(csv(rows).includes("' =A1"))
  assert.ok(tsv(rows).includes("'+2"))
  assert.ok(markdown(rows).includes('red \\| blue'))
  assert.equal(tsv(rows).split('\n').length,4)
})
