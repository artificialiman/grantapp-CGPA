"""Photographs every model for the home screen. Run a preview first: npx vite preview --port 4180
With --clear first, it writes see-through pictures to tools/clear for Engineer Path, which has its own background."""
import asyncio, glob, io, re, pathlib
from PIL import Image
from playwright.async_api import async_playwright
SHOW = {'brokerage': 'candles', 'tax': 'bands', 'fiscal': 'share', 'monetary': 'create', 'payments': 'swift', 'bitcoin': 'chain', 'bonds': 'price', 'accounts': 'profit', 'pension': 'growth', 'bank': 'loss', 'economy': 'market', 'orbitals': 'd'}  # the scene that says most
root = pathlib.Path(__file__).resolve().parents[1]
import sys
clear = '--clear' in sys.argv; sys.argv = [a for a in sys.argv if a != '--clear']; folder = root / ('tools/clear' if clear else 'public/t')
slugs = sys.argv[1:] or re.findall(r"slug: '(\w+)'", (root / 'src/content/models.js').read_text()) + ['bench/bearing']
async def main():
    async with async_playwright() as p:
        ex = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
        b = await p.chromium.launch(executable_path=ex[0] if ex else None, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for s in slugs:
            g = await b.new_page(viewport={'width': 640, 'height': 640})
            await g.add_init_script("addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.top,.strip,.sheet,.tools,.say,.sl,.mark,.lines,.nt,.lb{display:none!important}.m{display:block!important}.view{height:100vh}'" + ("+'html,body,.view{background:none!important}'" if clear else '') + ";document.head.append(s)})")
            await g.goto(f'http://localhost:4180/#{s + '/' + SHOW[s] if s in SHOW else s}'); await g.wait_for_timeout(1700)
            if 'bench' in s: await g.evaluate("document.querySelector('#ghost').click()"); await g.wait_for_timeout(500)
            Image.open(io.BytesIO(await g.screenshot(omit_background=clear))).convert('RGBA' if clear else 'RGB').resize((320, 320), Image.LANCZOS).save(folder / f"{s.split('/')[0]}.webp", quality=78); await g.close()
        await b.close()
asyncio.run(main())
