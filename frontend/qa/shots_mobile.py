import sys; sys.path.insert(0,'/home/claude/gdm/frontend/qa')
from shots_lib import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br = p.chromium.launch()
    for name,(w,h) in {'tablet':(820,1180),'phone':(390,844)}.items():
        ctx = br.new_context(viewport={'width':w,'height':h}); photos(ctx); ctx.add_init_script(f"localStorage.setItem('gdm_token','{amina}')"); pg = ctx.new_page()
        pg.goto(BASE); pg.wait_for_timeout(600); pg.get_by_role('button', name='Browse the Marketplace').click(); pg.wait_for_timeout(1300); pg.screenshot(path=OUT+f'{name}-home.png')
        pg.get_by_text('Shop', exact=True).first.click(); pg.wait_for_timeout(900); pg.screenshot(path=OUT+f'{name}-shop.png')
        pg.get_by_text('Vintage Denim Jacket').first.click(); pg.wait_for_timeout(900); pg.screenshot(path=OUT+f'{name}-product.png')
    br.close()
