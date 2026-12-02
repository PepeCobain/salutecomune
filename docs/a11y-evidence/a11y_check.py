"""Controllo accessibilità automatico di SaluteComune, percorso Activity First (axe-core + reflow + target + tastiera).
Le pagine del portale sono controllate con il profilo di Giovanni (organizzatore) dopo il percorso da tastiera.
Dalle 14:00 del 2/12/2026: axe su tutte e 4 le larghezze delle pagine (gli stati dinamici restano a 390 e 1440),
campo `axeWidths` calcolato dai dati, pagina "luoghi" e passaggio con l'opzione "Testo più grande" (mode "testo-grande").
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
    ("progetto", "/progetto"),
    ("inizio", "/portale"),
    ("esplora", "/portale/esplora"),
    ("proponi", "/portale/proponi"),
    ("settimana", "/portale/settimana"),
    ("informazioni", "/portale/servizi"),
    ("luoghi", "/portale/luoghi"),
    ("interessi", "/portale/interessi"),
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

        # --- Percorso Giovanni -> Sara solo da tastiera (stato pulito) ---
        kb = []
        page.set_viewport_size({"width": 1280, "height": 900})

        def tab_to(prefix, limit=60, exact=False):
            for i in range(limit):
                page.keyboard.press("Tab")
                t = page.evaluate("() => document.activeElement && document.activeElement.textContent.trim()")
                if t and (t == prefix if exact else t.startswith(prefix)):
                    kb.append(f"Tab x{i+1} -> {prefix}")
                    return
            raise RuntimeError(f"tastiera: '{prefix}' non raggiunto, ultimo: {t!r} su {page.url}")

        # Un errore nel percorso non interrompe gli altri controlli: viene registrato come FAIL.
        try:
            page.goto(BASE + "/accesso")
            page.wait_for_selector("text=Giovanni, 85 anni")
            tab_to("Giovanni")
            outline = page.evaluate("() => getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth")
            kb.append(f"focus visibile: {outline}")
            page.keyboard.press("Enter")
            page.wait_for_function("() => location.pathname === '/portale'", timeout=8000)
            tab_to("Proponi", exact=True)
            page.keyboard.press("Enter")
            page.wait_for_function("() => location.pathname === '/portale/proponi'", timeout=8000)
            # Il nuovo contenuto arriva dopo il cambio di indirizzo: si aspetta il suo h1 prima di premere Tab.
            page.wait_for_function("() => (document.querySelector('main h1')?.textContent || '').trim() === 'Proponi'", timeout=8000)
            page.wait_for_timeout(300)
            kb.append(f"focus dopo cambio pagina: #{page.evaluate('() => document.activeElement && document.activeElement.id')}")
            tab_to("Compila con l")
            page.keyboard.press("Enter")
            tab_to("Prepara la proposta")
            page.keyboard.press("Enter")
            page.wait_for_selector("text=Controlla prima di pubblicare")
            page.wait_for_timeout(200)
            kb.append(f"focus dopo anteprima: {page.evaluate('() => document.activeElement && document.activeElement.textContent.trim()')}")
            tab_to("Pubblica la proposta")
            page.keyboard.press("Enter")
            page.wait_for_selector("text=Proposta pubblicata")
            kb.append("proposta pubblicata solo dopo 'Pubblica la proposta'")
            page.goto(BASE + "/accesso")
            page.wait_for_selector("text=Sara, 22 anni")
            tab_to("Sara")
            page.keyboard.press("Enter")
            page.wait_for_function("() => location.pathname === '/portale'", timeout=8000)
            tab_to("Esplora", exact=True)
            page.keyboard.press("Enter")
            page.wait_for_function("() => location.pathname === '/portale/esplora'", timeout=8000)
            page.wait_for_function("() => (document.querySelector('main h1')?.textContent || '').trim() === 'Esplora'", timeout=8000)
            first = page.locator("main h3").first.text_content()
            kb.append(f"primo suggerimento per Sara: {first}")
            tab_to("Partecipo", exact=True)
            card = page.evaluate("() => document.activeElement.closest('div.rounded-2xl')?.querySelector('h3')?.textContent")
            page.keyboard.press("Enter")
            page.wait_for_timeout(200)
            kb.append(f"'Partecipo' su: {card}; focus dopo Enter: {page.evaluate('() => document.activeElement.tagName')}")
            tab_to("Sì, partecipo")
            page.keyboard.press("Enter")
            page.wait_for_selector("text=La trovi in La mia settimana", timeout=8000)
            page.goto(BASE + "/portale/settimana")
            page.get_by_text(card or "Ripariamo le biciclette insieme").first.wait_for(timeout=8000)
            kb.append(f"attività '{card}' presente in 'La mia settimana' dopo conferma da tastiera")
        except Exception as exc:  # noqa: BLE001
            kb.append(f"FAIL percorso tastiera su {page.url}: {str(exc).splitlines()[0][:160]}")
            page.screenshot(path=str(SHOTS / "keyboard-fail.png"), full_page=True)
        results["keyboard"] = kb
        print("KEYBOARD (subito):", *kb, sep="\n  ", file=sys.stderr, flush=True)

        def login(name):
            page.goto(BASE + "/accesso")
            page.locator(f"text={name}").first.click()
            page.wait_for_function("() => location.pathname === '/portale'", timeout=8000)

        # Dal 2/12/2026 non c'è più il selettore Standard/Semplice: una sola vista, etichettata "unica".
        mode = "unica"

        # --- Stati con contenuto dinamico: anteprima della proposta (Giovanni) e settimana di chi partecipa (Sara) ---
        if True:
            for w in (390, 1440):
                page.set_viewport_size({"width": w, "height": 900})
                login("Sara, 22 anni")
                page.goto(BASE + "/portale/settimana")
                page.wait_for_load_state("networkidle")
                if page.locator("text=Avvisa chi organizza").count() == 0:
                    # Se il percorso da tastiera non ha completato l'adesione, Sara aderisce con un clic (registrato).
                    page.goto(BASE + "/portale/esplora")
                    page.locator("button:text-is('Partecipo')").first.click()
                    page.locator("button:has-text('Sì, partecipo')").click()
                    page.wait_for_selector("text=La trovi in La mia settimana", timeout=8000)
                    kb.append(f"adesione di Sara completata con un clic (fallback), larghezza {w}")
                    page.goto(BASE + "/portale/settimana")
                page.wait_for_selector("text=Avvisa chi organizza")
                m = page.evaluate(MEASURE)
                results["axe"].append({"mode": mode, "page": "settimana-partecipante", "width": w, **m, "violations": run_axe(page)})
                page.goto(BASE + "/portale/esplora")
                page.wait_for_selector("text=Segnala un problema")
                page.locator("button:has-text('Segnala un problema')").nth(1).click()
                page.wait_for_selector("text=Invia la segnalazione")
                m = page.evaluate(MEASURE)
                results["axe"].append({"mode": mode, "page": "esplora-segnalazione", "width": w, **m, "violations": run_axe(page)})
                login("Giovanni, 85 anni")
                page.goto(BASE + "/portale/proponi")
                page.locator("button:has-text('Compila con l')").click()
                page.locator("button:has-text('Prepara la proposta')").click()
                page.wait_for_selector("text=Pubblica la proposta")
                m = page.evaluate(MEASURE)
                results["axe"].append({"mode": mode, "page": "proponi-anteprima", "width": w, **m, "violations": run_axe(page)})
                if w == 390:
                    page.screenshot(path=str(SHOTS / f"{mode}-proponi-anteprima-{w}.png"), full_page=True)

        # --- axe + reflow + target per pagina, larghezza e vista ---
        if True:
            for name, path in PAGES:
                for w in WIDTHS:
                    page.set_viewport_size({"width": w, "height": 900})
                    page.goto(BASE + path)
                    page.wait_for_load_state("networkidle")
                    m = page.evaluate(MEASURE)
                    v = run_axe(page)
                    results["axe"].append({"mode": mode, "page": name, "width": w, **m, "violations": v})
                    if w in (320, 1440) and name in ("inizio", "esplora", "proponi", "settimana", "informazioni", "landing", "progetto"):
                        page.screenshot(path=str(SHOTS / f"{mode}-{name}-{w}.png"), full_page=True)

        # --- Opzione "Testo più grande": attivata dalla pagina Accessibilità, persistenza e reflow ---
        ts = {}
        page.set_viewport_size({"width": 390, "height": 900})
        page.goto(BASE + "/portale/accessibilita")
        page.wait_for_selector("text=Testo più grande")
        ts["rootFontPrima"] = page.evaluate("() => getComputedStyle(document.documentElement).fontSize")
        b0 = page.locator("button:has-text('Ricomincia da capo')").bounding_box()
        ts["altezzaPulsanteNormale"] = round(b0["height"]) if b0 else None
        box = page.get_by_label("Testo più grande")
        box.check()
        page.wait_for_timeout(300)
        ts["rootFontDopo"] = page.evaluate("() => getComputedStyle(document.documentElement).fontSize")
        ts["salvato"] = page.evaluate("""() => new Promise(res => { const r = indexedDB.open('salutecomune-demo-v2');
          r.onsuccess = () => { const q = r.result.transaction('prefs').objectStore('prefs').get('textSize');
          q.onsuccess = () => res(q.result ? q.result.value : null); q.onerror = () => res('errore'); }; r.onerror = () => res('errore'); })""")
        # Dimensione della radice nel momento in cui React inserisce il primo nodo (prima del primo paint): niente salto.
        ctx.add_init_script("""window.__firstRenderFont = null; new MutationObserver((m, o) => {
          const r = document.getElementById('root'); if (r && r.childElementCount) {
          window.__firstRenderFont = getComputedStyle(document.documentElement).fontSize
            + (document.documentElement.classList.contains('testo-grande') ? ' classe testo-grande presente' : ' classe assente');
          o.disconnect(); } })
          .observe(document, {childList: true, subtree: true});""")
        page.reload()
        page.wait_for_selector("text=Testo più grande")
        ts["rootFontAlPrimoRender"] = page.evaluate("() => window.__firstRenderFont")
        ts["rootFontDopoRicarica"] = page.evaluate("() => getComputedStyle(document.documentElement).fontSize")
        ts["checkboxDopoRicarica"] = page.get_by_label("Testo più grande").is_checked()
        btn = page.locator("button:has-text('Ricomincia da capo')").bounding_box()
        ts["altezzaPulsanteTestoGrande"] = round(btn["height"]) if btn else None
        for name, path in PAGES:
            for w in (320, 390):
                page.set_viewport_size({"width": w, "height": 900})
                page.goto(BASE + path)
                page.wait_for_load_state("networkidle")
                m = page.evaluate(MEASURE)
                v = run_axe(page) if w == 390 else None
                results["axe"].append({"mode": "testo-grande", "page": name, "width": w, **m, "violations": v})
                if w == 320 and name in ("inizio", "esplora", "luoghi", "accessibilita-pubblica"):
                    page.screenshot(path=str(SHOTS / f"testo-grande-{name}-{w}.png"), full_page=True)
        page.set_viewport_size({"width": 390, "height": 900})
        page.goto(BASE + "/portale/accessibilita")
        page.get_by_label("Testo più grande").uncheck()
        page.wait_for_timeout(300)
        ts["rootFontDopoDisattivazione"] = page.evaluate("() => getComputedStyle(document.documentElement).fontSize")
        results["textSize"] = ts

        # Zoom 200%: viewport 640 CSS px (equivale a 1280 px al 200%)
        page.set_viewport_size({"width": 640, "height": 450})
        for name, path in PAGES:
            page.goto(BASE + path)
            page.wait_for_load_state("networkidle")
            m = page.evaluate(MEASURE)
            results.setdefault("zoom200", []).append({"page": name, "overflowX": m["overflowX"], "scrollWidth": m["scrollWidth"]})
        results["console_errors"] = errors
        browser.close()
    # Larghezze dove axe è stato davvero eseguito (calcolate dai dati, non dichiarate)
    results["axeWidths"] = sorted({r["width"] for r in results["axe"] if r["violations"] is not None})
    (OUT / "a11y-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=1))

    # Sintesi
    viol = {}
    for r in results["axe"]:
        for v in r["violations"] or []:
            key = (v["id"], v["impact"], v["help"])
            viol.setdefault(key, []).append(f'{r["mode"]}/{r["page"]}/{r["width"]}')
    print("KEYBOARD:", *results["keyboard"], sep="\n  ")
    ran = [r for r in results["axe"] if r["violations"] is not None]
    print("AXE ANALYSES:", len(ran), "AXE WIDTHS:", results["axeWidths"],
          "MODES:", sorted({r["mode"] for r in ran}))
    print("TEXT SIZE:", results.get("textSize"))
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
