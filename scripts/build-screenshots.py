"""Builds the App Store pictures in docs/screenshots from the plain captures in docs/screenshots/raw.
Needs Google Chrome and ffmpeg. Run: python3 scripts/build-screenshots.py [output folder]"""
import math, pathlib, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / 'docs/screenshots/raw'
OUT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'docs/screenshots'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

# name, headline, tilt in degrees
SHOTS = [
    ('player', 'Soothing sound<br><b>for sleep</b>', 0),
    ('cry', 'Starts when<br><b>your baby cries</b>', 7),
    ('own', 'Add <b>your own</b><br>sounds', 0),
    ('settings', '<b>Fades out</b><br>when you choose', -7),
    ('guide', 'Everything stays<br><b>on your {device}</b>', 0),
]
DEVICES = {
    'iphone': dict(label='iPhone', w=1320, h=2868, font=140, text=215, screen=1040, top=720, radius=150, bezel=26, rim=9),
    'ipad': dict(label='iPad', w=2064, h=2752, font=176, text=235, screen=1640, top=790, radius=64, bezel=44, rim=9),
}


def river(d, index):
    """One river runs through all five pictures; each picture shows its own stretch."""
    w, h = d['w'], d['h']
    total = w * len(SHOTS)

    def band(half):
        top, bottom = [], []
        for x in range(-60, total + 61, 20):
            t = x / w
            middle = h * (.60 + .095 * math.sin(t * 2.5 + 2.4) + .03 * math.sin(t * 5.3))
            swell = half * h * (1 + .16 * math.sin(t * 3.7 + 1))
            top.append(f'{x} {middle - swell:.1f}')
            bottom.append(f'{x} {middle + swell:.1f}')
        return 'M' + 'L'.join(top + bottom[::-1]) + 'Z'

    # The top of the river stays below the headlines.
    layers = [(.205, '#c4f7a4'), (.165, '#84efb8'), (.125, 'url(#r)')]
    paths = ''.join(f'<path d="{band(half)}" fill="{fill}"/>' for half, fill in layers)
    lines = ''.join(f'<path d="{band(half)}" fill="none" stroke="#fff" stroke-width="{w / 300:.1f}" opacity=".3"/>'
                    for half in (.095, .062, .03))
    return f'''<svg style="position:absolute;left:0;top:0" width="{w}" height="{h}" viewBox="{index * w} 0 {w} {h}">
<defs><linearGradient id="r" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{total}" y2="0">
<stop offset="0" stop-color="#12dcc8"/><stop offset=".5" stop-color="#6a45e0"/><stop offset="1" stop-color="#12dcc8"/>
</linearGradient></defs>{paths}{lines}</svg>'''


def device(kind, d, name, tilt):
    edge = d['bezel'] + d['rim']
    width = d['screen'] + 2 * edge
    s = d['screen'] / 1320
    extras = ''
    if kind == 'iphone':
        extras = f'<div style="position:absolute;z-index:2;left:{edge + 518 * s}px;top:{edge + 42 * s}px;width:{284 * s}px;height:{110 * s}px;border-radius:99px;background:#000"></div>'
        for side, y, tall in (('left', 330, 70), ('left', 470, 135), ('left', 635, 135), ('right', 520, 210)):
            extras += f'<div style="position:absolute;z-index:-1;{side}:-7px;top:{y}px;width:14px;height:{tall}px;border-radius:5px;background:linear-gradient(#77738c,#c9c6d8 12%,#8d89a3 88%,#5b5770)"></div>'
    top = d['top'] + (50 if tilt else 0)
    r = d['radius'] + edge
    return f'''<div style="position:absolute;isolation:isolate;left:{(d['w'] - width) / 2}px;top:{top}px;width:{width}px;transform:rotate({tilt}deg);transform-origin:50% 40%;filter:drop-shadow(0 50px 60px #1d0f5a66)">
<div style="padding:{d['rim']}px;border-radius:{r}px;background:linear-gradient(135deg,#f4f2fb,#8b87a0 18%,#dcd9e8 42%,#77738c 65%,#e9e7f2)">
<div style="padding:{d['bezel']}px;border-radius:{r - d['rim']}px;background:#08070d">
<img src="{(RAW / f'{kind}-{name}.png').as_uri()}" style="display:block;width:100%;border-radius:{d['radius']}px"></div></div>{extras}</div>'''


def page(kind, index):
    d = DEVICES[kind]
    name, title, tilt = SHOTS[index]
    brand, text = '', d['text']
    if index == 0:
        icon = d['font'] * .92
        brand = f'''<div style="display:flex;justify-content:center;align-items:center;gap:{icon * .24}px;margin-bottom:{icon * .3}px;font-size:{d['font'] * .62}px;font-weight:700">
<img src="{(ROOT / 'assets/icon-source/icon.svg').as_uri()}" style="width:{icon}px;border-radius:23%">Nap River</div>'''
        text -= icon * .85
    return f'''<!doctype html><meta charset="utf-8"><style>body{{margin:0}}b{{font-weight:800}}</style>
<div style="position:relative;width:{d['w']}px;height:{d['h']}px;overflow:hidden;background:linear-gradient(#f8ff8a,#e2ffa0)">
{river(d, index)}
<div style="position:absolute;top:{text}px;width:100%;text-align:center;color:#24125f;font:400 {d['font']}px/1.1 -apple-system,system-ui;letter-spacing:-.03em">{brand}{title.format(device=d['label'])}</div>
{device(kind, d, name, tilt)}</div>'''


def build(job, work):
    kind, index = job
    d = DEVICES[kind]
    out = OUT / f'{kind}-{index + 1}-{SHOTS[index][0]}.png'
    tmp = work / f'{kind}-{index}'
    tmp.mkdir()
    (tmp / 'page.html').write_text(page(kind, index))
    # The window is taller than the picture because headless Chrome can cut off the bottom.
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', f'--user-data-dir={tmp}/chrome',
                    '--allow-file-access-from-files', '--hide-scrollbars', '--force-device-scale-factor=1',
                    f"--window-size={d['w']},{d['h'] + 300}", f'--screenshot={tmp}/shot.png',
                    (tmp / 'page.html').as_uri()], capture_output=True, timeout=90, check=True)
    # App Store pictures must have no transparency.
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/shot.png', '-vf', f"crop={d['w']}:{d['h']}:0:0",
                    '-pix_fmt', 'rgb24', str(out)], check=True)


OUT.mkdir(parents=True, exist_ok=True)
work = pathlib.Path(tempfile.mkdtemp())
with ThreadPoolExecutor(3) as pool:
    list(pool.map(lambda job: build(job, work), [(kind, i) for kind in DEVICES for i in range(len(SHOTS))]))
shutil.rmtree(work, ignore_errors=True)
