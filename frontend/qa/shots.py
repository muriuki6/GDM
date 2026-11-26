"""Capture the current build exactly as a user sees it. Stock photos (Unsplash) are unreachable in this sandbox, so they are replaced by neutral placeholders."""
import sys, re, time; sys.path.insert(0,'/home/claude/gdm/frontend/qa')
from lib import *
from playwright.sync_api import sync_playwright
import subprocess, json, urllib.request
OUT='/mnt/user-data/outputs/screens/'; import os; os.makedirs(OUT, exist_ok=True)
PH = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7ece8"/><stop offset="1" stop-color="#cfd8d2"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><g fill="#9aa8a0"><path d="M150 120l50-30 50 30 40 25-30 35-20-10v100h-80V170l-20 10-30-35z"/></g></svg>'
def photos(ctx): ctx.route(re.compile(r'https://(images\.unsplash\.com|.*unsplash.*|example\.com)/.*'), lambda r: r.fulfill(status=200, content_type='image/svg+xml', body=PH))
def get(path, t): return json.loads(urllib.request.urlopen(urllib.request.Request(BASE+path, headers={'Authorization': f'Bearer {t}'})).read())
def patch(path, body, t): return json.loads(urllib.request.urlopen(urllib.request.Request(BASE+path, data=json.dumps(body).encode(), headers={'Authorization': f'Bearer {t}','Content-Type':'application/json'}, method='PATCH')).read())
subprocess.run(['node','scripts/create-admin.ts','0711000001','Ops Admin'], cwd='/home/claude/gdm/backend', check=True, env={'DATABASE_PATH':'/tmp/gdm-qa.sqlite','NODE_NO_WARNINGS':'1','PATH':'/usr/bin:/usr/local/bin'}, stdout=subprocess.DEVNULL)
admin = login('0711000001')['token']; amina = login('0722333444','Amina Otieno','buyer')['token']
# give Amina a real history: bought + delivered + returned one garment (so her points/closet are real, not typed in)
items = get('/api/products?limit=100', amina)['items']
o = post('/api/orders', {'productId': items[3]['id']}, amina); post(f"/api/orders/{o['id']}/pay", {'phone':'0722333444'}, amina)
for _ in range(40):
    if get(f"/api/orders/{o['id']}", amina)['status']!='pending_payment': break
    time.sleep(0.2)
patch(f"/api/orders/{o['id']}/status", {'status':'delivered'}, admin)
o2 = post('/api/orders', {'productId': items[7]['id']}, amina); post(f"/api/orders/{o2['id']}/pay", {'phone':'0722333444'}, amina)
for _ in range(40):
    if get(f"/api/orders/{o2['id']}", amina)['status']!='pending_payment': break
    time.sleep(0.2)
patch(f"/api/orders/{o2['id']}/status", {'status':'delivered'}, admin)
closet = get('/api/closet', amina)['items']; post(f"/api/closet/{closet[0]['id']}/return", {'collectionPoint':'GDM Hub, Gikomba'}, amina)
with sync_playwright() as p:
    br = p.chromium.launch()
    def page(size, tok=None):
        ctx = br.new_context(viewport={'width':size[0],'height':size[1]}); photos(ctx)
        if tok: ctx.add_init_script(f"localStorage.setItem('gdm_token','{tok}')")
        return ctx.new_page()
    def enter(pg): pg.goto(BASE); pg.wait_for_timeout(500); pg.get_by_role('button', name='Browse the Marketplace').click(); pg.wait_for_timeout(1300)
    pg = page((1440,900)); enter(pg); pg.screenshot(path=OUT+'1-desktop-guest-dashboard.png')
    pg = page((1440,900), amina); enter(pg); pg.screenshot(path=OUT+'2-desktop-signed-in-dashboard.png')
    pg.get_by_text('Shop', exact=True).first.click(); pg.wait_for_timeout(1000); pg.screenshot(path=OUT+'3-desktop-shop.png')
    pg.get_by_text(items[1]['name']).first.click(); pg.wait_for_timeout(900); pg.screenshot(path=OUT+'4-desktop-product.png')
    pg = page((820,1100), amina); enter(pg); pg.screenshot(path=OUT+'5-tablet-dashboard.png')
    pg = page((390,844), amina); enter(pg); pg.screenshot(path=OUT+'6-phone-dashboard.png')
    br.close()
print('done')
