"""Sequenza di immagini di backup della demo, catturata dalla build reale (contesto pulito, dati sintetici).
Uso: python3 -I docs/demo-video/record_demo.py http://localhost:5173 docs/demo-video
Il video (record_video_dir) richiederebbe l'ffmpeg di Playwright, non installato: per questo si salvano immagini numerate.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE, OUT = sys.argv[1], Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        ctx = browser.new_context(locale="it-IT", timezone_id="Europe/Rome", viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        frames = []

        def pause(ms=300):
            page.wait_for_timeout(ms)

        def shot(name):
            page.wait_for_timeout(300)
            path = OUT / f"{len(frames) + 1:02d}-{name}.png"
            page.screenshot(path=str(path))
            frames.append(path.name)

        def enter_as(name):
            page.goto(BASE + "/accesso")
            pause(800)
            page.locator(f"text={name}").first.click()
            page.wait_for_url("**/portale")
            pause(900)

        def nav(label):
            page.locator("nav[aria-label='Navigazione principale']").get_by_role("link", name=label, exact=True).click()
            pause(1200)

        page.goto(BASE + "/")
        shot("landing")
        enter_as("Giovanni, 85 anni")
        nav("Proponi")
        page.get_by_role("button", name="Compila con l’esempio").click()
        shot("giovanni-proponi-testo")
        page.get_by_role("button", name="Prepara la proposta").click()
        page.get_by_text("Controlla prima di pubblicare").scroll_into_view_if_needed()
        shot("giovanni-interessi-riconosciuti")
        page.get_by_role("button", name="Pubblica la proposta").scroll_into_view_if_needed()
        shot("giovanni-spazio-orario-conteggi")
        page.get_by_role("button", name="Pubblica la proposta").click()
        shot("giovanni-pubblicata")

        enter_as("Sara, 22 anni")
        nav("Esplora")
        shot("sara-esplora-suggerimento")
        page.get_by_role("button", name="Partecipo", exact=True).first.click()
        shot("sara-conferma")
        page.get_by_role("button", name="Sì, partecipo").click()
        shot("sara-partecipa")

        enter_as("Paolo, 45 anni")
        nav("Esplora")
        shot("paolo-esplora-puoi-dare-una-mano")
        page.get_by_role("button", name="Partecipo", exact=True).first.click()
        pause(800)
        page.get_by_role("button", name="Sì, partecipo").click()
        pause(1200)
        nav("La mia settimana")
        page.get_by_role("button", name="Posso portare del materiale").click()
        shot("paolo-messaggio-strutturato")

        enter_as("Giovanni, 85 anni")
        nav("La mia settimana")
        shot("giovanni-settimana-partecipanti")
        page.get_by_role("button", name="Cambia orario").click()
        page.get_by_role("button", name="Sì, cambia orario").click()
        shot("giovanni-nuovo-orario-riconferma")
        nav("Come funziona")
        page.locator("summary").first.click()
        page.get_by_role("heading", name="Registro delle operazioni").scroll_into_view_if_needed()
        shot("registro-regole")

        ctx.close()
        browser.close()
        print("FRAMES:", len(frames), *frames, sep="\n  ")


if __name__ == "__main__":
    main()
