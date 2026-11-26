import sys; sys.path.insert(0,'/home/claude/gdm/frontend/qa')
from lib import *
from playwright.sync_api import sync_playwright
def b(pg): return [t.strip().replace('\n',' ')[:40] for t in pg.locator('button:visible').all_inner_texts() if t.strip()][:12]
with sync_playwright() as p:
    br = p.chromium.launch(); pg = new_page(br, (390,844)); pg.goto(BASE); pg.wait_for_timeout(700)
    pg.get_by_role('button', name='Browse the Marketplace').click(); pg.wait_for_timeout(600)
    pg.get_by_text('Shop', exact=True).first.click(); pg.wait_for_timeout(500)
    pg.locator('img').nth(1).click(); pg.wait_for_timeout(700)
    pg.get_by_role('button', name='Buy via M-Pesa Escrow').click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name='Get Started').click(); pg.wait_for_timeout(500); print('role', b(pg))
    print(pg.inner_text('body')[:500].replace('\n',' | '))
    br.close()
