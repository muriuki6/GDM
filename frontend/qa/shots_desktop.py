import sys; sys.path.insert(0,'/home/claude/gdm/frontend/qa')
from shots_lib import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br = p.chromium.launch()
    def page(size, tok=None):
        ctx = br.new_context(viewport={'width':size[0],'height':size[1]}); photos(ctx)
        if tok: ctx.add_init_script(f"localStorage.setItem('gdm_token','{tok}')")
        pg = ctx.new_page(); pg.errors=[]; pg.on('pageerror', lambda e: pg.errors.append(str(e))); return pg
    pg = page((1440,900)); pg.goto(BASE); pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT+'d1-home-hero.png'); pg.screenshot(path=OUT+'d2-home-full.png', full_page=True)
    pa = page((1440,900), amina); pa.goto(BASE); pa.wait_for_timeout(1500); pa.screenshot(path=OUT+'d3-home-signed-in.png')
    pa.get_by_role('button', name='Shop', exact=True).first.click(); pa.wait_for_timeout(1000); pa.screenshot(path=OUT+'d4-shop.png')
    pa.get_by_role('button', name='A', exact=True).first.click(); pa.wait_for_timeout(500)
    pa.get_by_role('button').filter(has_text='Vintage Denim Jacket').first.click(); pa.wait_for_timeout(1000); pa.screenshot(path=OUT+'d5-product.png', full_page=True)
    print('errors', pg.errors, pa.errors); br.close()
