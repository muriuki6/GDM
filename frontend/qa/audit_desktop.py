import sys; sys.path.insert(0,'/home/claude/gdm/frontend/qa')
from shots_lib import *
from playwright.sync_api import sync_playwright
admin_tok = admin
def ov(pg): return pg.evaluate("() => [document.documentElement.scrollWidth, window.innerWidth]")
with sync_playwright() as p:
    br = p.chromium.launch(); res = {}
    for w,h in [(1280,800),(1440,900),(1920,1080)]:
        def page(tok):
            ctx = br.new_context(viewport={'width':w,'height':h}); photos(ctx); ctx.add_init_script(f"localStorage.setItem('gdm_token','{tok}')"); pg = ctx.new_page(); pg.errors=[]; pg.on('pageerror', lambda e: pg.errors.append(str(e))); return pg
        pa = page(amina); pa.goto(BASE); pa.wait_for_timeout(1300); r = {'home': ov(pa)}
        pa.get_by_role('button', name='Shop', exact=True).first.click(); pa.wait_for_timeout(800); r['shop'] = ov(pa)
        if w==1440: pa.screenshot(path=OUT+'d4-shop.png')
        pa.get_by_role('button').filter(has_text='Vintage Denim Jacket').first.click(); pa.wait_for_timeout(800); r['product'] = ov(pa)
        pa.get_by_role('button', name='Eco-Loop').first.click(); pa.wait_for_timeout(1000); r['eco-loop'] = ov(pa)
        if w==1440: pa.screenshot(path=OUT+'d6-eco-loop.png')
        pa.locator('header button[title="Track your latest order"]').click(); pa.wait_for_timeout(1200); r['tracking'] = ov(pa)
        if w==1440: pa.screenshot(path=OUT+'d7-tracking.png', full_page=True)
        pad = page(admin_tok); pad.goto(BASE); pad.wait_for_timeout(1200); pad.get_by_role('button', name='Operations').first.click(); pad.wait_for_timeout(1200); r['admin'] = ov(pad)
        if w==1440: pad.screenshot(path=OUT+'d8-admin.png', full_page=True)
        res[w] = r; print(w, {k:('ok' if a==b else f'OVERFLOW {a}>{b}') for k,(a,b) in r.items()}, 'errors', pa.errors+pad.errors)
    pg = br.new_context(viewport={'width':1440,'height':900}); photos(pg)
    pp = pg.new_page(); pp.goto(BASE); pp.wait_for_timeout(1500); pp.screenshot(path=OUT+'d1-home-hero.png'); pp.screenshot(path=OUT+'d2-home-full.png', full_page=True)
    pq = page(amina) if False else None
    ctx = br.new_context(viewport={'width':1440,'height':900}); photos(ctx); ctx.add_init_script(f"localStorage.setItem('gdm_token','{amina}')"); pa = ctx.new_page(); pa.goto(BASE); pa.wait_for_timeout(1500); pa.screenshot(path=OUT+'d3-home-signed-in.png')
    pa.get_by_role('button', name='Shop', exact=True).first.click(); pa.wait_for_timeout(600); pa.get_by_role('button').filter(has_text='Vintage Denim Jacket').first.click(); pa.wait_for_timeout(1000); pa.screenshot(path=OUT+'d5-product.png', full_page=True)
    br.close()
