import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, '/home/claude/gdm/frontend/qa')
from lib import *

def open_shop(pg):
    pg.get_by_role('button', name='Browse the Marketplace').click(); pg.wait_for_timeout(900)

with sync_playwright() as p:
    b = p.chromium.launch()
    for vp, size in VIEWPORTS.items():
        pg = new_page(b, size)
        pg.goto(BASE); pg.wait_for_timeout(800)
        out = {'landing': overflow(pg)}; pg.screenshot(path=f'/home/claude/gdm/frontend/qa/shots/{vp}-landing.png')
        open_shop(pg); out['dashboard'] = overflow(pg); pg.screenshot(path=f'/home/claude/gdm/frontend/qa/shots/{vp}-dashboard.png', full_page=True)
        pg.get_by_text('Shop', exact=True).first.click(); pg.wait_for_timeout(700); out['browse'] = overflow(pg); pg.screenshot(path=f'/home/claude/gdm/frontend/qa/shots/{vp}-browse.png', full_page=True)
        pg.locator('img').nth(1).click(); pg.wait_for_timeout(900); out['product'] = overflow(pg); pg.screenshot(path=f'/home/claude/gdm/frontend/qa/shots/{vp}-product.png', full_page=True)
        print(vp, {k: (v['sw'], v['iw'], v['off']) for k, v in out.items()}, 'errors:', pg.errors[:2])
    b.close()
