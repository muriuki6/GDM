import sys, re, json; sys.path.insert(0,'/home/claude/gdm/frontend/qa')
from lib import *
from playwright.sync_api import sync_playwright, expect
SH='/home/claude/gdm/frontend/qa/shots/'
def step(msg): print('•', msg, flush=True)
def dump(pg): print('   buttons:', [t.strip().replace('\n',' ')[:30] for t in pg.locator('button:visible').all_inner_texts() if t.strip()][:12])

def run(vp='phone'):
    size = VIEWPORTS[vp]
    with sync_playwright() as p:
        br = p.chromium.launch(); pg = new_page(br, size); pg.goto(BASE); pg.wait_for_timeout(600)
        pg.get_by_role('button', name='Browse the Marketplace').click(); pg.wait_for_timeout(500)
        pg.get_by_text('Shop', exact=True).first.click(); pg.wait_for_timeout(500)
        # pick a clothing item (fit tool is hidden for accessories/footwear)
        pg.get_by_text('Vintage Denim Jacket').first.click(); pg.wait_for_timeout(700)
        step('product page: price and fit entry visible'); expect(pg.get_by_text('Ksh 850').first).to_be_visible(); expect(pg.get_by_role('button', name='Check my fit')).to_be_visible()
        # ---- fit tool
        pg.get_by_role('button', name='Check my fit').click(); pg.wait_for_timeout(400)
        inputs = pg.locator('input[type=number], input[inputmode=numeric], input').all()
        step(f'fit tool inputs: {len(inputs)}')
        pg.locator('input').nth(0).fill('175'); pg.locator('input').nth(1).fill('72')
        pg.get_by_role('button', name=re.compile('Analyze Fit')).click(); pg.wait_for_timeout(800)
        txt = pg.inner_text('body'); assert re.search(r'\d+%', txt) and ('fit' in txt.lower()), txt[:300]
        step('fit estimate shown: ' + re.search(r'(\d+)%', txt).group(0)); pg.screenshot(path=SH+f'{vp}-fit.png', full_page=True)
        pg.go_back() if False else None
        pg.get_by_role('button').first.click(); pg.wait_for_timeout(500)   # back arrow
        dump(pg)
        browser_state = pg.inner_text('body')[:80]
        # ---- buy: requires sign-in
        if not pg.get_by_role('button', name='Buy via M-Pesa Escrow').count():
            pg.get_by_role('button').first.click(); pg.wait_for_timeout(500)
        pg.get_by_role('button', name='Buy via M-Pesa Escrow').click(); pg.wait_for_timeout(500)
        step('guest tapping Buy gets the sign-in sheet'); pg.get_by_role('button', name='Get Started').click(); pg.wait_for_timeout(700); dump(pg)
        pg.locator('div.cursor-pointer').first.click(); pg.wait_for_timeout(500)
        pg.locator('input:visible').last.fill('0712345678'); pg.screenshot(path=SH+f'{vp}-auth.png')
        pg.get_by_role('button', name=re.compile('Send|Continue', re.I)).last.click(); pg.wait_for_timeout(800)
        code = re.search(r'Dev mode code: (\d{6})', pg.inner_text('body')).group(1); step('dev OTP received ' + code)
        pg.get_by_placeholder('Your full name').fill('Amina Otieno'); pg.get_by_placeholder(re.compile('digit code')).fill(code)
        pg.get_by_role('button', name=re.compile('Verify', re.I)).click(); pg.wait_for_timeout(2200)
        # ---- payment modal appears after sign-in
        step('payment modal after sign-in'); expect(pg.get_by_text('You Pay')).to_be_visible(); pg.screenshot(path=SH+f'{vp}-pay.png')
        step('commission shown from rules, not hardcoded'); assert 'Platform Fee (10%)' in pg.inner_text('body')
        pg.get_by_placeholder(re.compile('7')).first.fill('0712345678') if pg.get_by_placeholder(re.compile('7')).count() else pg.locator('input[type=tel]').first.fill('0712345678')
        pg.get_by_role('button', name=re.compile('Send|Pay', re.I)).last.click()
        step('waiting for simulated STK + escrow')
        try: pg.wait_for_selector('text=/GDM-\\d{8}-\\d{4}/', timeout=15000)
        except Exception: print('ERRORS:', [e[:300] for e in pg.errors if 'ERR_NAME' not in e]); raise
        pg.wait_for_timeout(500)
        body = pg.inner_text('body'); oid = re.search(r'GDM-\d{8}-\d{4}', body).group(0)
        step(f'order confirmation for {oid}'); assert 'Ksh 850' in body and 'Ksh 765' in body and 'Ksh 85' in body, body[:900]
        assert 'ships from our Quality Control Hub within 24-48' not in body
        pg.screenshot(path=SH+f'{vp}-confirmation.png', full_page=True)
        pg.get_by_role('button', name=re.compile('Track', re.I)).first.click(); pg.wait_for_timeout(900)
        body = pg.inner_text('body'); step('tracking shows real escrow state'); assert 'Held in Escrow' in body and oid in body
        pg.screenshot(path=SH+f'{vp}-tracking.png', full_page=True)
        errs=[e for e in pg.errors if 'ERR_NAME_NOT_RESOLVED' not in e]; print('console errors:', errs[:3]); br.close(); return oid
if __name__=='__main__': print('OK', run(sys.argv[1] if len(sys.argv)>1 else 'phone'))
