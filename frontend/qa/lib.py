"""QA helpers: real login through the API, viewport matrix, overflow check."""
import json, urllib.request
import os
BASE = os.environ.get('BASE_URL', 'http://localhost:5173')
VIEWPORTS = {'phone': (390, 844), 'tablet': (820, 1180), 'laptop': (1280, 800), 'desktop': (1920, 1080)}

def post(path, body, token=None):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', **({'Authorization': f'Bearer {token}'} if token else {})}, method='POST')
    try:
        with urllib.request.urlopen(req) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e: return {'__status': e.code, **json.loads(e.read() or b'{}')}

def login(phone, name=None, role=None):
    r = post('/api/auth/otp/request', {'phone': phone})
    body = {'phone': phone, 'code': r['devCode']}
    if name: body.update(name=name, role=role)
    return post('/api/auth/verify', body)

def new_page(browser, size, token=None):
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=1)
    if token: ctx.add_init_script(f"localStorage.setItem('gdm_token','{token}')")
    pg = ctx.new_page(); pg.errors = []
    pg.on('console', lambda m: pg.errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: pg.errors.append('PAGEERROR ' + str(e)))
    return pg

def overflow(pg):
    return pg.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth, off: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > window.innerWidth + 1) && getComputedStyle(e).position !== 'fixed' && !e.closest('[class*=overflow-x-auto],[class*=overflow-x-scroll]'); }).slice(0, 3).map(e => e.tagName + '.' + String(e.className).slice(0, 60))})")
