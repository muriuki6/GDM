import sys, re, subprocess, json, urllib.request, time
sys.path.insert(0,'/home/claude/gdm/frontend/qa')
from lib import *
from playwright.sync_api import sync_playwright, expect
SH='/home/claude/gdm/frontend/qa/shots/'
def step(m): print('•', m, flush=True)
def get(path, token): 
    r = urllib.request.Request(BASE+path, headers={'Authorization': f'Bearer {token}'}); return json.loads(urllib.request.urlopen(r).read())
def patch(path, body, token):
    r = urllib.request.Request(BASE+path, data=json.dumps(body).encode(), headers={'Authorization': f'Bearer {token}','Content-Type':'application/json'}, method='PATCH'); return json.loads(urllib.request.urlopen(r).read())
def pay_order(pid, tok, phone='0712345678', redeem=None):
    o = post('/api/orders', {'productId': pid, **({'redeemPoints': redeem} if redeem else {})}, tok)
    if o['amountDue']>0:
        post(f"/api/orders/{o['id']}/pay", {'phone': phone}, tok)
        for _ in range(40):
            if get(f"/api/orders/{o['id']}", tok)['status']!='pending_payment': break
            time.sleep(0.2)
    return o['id']
def tab(pg, name): pg.get_by_text(name, exact=True).first.click(); pg.wait_for_timeout(500)

subprocess.run(['node','scripts/create-admin.ts','0711000001','Ops Admin'], cwd='/home/claude/gdm/backend', check=True, env={'DATABASE_PATH':'/tmp/gdm-qa.sqlite','NODE_NO_WARNINGS':'1','PATH':'/usr/bin:/usr/local/bin'}, stdout=subprocess.DEVNULL)
buyer = login('0722000111','Wanjiku Mwangi','buyer'); vendor = login('0700000101'); admin = login('0711000001')
BT, VT, AT = buyer['token'], vendor['token'], admin['token']
prods = get('/api/products?limit=100', BT)['items']; mine = [p for p in prods if p['vendor']['id']=='seed-vendor-jane']
with sync_playwright() as p:
    br = p.chromium.launch()
    # ---------------- vendor: dispatch + new listing + withdraw UI
    oid = pay_order(mine[0]['id'], BT)
    pg = new_page(br, (1280,800), VT); pg.goto(BASE); pg.wait_for_timeout(500)
    pg.get_by_role('button', name='Sell on GDM').first.click(); pg.wait_for_timeout(1200)
    step('vendor dashboard shows real figures'); body = pg.inner_text('body'); assert re.search(r'Items Sold:\s*1', body), body[:400]
    pg.get_by_role('tab', name='Orders').click(); pg.wait_for_timeout(600)
    pg.get_by_role('button', name=re.compile('handed to hub')).click(); pg.wait_for_timeout(800)
    step('vendor dispatch'); assert get(f'/api/orders/{oid}', VT)['status']=='dispatched'
    pg.get_by_role('tab', name='Listings').click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name='Add item').click(); pg.wait_for_timeout(300)
    for label, val in [('Item name','Maasai Print Shirt'),('Category','Cotton Shirts'),('Price (Ksh)','600'),('Photo link (https://…)','https://example.com/x.jpg'),('Expected service life (months)','9'),('Fabric','Cotton'),('Origin bale','UK Bale #99'),('Importer ID','IMP-9')]:
        pg.get_by_label(label).fill(val)
    pg.get_by_role('button', name='Submit for QC').click(); pg.wait_for_timeout(900)
    step('listing submitted, awaiting QC'); expect(pg.get_by_text('Awaiting QC').first).to_be_visible()
    assert not any(x['name']=='Maasai Print Shirt' for x in get('/api/products?limit=100', BT)['items']), 'must be hidden until QC'
    pg.screenshot(path=SH+'laptop-vendor-listings.png')
    # ---------------- admin: deliver, QC approve, dispute/refund, payouts
    ap = new_page(br, (1280,900), AT); ap.goto(BASE); ap.wait_for_timeout(500)
    ap.on('dialog', lambda d: d.accept('85') if d.type=='prompt' else d.accept())
    ap.get_by_role('button', name='Operations').first.click(); ap.wait_for_timeout(900)
    body = ap.inner_text('body'); step('admin control center')
    if 'Control' not in body and 'Operations' not in body: print(body[:300])
    print(ap.inner_text('body')[:500].replace('\n',' | '), [e[:200] for e in ap.errors if 'ERR_NAME' not in e]); ap.screenshot(path=SH+'debug-admin.png')
    ap.get_by_role('button', name='Approve').first.click(); ap.wait_for_timeout(900)
    step('QC approve publishes listing'); assert any(x['name']=='Maasai Print Shirt' for x in get('/api/products?limit=100', BT)['items'])
    ap.get_by_role('button', name='Mark delivered').first.click(); ap.wait_for_timeout(900)
    step('admin marks delivered'); assert get(f'/api/orders/{oid}', AT)['status']=='delivered'
    ap.screenshot(path=SH+'laptop-admin.png', full_page=True)
    # ---------------- buyer: closet return through the UI
    bp = new_page(br, (390,844), BT); bp.goto(BASE); bp.wait_for_timeout(500)
    bp.get_by_role('button', name=re.compile('Browse')).click(); bp.wait_for_timeout(600); tab(bp,'Scan'); bp.wait_for_timeout(900)
    step('return flow lists the delivered garment'); expect(bp.get_by_text(mine[0]['name']).first).to_be_visible()
    bp.get_by_role('button', name='Return this item').click(); bp.get_by_role('button', name='Confirm return').click(); bp.wait_for_timeout(1500)
    me = get('/api/me', BT); step(f"return success, balance {me['pointsBalance']}"); assert me['pointsBalance']>0
    body = bp.inner_text('body'); assert str(me['pointsBalance']) in body and mine[0]['name'] in body
    bp.screenshot(path=SH+'phone-return-success.png', full_page=True)
    # ---------------- buyer: redeem points at checkout via UI
    target = [x for x in prods if x['id'] not in (mine[0]['id'],) and x['vendor']['id']!='seed-vendor-jane'][0]
    bp.reload(); bp.wait_for_timeout(600); bp.get_by_role('button', name=re.compile('Browse')).click(); bp.wait_for_timeout(500); tab(bp,'Shop')
    bp.get_by_text(target['name']).first.click(); bp.wait_for_timeout(600); bp.get_by_role('button', name='Buy via M-Pesa Escrow').click(); bp.wait_for_timeout(700)
    bp.get_by_text(re.compile('Use EcoPoints')).click(); bp.wait_for_timeout(200)
    expect(bp.get_by_text(re.compile('EcoPoints applied'))).to_be_visible(); bp.screenshot(path=SH+'phone-redeem.png')
    bp.locator('input[type=tel]').first.fill('0712345678') if bp.locator('input[type=tel]').count() else bp.get_by_placeholder(re.compile('7')).first.fill('0712345678')
    bp.get_by_role('button', name=re.compile('Send|Pay', re.I)).last.click(); bp.wait_for_selector('text=/GDM-\\d{8}-\\d{4}/', timeout=20000)
    body = bp.inner_text('body'); step('checkout with EcoPoints applied'); assert 'EcoPoints Applied' in body, body[:600]
    # ---------------- dispute -> admin refund via UI -> B2C payout
    fresh = get('/api/products?limit=100', BT)['items']
    oid2 = pay_order([x for x in fresh if x['vendor']['id']=='seed-vendor-peter'][0]['id'], BT)
    patch(f'/api/orders/{oid2}/status', {'status':'delivered'}, AT); post(f'/api/orders/{oid2}/dispute', {'reason':'Zip is broken, not shown in photos'}, BT)
    ap.reload(); ap.wait_for_timeout(800); ap.get_by_role('button', name='Operations').first.click(); ap.wait_for_timeout(900)
    ap.get_by_role('button', name='Disputes').click(); ap.wait_for_timeout(500); expect(ap.get_by_text('Zip is broken')).to_be_visible()
    ap.get_by_role('button', name='Refund buyer').click(); ap.wait_for_timeout(2500)
    step('dispute refunded via B2C'); o2 = get(f'/api/orders/{oid2}', AT); assert o2['status']=='refunded'
    pay = [x for x in get('/api/admin/payouts', AT) if x['orderId']==oid2][0]; assert pay['status']=='success', pay
    ap.get_by_role('button', name='Finance').click(); ap.wait_for_timeout(400); ap.screenshot(path=SH+'laptop-admin-finance.png', full_page=True)
    errs=[e for pgx in (pg,ap,bp) for e in pgx.errors if 'ERR_NAME_NOT_RESOLVED' not in e]; print('console errors:', errs[:4]); br.close()
print('OK roles')
