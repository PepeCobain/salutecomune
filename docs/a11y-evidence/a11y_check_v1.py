"""Controllo accessibilità automatico di SaluteComune (axe-core + reflow + target + tastiera).
Uso: python3 -I a11y_check.py <base_url> <axe.min.js> <out_dir>
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE, AXE, OUT = sys.argv[1], Path(sys.argv[2]).read_text(), Path(sys.argv[3])
OUT.mkdir(parents=True, exist_ok=True)
SHOTS = OUT / "screenshots"
SHOTS.mkdir(exist_ok=True)

PAGES = [
    ("landing", "/"),
    ("accesso", "/accesso"),
    ("accessibilita-pubblica", "/accessibilita"),
    ("inizio", "/portale"),
    ("incontra", "/portale/rete"),
    ("appuntamenti", "/portale/agenda"),
    ("informazioni", "/portale/servizi"),
    ("condividi", "/portale/profilo"),
    ("come-funziona", "/portale/come-funziona"),
]
WIDTHS = [320, 390, 768, 1440]
TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]

MEASURE = """() => {
  const vis = [...document.querySelectorAll('a[href], button, input, summary, [tabindex="0"]')]
    .filter(e => e.offsetParent !== null || e.tagName === 'SUMMARY');
  const small = vis.map(e => ({e, r: e.getBoundingClientRect()}))
    .filter(({r}) => r.width > 0 && (r.height < 48 || r.width < 48))
    .filter(({e}) => !(e.tagName === 'A' && getComputedStyle(e).display === 'inline'))
    .map(({e, r}) => `${e.tagName.toLowerCase()} "${(e.textContent||'').trim().slice(0,40)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  return {
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    scrollWidth: document.documentElement.scrollWidth,
    rootFont: getComputedStyle(document.documentElement).fontSize,
    smallTargets: small.slice(0, 12),
    smallCount: small.length,
    title: document.title,
    h1: [...document.querySelectorAll('h1')].map(h => h.textContent.trim()),
  };
}"""


def run_axe(page):
    page.add_script_tag(content=AXE)
    return page.evaluate(
        "async (tags) => { const r = await axe.run(document, {runOnly: {type: 'tag', values: tags}});"
        " return r.violations.map(v => ({id: v.id, impact: v.impact, help: v.help,"
        " nodes: v.nodes.slice(0,5).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary||'').split('\\n').slice(1,2).join(''))})) }",
        TAGS,
    )


def main():
    results = {"axe": [], "keyboard": {}}
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        ctx = browser.new_context(locale="it-IT", timezone_id="Europe/Rome", reduced_motion="reduce")
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

        # --- Percorso Anna–Luca solo da tastiera (stato pulito) ---
        kb = []
        page.set_viewport_size({"width": 1280, "height": 900})
        page.goto(BASE + "/accesso")
        page.wait_for_selector("text=Anna, 76 anni")
        for i in range(25):
            page.keyboard.press("Tab")
            t = page.evaluate("() => document.activeElement && document.activeElement.textContent.trim().slice(0,30)")
            if t and t.startswith("Anna"):
                kb.append(f"Tab x{i+1} -> profilo Anna")
                break
        outline = page.evaluate("() => getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth")
        kb.append(f"focus visibile: {outline}")
        page.keyboard.press("Enter")
        page.wait_for_function("() => location.pathname === '/portale'", timeout=8000)
        kb.append("Enter -> /portale")
        # Vai a 'Incontra persone' con la tastiera
        for i in range(30):
            page.keyboard.press("Tab")
            t = page.evaluate("() => document.activeElement && document.activeElement.textContent.trim()")
            if t and t.startswith("Incontra persone"):
                kb.append(f"Tab x{i+1} -> link Incontra persone")
                break
        else:
            print("NOT FOUND, last:", t, page.url)
        page.keyboard.press("Enter")
        page.wait_for_function("() => location.pathname === '/portale/rete'", timeout=8000)
        page.wait_for_selector("text=Accetto: aggiungi ai miei appuntamenti", timeout=5000)
        kb.append("proposta mostrata senza clic aggiuntivi (ricerca automatica)")
        focused_main = page.evaluate("() => document.activeElement && document.activeElement.id")
        kb.append(f"focus dopo cambio pagina: #{focused_main}")
        for i in range(40):
            page.keyboard.press("Tab")
            t = page.evaluate("() => document.activeElement && document.activeElement.textContent.trim()")
            if t and t.startswith("Accetto"):
                kb.append(f"Tab x{i+1} -> Accetto")
                break
        page.keyboard.press("Enter")
        page.wait_for_timeout(400)
        page.goto(BASE + "/portale/agenda")
        page.wait_for_selector("text=Confermato")
        kb.append("appuntamento presente in 'I miei appuntamenti' dopo conferma da tastiera")
        results["keyboard"] = kb

        # --- axe + reflow + target per pagina, larghezza e vista ---
        for mode in ["standard", "semplice"]:
            for name, path in PAGES:
                for w in WIDTHS:
                    page.set_viewport_size({"width": w, "height": 900})
                    page.goto(BASE + path)
                    page.wait_for_load_state("networkidle")
                    if mode == "semplice" and page.locator("button:has-text('Semplice')[aria-pressed='false']").count():
                        page.locator("button:has-text('Semplice')").first.click()
                        page.wait_for_timeout(150)
                    if mode == "standard" and page.locator("button:has-text('Standard')[aria-pressed='false']").count():
                        page.locator("button:has-text('Standard')").first.click()
                        page.wait_for_timeout(150)
                    m = page.evaluate(MEASURE)
                    v = run_axe(page) if w in (390, 1440) else None
                    results["axe"].append({"mode": mode, "page": name, "width": w, **m, "violations": v})
                    if w in (320, 1440) and name in ("inizio", "incontra", "informazioni", "landing"):
                        page.screenshot(path=str(SHOTS / f"{mode}-{name}-{w}.png"), full_page=True)

        # Zoom 200%: viewport 640 CSS px (equivale a 1280 px al 200%)
        page.set_viewport_size({"width": 640, "height": 450})
        for name, path in PAGES:
            page.goto(BASE + path)
            page.wait_for_load_state("networkidle")
            m = page.evaluate(MEASURE)
            results.setdefault("zoom200", []).append({"page": name, "overflowX": m["overflowX"], "scrollWidth": m["scrollWidth"]})
        results["console_errors"] = errors
        browser.close()
    (OUT / "a11y-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=1))

    # Sintesi
    viol = {}
    for r in results["axe"]:
        for v in r["violations"] or []:
            key = (v["id"], v["impact"], v["help"])
            viol.setdefault(key, []).append(f'{r["mode"]}/{r["page"]}/{r["width"]}')
    print("KEYBOARD:", *results["keyboard"], sep="\n  ")
    print("AXE VIOLATIONS:", len(viol))
    for (i, imp, h), where in viol.items():
        print(f"  {i} [{imp}] {h} -> {len(where)}x e.g. {where[:3]}")
    print("OVERFLOW-X:", [f'{r["mode"]}/{r["page"]}/{r["width"]}' for r in results["axe"] if r["overflowX"]])
    print("ZOOM200 OVERFLOW:", [r["page"] for r in results["zoom200"] if r["overflowX"]])
    st = [(f'{r["mode"]}/{r["page"]}/{r["width"]}', r["smallCount"], r["smallTargets"][:4]) for r in results["axe"] if r["smallCount"]]
    print("SMALL TARGETS (<48px):", len(st))
    for s in st[:12]:
        print("  ", s)
    print("TITLES:", sorted({r["title"] for r in results["axe"]}))
    print("H1 missing:", [f'{r["page"]}' for r in results["axe"] if len(r["h1"]) != 1][:10])
    print("CONSOLE ERRORS:", results["console_errors"][:5])


if __name__ == "__main__":
    main()
