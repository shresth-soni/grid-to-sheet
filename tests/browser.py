"""Exercise the packaged action and picker with Chrome for Testing 149+.

Run python tests/browser.py [--live] [--screenshots] [--zip path].
Uses a disposable profile. External pages are only opened with --live.
"""
import argparse
import io
import json
import os
import tempfile
import threading
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
args = argparse.ArgumentParser()
args.add_argument('--live', action='store_true')
args.add_argument('--screenshots', action='store_true')
args.add_argument('--zip', type=Path)
opts = args.parse_args()
fixture = """<!doctype html><meta charset="utf-8">
<style>body{padding:65px}td,th{border:1px solid #ddd;padding:10px}.hide{display:none}
.row{display:grid;grid-template-columns:150px 120px}.row div{padding:8px}</style>
<table><caption>Orders</caption><thead><tr><th>ID</th><th class="hide">Private</th>
<th>Item</th><th>Amount</th><th>Formula</th></tr></thead>
<tbody><tr class="hide"><td>hidden-record</td></tr>
<tr><td>000023456789012345</td><td class="hide">hidden</td><td><a href="/lamp">Lamp</a></td><td>90</td><td>=1+1</td></tr>
<tr><td>00003</td><td hidden>hidden</td><td>Desk</td><td>120</td><td>ok</td></tr>
<tr><td>00003</td><td hidden>hidden</td><td>Desk</td><td>120</td><td>ok</td></tr>
<tr><td></td><td hidden></td><td></td><td></td><td></td></tr></tbody></table>
<div role="grid" aria-label="Contacts">
 <div role="row"><span role="columnheader">Name</span><span role="columnheader">City</span></div>
 <div role="row" aria-hidden="true"><span role="gridcell">Hidden</span><span role="gridcell">Rome</span></div>
 <div role="row"><span role="gridcell">Anya</span><span role="gridcell">Pune</span></div>
</div>
<div class="inventory-grid"><div class="row"><div>Box</div><div>15</div></div><div class="row"><div>Bag</div><div>30</div></div></div>
<table><caption>Grouped</caption><thead><tr><th rowspan="2">Order</th><th colspan="2">Location</th></tr>
<tr><th>City</th><th>Country</th></tr></thead><tbody><tr><td>001</td><td>Berlin</td><td>DE</td></tr></tbody></table>
"""

class Fixture(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(fixture.encode())
    def log_message(self,*args):pass

def picker_button(page,label):
    # Chrome's isolated picker uses a closed shadow root. Click its actual button by its visual box.
    session=browser.new_cdp_session(page)
    def find(n):
        if n['nodeName']=='BUTTON' and any(c['nodeValue']==label for c in n.get('children',[])):
            return n
        for c in n.get('children',[])+n.get('shadowRoots',[]):
            r=find(c)
            if r:return r
    try:
        doc=session.send('DOM.getDocument',{'depth':-1,'pierce':True})['root']
        host=next(n for n in doc['children'] if n['nodeName']=='HTML')['children'][-1]
        btn=find(host)
        if not btn:
            raise AssertionError('Missing picker button '+label+' '+str(host)[-1000:])
        quad=session.send('DOM.getBoxModel',{'nodeId':btn['nodeId']})['model']['content']
        page.mouse.click((quad[0]+quad[4])/2,(quad[1]+quad[5])/2)
    finally:session.detach()

def capture(url,selector,pages=False):
    page=browser.new_page()
    response=page.goto(url,wait_until='domcontentloaded',timeout=35000)
    assert response.ok,(response.status,url)
    target=page.locator(selector).first
    target.wait_for(state='visible',timeout=12000)
    page.wait_for_timeout(900)
    page.bring_to_front()
    tids=cdp.send('Target.getTargets',{'filter':[{'type':'tab'}]})['targetInfos']
    tid=next(t['targetId'] for t in tids if t['url']==page.url)
    cdp.send('Extensions.triggerAction',{'id':ext_id,'targetId':tid})
    page.wait_for_selector('html > div:last-child',state='attached',timeout=7000)
    if pages:
        picker_button(page,'Collect pages')
    with browser.expect_page(timeout=30000) as newtab:
        target.click(timeout=8000)
        if pages:
            picker_button(page,'Collect')
    editor=newtab.value
    editor.set_default_timeout(6500)
    expect(editor.locator('#workspace')).to_be_visible()
    assert editor.url.startswith('chrome-extension://'+ext_id)
    page.close()
    print(url,editor.locator('#title').inner_text(),editor.locator('#size').inner_text(),editor.locator('#warning').inner_text(),flush=True)
    return editor

def export(editor,kind='xlsx',all_sheets=False):
    editor.click('#export')
    editor.click('[data-ext="'+kind+'"]')
    if all_sheets:
        for el in editor.locator('.sheets input').all():el.check()
    with editor.expect_download(timeout=9000) as download:
        editor.click('#dialog .primary')
    f=download.value
    assert f.suggested_filename.endswith('.'+kind)
    data=f.path().read_bytes()
    if kind=='xlsx':
        return load_workbook(io.BytesIO(data))
    return data.decode('utf-8-sig')

def local():
    server=ThreadingHTTPServer(('127.0.0.1',0),Fixture)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    uri='http://127.0.0.1:'+str(server.server_port)
    page=capture(uri,'table td:visible')
    target='https://buymeacoffee.com/shresth.soni'
    support=page.locator('a.support')
    expect(support).to_have_attribute('href',target)
    expect(support).to_be_in_viewport()
    # Verify the outgoing request without contacting the payment site.
    browser.route(target,lambda r:r.fulfill(content_type='text/html',body='Support'))
    with browser.expect_page() as opened:
        support.click()
    tab=opened.value
    expect(tab).to_have_url(target)
    assert tab.evaluate("window.opener===null && !document.referrer")
    tab.close()
    browser.unroute(target)
    expect(page.locator('#tableCount')).to_have_text('4')
    expect(page.locator('#size')).to_have_text('4 rows selected · 4 columns')
    page.click('#links')
    page.click('#clean')
    for box in page.locator('#dialog input').all(): box.check()
    page.click('#dialog .primary')
    expect(page.locator('#size')).to_have_text('2 rows selected · 5 columns')
    page.locator('#columns button').first.click()
    page.fill('#dialog input','Order code')
    page.press('#dialog input','Enter')
    page.get_by_title('Sort by Amount',exact=True).click()
    page.get_by_title('Sort by Amount',exact=True).click()
    page.locator('tbody input').first.uncheck()
    page.click('#copy')
    expect(page.locator('#status')).to_contain_text('Copied 1 row')
    result=json.loads(export(page,'json'))
    assert len(result)==1 and result[0]['Order code']=='000023456789012345'
    assert result[0]['Item URL']==uri+'/lamp'
    assert "'=1+1" in export(page,'csv')
    assert '| Order code |' in export(page,'md')
    book=export(page,all_sheets=True)
    assert len(book.sheetnames)==4
    primary=book.active
    assert primary['A2'].value=='000023456789012345' and primary['E2'].data_type=='s'
    assert primary.freeze_panes=='A2' and primary.max_row==2
    assert book['Contacts']['A2'].value=='Anya' and book['Contacts'].max_row==2
    assert book['Grouped']['B2'].value=='Berlin'
    assert book.worksheets[2]['A2'].value=='Box'
    assert 'hidden' not in str(list(primary.values))
    page.click('#reset')
    page.press('body','/')
    page.fill('#search','Desk')
    expect(page.locator('tbody tr')).to_have_count(2)
    page.fill('#search','')
    page.click('#filter')
    page.locator('#dialog select').first.select_option('2')
    page.locator('#dialog select').last.select_option('gt')
    page.fill('#dialog input','100')
    page.click('#dialog .primary')
    assert export(page).active.max_row==3
    page.locator('#columns input').first.uncheck()
    assert 'ID' not in json.loads(export(page,'json'))[0]
    page.click('#theme')
    page.set_viewport_size({'width':375,'height':760})
    page.click('#sidebarToggle')
    expect(support).to_be_in_viewport()
    assert page.evaluate('document.body.scrollWidth<=window.innerWidth')
    page.close()
    server.shutdown()
    print('Editor, clipboard, hidden cells, DIVs, ARIA, headers and all formats passed.',flush=True)

def live():
    cases=[
        ('https://www.w3schools.com/html/html_tables.asp','#customers td',False,'Alfreds Futterkiste',7),
        ('https://www.w3.org/WAI/ARIA/apg/patterns/grid/examples/data-grids/','[role=grid] [role=gridcell], [role=grid] td',False,'01-Jan-16',7),
        ('https://datatables.net/examples/basic_init/zero_configuration.html','#example tbody td',True,'Airi Satou',51),
        ('https://www.scrapethissite.com/pages/forms/','tr.team td',True,'Boston Bruins',126),
        ('https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population','table.wikitable tbody td',False,'World',None)]
    failed=[]
    for url,selector,pages,needle,n in cases:
        try:
            ed=capture(url,selector,pages)
            book=export(ed)
            sheet=book.active
            assert needle in str(list(sheet.values)[1]),str(list(sheet.values)[:2])[:250]
            if n:assert sheet.max_row==n,(sheet.max_row,n)
            if pages:
                expect(ed.locator('#pages')).to_have_text('5 pages')
                assert len({row for row in list(sheet.values)[1:]})==n-1
            if not n:
                assert sheet.max_row>180
                ed.click('#next')
                ed.click('#links')
                assert 'https://' in export(ed,'csv')
            print('Verified workbook',sheet.title,sheet.max_row,sheet.max_column,flush=True)
            ed.close()
        except Exception as exc:
            failed.append(url)
            print('FAIL',url,repr(exc)[:1000],flush=True)
    assert not failed,failed

def screens():
    page=browser.new_page()
    page.goto('chrome-extension://'+ext_id+'/index.html')
    page.evaluate("""async()=>{localStorage.setItem('theme','light');const {sample}=await import('./sample.mjs');await chrome.storage.session.set({demo:{...sample(),site:'Sample data'}})}""")
    page.goto(page.url+'#demo')
    page.reload()
    page.wait_for_selector('tbody')
    def take(name):
        page.mouse.move(1,1)
        page.wait_for_timeout(450)
        page.screenshot(path=root/'assets'/f'{name}.png')
    take('review')
    page.click('#export')
    page.locator('.sheets input').nth(1).check()
    take('export')
    page.click('#close')
    page.click('#theme')
    page.click('#clean')
    for box in page.locator('#dialog input').all():box.check()
    page.click('#dialog .primary')
    take('dark')
    page.close()

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp,sync_playwright() as p:
    ext=root/'extension'
    if opts.zip:
        ext=Path(tmp)/'extension'
        with zipfile.ZipFile(opts.zip) as z:z.extractall(ext)
        for f in (root/'extension').rglob('*'):
            if f.is_file():assert (ext/f.relative_to(root/'extension')).read_bytes()==f.read_bytes()
    browser=p.chromium.launch_persistent_context(str(Path(tmp)/'profile'),executable_path=os.environ.get('TEST_CHROME'),headless=True,channel='chromium',viewport={'width':1280,'height':800},args=[f'--disable-extensions-except={ext}',f'--load-extension={ext}','--enable-unsafe-extension-debugging'])
    worker=(browser.service_workers or [browser.wait_for_event('serviceworker',timeout=7000)])[0]
    ext_id=worker.url.split('/')[2]
    cdp=browser.browser.new_browser_cdp_session()
    errors=[]
    browser.on('weberror',lambda err:errors.append(str(err.error)) if err.page and err.page.url.startswith('chrome-extension:') else None)
    try:
        local()
        if opts.screenshots:screens()
        if opts.live:live()
        assert not errors,errors
    finally:
        browser.close()
