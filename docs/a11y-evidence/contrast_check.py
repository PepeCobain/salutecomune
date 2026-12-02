"""Verifica del contrasto di SaluteComune con la formula WCAG della luminanza relativa (WCAG 2.x, 1.4.3 e 1.4.11).

Due controlli:
1. Statico: legge i token @theme di src/styles.css e misura le coppie testo/fondo e bordo/fondo usate nel codice.
2. Sul DOM renderizzato (se si passa base_url): per ogni elemento con testo visibile prende colore e fondo
   effettivo (risalendo gli antenati e componendo la trasparenza) e misura il rapporto; poi i bordi di
   input, checkbox, radio e pulsanti con bordo rispetto al fondo su cui stanno.
Soglie: testo 4,5:1 (3:1 per testo grande: >= 24 px, o >= 18,66 px in grassetto); bordi, focus e controlli 3:1.
Non sostituisce una revisione manuale: immagini di sfondo, gradienti e stati hover non sono misurati.

Uso: python3 -I contrast_check.py <styles.css> <out_dir> [base_url]
"""
import json
import re
import sys
from pathlib import Path


def channel(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def luminance(rgb):
    r, g, b = (channel(x) for x in rgb[:3])
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def to_hex(rgb):
    return "#" + "".join(f"{round(x):02X}" for x in rgb[:3])


# Coppie usate nel codice (classi Tailwind sui token), con dove compaiono. kind: text = 4,5:1, ui = 3:1.
STATIC_PAIRS = [
    ("testo", "sfondo", "text", "corpo pagina, chip non selezionati in hover"),
    ("testo", "superficie", "text", "card, chip, input"),
    ("muted", "sfondo", "text", "DemoBadge, note su fondo pagina"),
    ("muted", "superficie", "text", "testi secondari nelle card"),
    ("petrolio", "sfondo", "text", "titoli h1"),
    ("petrolio", "superficie", "text", "titoli nelle card"),
    ("primario", "superficie", "text", "pulsante secondario, link"),
    ("primario", "sfondo", "text", "link su fondo pagina"),
    ("primario", "success-bg", "text", "pulsante secondario e ghost in hover"),
    ("testo", "success-bg", "text", "navigazione in hover, Alert success"),
    ("testo", "info-bg", "text", "SafetyNotice, Alert info"),
    ("testo", "warning-bg", "text", "Alert warning"),
    ("testo", "danger-bg", "text", "Alert danger"),
    ("danger", "superficie", "text", "pulsante danger, errori"),
    ("danger", "danger-bg", "text", "pulsante danger in hover"),
    ("superficie", "primario", "text", "pulsante primario, chip selezionati, voce di menu attiva"),
    ("superficie", "primario-scuro", "text", "pulsante primario in hover"),
    ("superficie", "petrolio", "text", "barra 'Prototipo dimostrativo', sezioni scure"),
    ("civico", "superficie", "text", "servizi istituzionali"),
    ("civico", "sfondo", "text", "servizi istituzionali su fondo pagina"),
    ("civico", "civico-bg", "text", "riquadri servizi istituzionali"),
    ("testo", "civico-bg", "text", "riquadri servizi istituzionali"),
    ("superficie", "civico", "text", "eventuale pulsante civico"),
    ("ambra", "ambra-bg", "text", "card 'Oggi per te'"),
    ("testo", "ambra-bg", "text", "card 'Oggi per te'"),
    ("ambra", "superficie", "text", "richiami su card"),
    ("ambra", "sfondo", "text", "richiami su fondo pagina"),
    ("terracotta", "superficie", "text", "accento caldo"),
    ("terracotta", "sfondo", "text", "accento caldo su fondo pagina"),
    ("muted", "ambra-bg", "text", "note secondarie in 'Oggi per te'"),
    ("muted", "civico-bg", "text", "note secondarie nei servizi"),
    ("focus", "sfondo", "ui", "anello di focus su fondo pagina"),
    ("focus", "superficie", "ui", "anello di focus su card"),
    ("focus", "ambra-bg", "ui", "anello di focus in 'Oggi per te'"),
    ("focus", "civico-bg", "ui", "anello di focus nei servizi"),
    ("superficie", "petrolio", "ui", "anello di focus bianco su fondi scuri"),
    ("bordo-forte", "superficie", "ui", "bordo di chip, input, opzione testo grande"),
    ("bordo-forte", "sfondo", "ui", "bordo di chip su fondo pagina"),
    ("primario", "superficie", "ui", "bordo pulsante secondario, chip selezionati"),
    ("primario", "sfondo", "ui", "pulsante primario su fondo pagina"),
    ("danger", "superficie", "ui", "bordo pulsante danger"),
    ("info", "info-bg", "ui", "icona e bordo SafetyNotice"),
    ("ambra", "ambra-bg", "ui", "bordo 'Oggi per te'"),
    ("civico", "civico-bg", "ui", "bordo servizi istituzionali"),
    ("terracotta", "superficie", "ui", "bordo o icona terracotta"),
]


def read_tokens(css_path):
    css = Path(css_path).read_text()
    block = re.search(r"@theme\s*{(.*?)}", css, re.S).group(1)
    return {m.group(1): m.group(2) for m in re.finditer(r"--color-([\w-]+):\s*(#[0-9A-Fa-f]{6})", block)}


def static_check(tokens):
    rows = []
    for fg, bg, kind, where in STATIC_PAIRS:
        if fg not in tokens or bg not in tokens:
            rows.append({"fg": fg, "bg": bg, "kind": kind, "where": where, "ratio": None, "pass": None})
            continue
        r = ratio(hex_rgb(tokens[fg]), hex_rgb(tokens[bg]))
        need = 4.5 if kind == "text" else 3.0
        rows.append({"fg": fg, "fgHex": tokens[fg], "bg": bg, "bgHex": tokens[bg], "kind": kind, "where": where,
                     "ratio": round(r, 2), "min": need, "pass": r >= need})
    return rows


HARVEST = """() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', {willReadFrequently: true});
  const parse = (c) => { cx.clearRect(0,0,1,1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (top, bottom) => { const a = top[3]; return [0,1,2].map(i => top[i]*a + bottom[i]*(1-a)).concat([1]); };
  const effBg = (el) => {
    const layers = []; let hasImage = false;
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') hasImage = true;
      const c = parse(cs.backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
    }
    let bg = [255,255,255,1];
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    return {bg, hasImage};
  };
  const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && el.closest('[aria-hidden="true"]') === null; };
  const label = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ' "' + (el.textContent||'').trim().replace(/\\s+/g,' ').slice(0,40) + '"';
  const text = [];
  for (const el of document.body.querySelectorAll('*')) {
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own || !visible(el)) continue;
    if (el.closest('button:disabled, [aria-disabled="true"]')) continue;
    const cs = getComputedStyle(el);
    const fg = parse(cs.color); const {bg, hasImage} = effBg(el);
    const size = parseFloat(cs.fontSize); const bold = parseInt(cs.fontWeight) >= 700;
    text.push({el: label(el), fg: over(fg, bg), bg, large: size >= 24 || (bold && size >= 18.66), size, hasImage});
  }
  const ui = [];
  for (const el of document.body.querySelectorAll('input, select, textarea, button, a, label')) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el); const bw = parseFloat(cs.borderTopWidth);
    if (!(bw >= 1) || cs.borderTopStyle === 'none') continue;
    const parent = el.parentElement ? effBg(el.parentElement).bg : [255,255,255,1];
    const own = parse(cs.backgroundColor);
    // un bordo serve a riconoscere il controllo solo se il controllo non ha già un fondo pieno contrastato
    ui.push({el: label(el), border: over(parse(cs.borderTopColor), parent), bg: parent, fill: own[3] > 0 ? over(own, parent) : null});
  }
  return {text, ui};
}"""

PAGES = [
    ("landing", "/"), ("accesso", "/accesso"), ("accessibilita-pubblica", "/accessibilita"), ("progetto", "/progetto"),
    ("inizio", "/portale"), ("esplora", "/portale/esplora"), ("proponi", "/portale/proponi"),
    ("settimana", "/portale/settimana"), ("informazioni", "/portale/servizi"), ("luoghi", "/portale/luoghi"),
    ("interessi", "/portale/interessi"), ("come-funziona", "/portale/come-funziona"),
]


def dom_check(base):
    from playwright.sync_api import sync_playwright

    pairs, ui_pairs, fails, ui_fails = {}, {}, [], []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        page = browser.new_page(viewport={"width": 390, "height": 900}, locale="it-IT", reduced_motion="reduce")
        page.goto(base + "/accesso")
        page.locator("text=Giovanni").first.click()
        page.wait_for_function("() => location.pathname === '/portale'", timeout=8000)
        for name, path in PAGES:
            page.goto(base + path)
            page.wait_for_load_state("networkidle")
            data = page.evaluate(HARVEST)
            for t in data["text"]:
                r = ratio(t["fg"], t["bg"])
                key = (to_hex(t["fg"]), to_hex(t["bg"]))
                e = pairs.setdefault(key, {"fg": key[0], "bg": key[1], "ratio": round(r, 2), "count": 0, "pages": set(), "example": t["el"]})
                e["count"] += 1
                e["pages"].add(name)
                need = 3.0 if t["large"] else 4.5
                if r < need:
                    fails.append({"page": name, "el": t["el"], "fg": key[0], "bg": key[1], "ratio": round(r, 2), "min": need, "bgImage": t["hasImage"]})
            for u in data["ui"]:
                r = ratio(u["border"], u["bg"])
                key = (to_hex(u["border"]), to_hex(u["bg"]))
                e = ui_pairs.setdefault(key, {"border": key[0], "bg": key[1], "ratio": round(r, 2), "count": 0, "pages": set(), "example": u["el"]})
                e["count"] += 1
                e["pages"].add(name)
                filled_ok = u["fill"] is not None and ratio(u["fill"], u["bg"]) >= 3.0
                if r < 3.0 and not filled_ok and u["el"].startswith(("input", "select", "textarea")):
                    ui_fails.append({"page": name, "el": u["el"], "border": key[0], "bg": key[1], "ratio": round(r, 2)})
        # anello di focus misurato sul primo elemento raggiunto con Tab nella pagina Accessibilità
        page.goto(base + "/portale/accessibilita")
        page.wait_for_load_state("networkidle")
        focus = []
        for _ in range(40):
            page.keyboard.press("Tab")
            # transition-colors di Tailwind include outline-color: si legge il colore a transizione finita
            page.wait_for_timeout(250)
            f = page.evaluate("""() => { const el = document.activeElement; const cs = getComputedStyle(el);
              return {el: el.tagName.toLowerCase() + ' "' + (el.textContent||'').trim().slice(0,30) + '"', outline: cs.outlineColor, style: cs.outlineStyle, width: cs.outlineWidth}; }""")
            focus.append(f)
            if f["el"].startswith("input"):
                break
        browser.close()
    ser = lambda d: [{**v, "pages": sorted(v["pages"])} for v in sorted(d.values(), key=lambda v: v["ratio"])]
    return {"textPairs": ser(pairs), "uiPairs": ser(ui_pairs), "textFails": fails, "controlBorderFails": ui_fails, "focusSample": focus[-3:]}


def main():
    css, out = sys.argv[1], Path(sys.argv[2])
    base = sys.argv[3] if len(sys.argv) > 3 else None
    tokens = read_tokens(css)
    res = {"tokens": tokens, "static": static_check(tokens)}
    print("STATIC (token):")
    for r in res["static"]:
        flag = "PASS" if r["pass"] else ("N/D" if r["pass"] is None else "FAIL")
        print(f"  {flag} {r['kind']:4} {r['fg']:>12} su {r['bg']:<12} {r['ratio']}:1 (min {r.get('min')}) - {r['where']}")
    if base:
        res["dom"] = dom_check(base)
        d = res["dom"]
        print(f"DOM: {len(d['textPairs'])} coppie testo/fondo distinte, {len(d['uiPairs'])} coppie bordo/fondo")
        for v in d["textPairs"][:12]:
            print(f"  testo {v['fg']} su {v['bg']}: {v['ratio']}:1 x{v['count']} es. {v['example']}")
        print("TEXT FAILS:", len(d["textFails"]))
        for f in d["textFails"][:15]:
            print("  ", f)
        print("CONTROL BORDER FAILS:", len(d["controlBorderFails"]))
        for f in d["controlBorderFails"][:10]:
            print("  ", f)
        print("FOCUS:", d["focusSample"])
    out.mkdir(parents=True, exist_ok=True)
    (out / "contrast-results.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
