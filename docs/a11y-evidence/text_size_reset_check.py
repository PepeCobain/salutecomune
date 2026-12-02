"""Opzione Testo più grande: attivazione, persistenza su altre pagine e effetto di Ricomincia da capo (resetDemo).
Uso: python3 -I text_size_reset_check.py  (server su http://localhost:5173). Cancella i dati della demo nel contesto di prova."""
from playwright.sync_api import sync_playwright
B="http://localhost:5173"
PREF = """() => new Promise(res => { const r = indexedDB.open('salutecomune-demo-v2');
  r.onsuccess = () => { const q = r.result.transaction('prefs').objectStore('prefs').get('textSize');
  q.onsuccess = () => res(q.result ? q.result.value : null); }; })"""
FONT = "() => getComputedStyle(document.documentElement).fontSize"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_context(locale="it-IT", viewport={"width":390,"height":900}).new_page()
    pg.goto(B+"/accessibilita"); pg.wait_for_selector("text=Testo più grande")
    pg.get_by_label("Testo più grande").check(); pg.wait_for_timeout(300)
    print("dopo attivazione (pagina pubblica):", pg.evaluate(FONT), pg.evaluate(PREF))
    pg.goto(B+"/"); pg.wait_for_load_state("networkidle"); print("landing:", pg.evaluate(FONT))
    pg.goto(B+"/accessibilita"); pg.locator("button:has-text('Ricomincia da capo')").click()
    pg.locator("button:has-text('Sì, cancella')").click()
    pg.wait_for_function("() => location.pathname === '/'"); pg.wait_for_timeout(300)
    print("dopo reset:", pg.evaluate(FONT), pg.evaluate(PREF))
    pg.reload(); pg.wait_for_load_state("networkidle"); print("dopo reset + ricarica:", pg.evaluate(FONT))
    pg.goto(B+"/accessibilita"); print("checkbox dopo reset:", pg.get_by_label("Testo più grande").is_checked())
    b.close()
