from playwright.sync_api import sync_playwright
from pathlib import Path
import zipfile
from PIL import Image
import io
p='/tmp/fl-import-test.epub'
buf=io.BytesIO();Image.new('RGB',(400,600),'#9b4a21').save(buf,'JPEG')
with zipfile.ZipFile(p,'w',compression=zipfile.ZIP_STORED) as z:
 z.writestr('mimetype','application/epub+zip');z.writestr('META-INF/container.xml','<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book.opf"/></rootfiles></container>')
 z.writestr('book.opf','<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Kitchen Test Import</dc:title><dc:creator>Test Author</dc:creator><dc:subject>Cooking</dc:subject><dc:date>2020</dc:date></metadata><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/><item id="c" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/></manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>')
 z.writestr('a.xhtml','<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>First recipe</h1><p>Ingredients and directions.</p><img src="cover.jpg"/></body></html>')
 z.writestr('b.xhtml','<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Second recipe</h1><p>A second section.</p></body></html>');z.writestr('cover.jpg',buf.getvalue())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);err=[];page.on('pageerror',lambda e:err.append(str(e)))
 page.goto('http://127.0.0.1:8793/home.html',wait_until='domcontentloaded');page.locator('#importChip').click(timeout=30000)
 page.locator('dialog input[type=file]').set_input_files(p)
 page.get_by_role('button',name='Add to shelf').wait_for(timeout=30000)
 assert page.locator('dialog select').input_value()=='Cooking'
 page.get_by_role('button',name='Add to shelf').click()
 page.get_by_role('button',name='Close',exact=True).wait_for()
 page.wait_for_function("document.querySelector('dialog .fl-import-status').textContent.includes('added')")
 page.get_by_role('button',name='Close',exact=True).click()
 page.wait_for_timeout(1500)
 page.goto('http://127.0.0.1:8793/home.html#search?q=Kitchen%20Test%20Import')
 page.wait_for_timeout(1000)
 print('SEARCH',page.locator('#results').inner_text()[:400])
 page.locator('#results .q-row').filter(has_text='Kitchen Test Import').locator('.fav-open').click(timeout=10000)
 page.get_by_role('link',name='Read now').click(timeout=10000)
 page.wait_for_function("document.querySelector('.cb-pages')?.textContent.includes('First recipe')",timeout=20000)
 print('reader',page.url,page.locator('.cb-pages').inner_text()[:100])
 assert page.locator('.cb-pages img').count()==1
 page.screenshot(path='/tmp/fl-import-reader.png')
 print('errors',err)
 assert not err,err
 b.close()
