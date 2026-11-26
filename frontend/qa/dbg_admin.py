import sys; sys.path.insert(0,'/home/claude/gdm/frontend/qa')
from shots_lib import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br = p.chromium.launch(); ctx = br.new_context(viewport={'width':1440,'height':900}); photos(ctx)
    ctx.add_init_script(f"localStorage.setItem('gdm_token','{admin}')"); pg = ctx.new_page()
    reqs=[]; pg.on('response', lambda r: reqs.append((r.status, r.url.split('/api')[-1])) if '/api/' in r.url else None)
    pg.goto(BASE); pg.wait_for_timeout(1000); pg.get_by_role('button', name='Operations').first.click(); pg.wait_for_timeout(3500)
    print(reqs[-6:]); print(pg.inner_text('main')[:200].replace('\n',' | ')); pg.screenshot(path='/tmp/admin2.png')
    br.close()
