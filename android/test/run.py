"""Walks the finished APK as a new student with no network: python3 android/test/run.py <apk> [folder for pictures]

The app's own Java (Server.java) answers from the files packed in the APK; Chrome at phone size stands in for the web view, and
a list of calls stands in for the phone (Main.java). Not covered: Main, Bell and Files, which need a real phone.
"""
import json, os, subprocess, sys, tempfile, urllib.parse, urllib.request
from playwright.sync_api import sync_playwright

APK = os.path.abspath(sys.argv[1]); PICS = sys.argv[2] if len(sys.argv) > 2 else None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = '8765'; AT = f'http://localhost:{PORT}'
out = tempfile.mkdtemp()
subprocess.run(['javac', '-nowarn', '-d', out, f'{ROOT}/src/online/grantappai/cgpa/Server.java', f'{ROOT}/test/Desk.java'], check=True, stderr=subprocess.DEVNULL)
desk = subprocess.Popen(['java', '-cp', out, 'online.grantappai.cgpa.Desk', APK, PORT], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
assert desk.stdout.readline().strip() == 'ready'
switch = lambda k, v='': urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'{AT}/__desk/{k}={urllib.parse.quote(v)}').read().decode()

PHONE = '''(() => { const calls = window.__calls = []; let allowed = sessionStorage.allowed === '1';
const say = (n) => (...a) => { calls.push([n, ...a]); return n === 'share' ? '' : undefined; };
window.GrantPhone = { canNotify: () => allowed, askNotify: () => { allowed = true; sessionStorage.allowed = '1'; setTimeout(() => window.__notifyAnswer(), 50); } };
for (const n of ['ready','theme','open','forget','copy','share','save','notify','plan']) window.GrantPhone[n] = say(n);
delete Navigator.prototype.share; delete Navigator.prototype.canShare; })()'''
good = bad = 0
def check(name, ok, more=''):
    global good, bad
    good, bad = good + bool(ok), bad + (not ok)
    print(('ok    ' if ok else 'FAIL  ') + name + (f'  [{more}]' if more and not ok else ''), flush=True)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, is_mobile=True, has_touch=True)
        # no network at all beyond the app itself
        c.route('**/*', lambda r: r.continue_() if r.request.url.startswith((AT, 'blob:', 'data:')) else r.abort())
        c.add_init_script(PHONE)
        g = c.new_page(); errors = []
        g.on('pageerror', lambda e: errors.append(str(e)))
        calls = lambda n: [x[1:] for x in g.evaluate('window.__calls') if x[0] == n]
        pic = lambda n: PICS and g.screenshot(path=f'{PICS}/{n}.png')
        def go(path, wait): g.goto(AT + path); g.wait_for_selector(wait, timeout=15000)

        check('a new phone starts at sign-up', switch('cookie') == '/signup')
        go('/signup', 'main h1'); g.wait_for_timeout(500); check('sign-up opens, and the phone is told', calls('ready')); pic('1-signup')
        g.fill('input[autocomplete=name]', 'Amina Bello')
        g.click('.pill:text-is("Nursing")'); g.locator('.cards button').first.click()
        g.click('a.btn:has-text("Create account")'); g.wait_for_url('**/dashboard', timeout=15000); g.wait_for_selector('main h1')
        check('the department opens after sign-up', True); g.wait_for_timeout(6000); pic('2-home')
        cookie = '; '.join(f"{k['name']}={k['value']}" for k in c.cookies())
        check('the next start is the department', switch('cookie', cookie) == '/dashboard', cookie)

        go('/settings', 'h1'); g.wait_for_timeout(1500); t = g.inner_text('main'); pic('3-settings')
        got = [l for l in t.split('\n') if 'saved' in l]; print('      ', got)
        n = [l for l in got if ' of ' in l][0].split()
        check('every lesson of the department is saved, with no network', n[0] == n[2] and n[0] != '0', str(got))
        check('question banks are saved, with no network', not got[0].startswith('0 '))

        # a whole test
        links = g.evaluate("fetch('/packs/manifest.json').then(r=>r.json()).then(m=>m.packs.length)"); check('question banks in the app', links > 50, str(links))
        go('/dashboard', 'main h1'); g.wait_for_timeout(800)
        test = g.evaluate("[...document.querySelectorAll('a[href$=\"/quick-test\"]')].map(a=>a.getAttribute('href'))[0]")
        course = test.removesuffix('/quick-test')
        go(test, 'button:has-text("Start")'); g.click('button:has-text("Start")'); g.wait_for_timeout(400); pic('4-test')
        for _ in range(60):
            o = g.locator('main button[aria-pressed], main input[type=radio], main .option, main .opt').first
            if o.count(): o.click()
            nxt = g.locator('main button:has-text("Next")')
            if nxt.count() and nxt.first.is_enabled(): nxt.first.click()
            else: break
        g.on('dialog', lambda d: d.accept())
        g.locator('main button:has-text("Finish"), main button:has-text("Submit")').first.click(); g.wait_for_timeout(1200)
        body = g.inner_text('main'); check('the test is marked', 'correct' in body.lower() and '%' in body, body[:200]); pic('5-result')
        share = g.locator('main button:has-text("WhatsApp"), main button:has-text("Send"), main button:has-text("Share")')
        if share.count():
            for box in g.locator('main input[type=text]').all():
                if not box.input_value(): box.fill('Amina')
            share.first.click(); g.wait_for_timeout(800)
        s = calls('share'); check('the result goes to the share sheet as a file', s and s[0][0].endswith('_score-feedback.txt') and len(s[0][2]) > 1000, str(s)[:200])
        g.evaluate("document.querySelector('a[href*=\"chat.whatsapp.com\"]').click()"); check('the WhatsApp link leaves the app', any('chat.whatsapp.com' in x[0] for x in calls('open')) and g.url.startswith(AT))

        go(course, 'main h1'); check('a course opens', True); pic('6-course')
        go('/lessons', 'main h1'); slug = g.evaluate("[...document.querySelectorAll('a[href^=\"/lessons/\"]')].map(a=>a.getAttribute('href'))[0]")
        go(slug, 'iframe'); g.wait_for_timeout(2500); f = [x for x in g.frames if 'lesson-player' in x.url][0]
        check('a lesson is drawn', len(f.inner_text('body')) > 20 and 'could not open' not in f.inner_text('body')); pic('7-lesson')

        go('/deadlines', 'main li'); check('deadlines are listed', g.locator('main li').count() > 5); g.click('text=Turn on'); g.wait_for_timeout(2500)
        plan = calls('plan'); plan = json.loads(plan[-1][0]) if plan else []
        check('reminders are left with the phone', len(plan) > 5 and all(x['url'].startswith('/deadlines#') for x in plan), str(len(plan))); print('      ', len(plan), 'reminders, first:', plan[0]['title'] if plan else '')
        check('the screen says they come with the app closed', 'also when the app is closed' in g.inner_text('main')); pic('8-deadlines')
        g.click('text=Add all to my phone calendar'); g.wait_for_timeout(500); check('the calendar file goes to the phone', any('calendar' in x[1] for x in calls('save')))
        g.click('text=Turn off'); g.wait_for_timeout(2000); check('turning off empties the plan', calls('plan')[-1][0] == '[]')

        go('/explore/index.html', '#app h1'); g.wait_for_timeout(1500); check('the 3D home opens', 'are on this phone' in g.inner_text('body')); check('no install button inside the app', not g.locator('.install:visible').count())
        go('/explore/index.html?x=1#heart', 'canvas'); g.wait_for_timeout(5000); check('a 3D model opens', 'did not open' not in g.inner_text('body')); pic('9-heart')

        go('/transcript', 'main'); g.wait_for_timeout(1500); check('a database screen with no network leads to the saved tests', '/offline' in g.url, g.url)
        switch('online', '1'); switch('live', '{"type":"data","nodes":[{"type":"data","data":[{"session":1,"offline":2},null,true],"uses":{}},{"type":"data","data":[{"enrollments":1},[]],"uses":{}}]}')
        go('/transcript', 'main h1'); g.wait_for_timeout(800); check('with a network it opens', g.url.endswith('/transcript'), g.url)
        switch('online', '0'); go('/transcript', 'main h1'); g.wait_for_timeout(800); check('and then the last copy opens without one', g.url.endswith('/transcript'), g.url)
        switch('forget'); go('/transcript', 'main'); g.wait_for_timeout(1000); check('sign-out removes the copy', '/offline' in g.url)
        go('/', 'main h1'); g.wait_for_timeout(500); check('the bare address opens the department', g.url.endswith('/dashboard'), g.url)
        go('/nothing-here', 'main'); g.wait_for_timeout(1000); check('an unknown address does not loop', len(g.inner_text('body')) > 5)
        errors = [e for e in errors if 'Failed to fetch' not in e]; check('no script errors', not errors, '; '.join(errors)[:600])
        b.close()
finally:
    desk.kill()
print(f'{good} passed, {bad} failed'); sys.exit(bad > 0)
