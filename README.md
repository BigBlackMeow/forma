# Forma

Domácí trénink bez reklam, bez účtu a bez řečí. Webová aplikace (PWA) pro iPhone.

## Co umí
- **Trénink A / B** se střídají (3× týdně, ~35 min): rozcvička → cviky → protažení
- **Deska na kliky Domyos** podle barev: žlutá = prsa, bílá = ramena, modrá = triceps, červená = záda
- **Automatický progres**: když dáš všechny série, příště je cíl o kousek výš. Po dosažení maxima postoupíš na těžší variantu.
- **Ukázky cviků**: animovaný panáček u každého cviku a úrovně, postup krok za krokem a časté chyby (klepni na „Jak na to“)
- Časovač pauz a výdrží s pípáním, displej během tréninku nezhasne
- Týdenní cíl, série týdnů v řadě, osobní rekordy
- Váha a obvod pasu s grafem
- Data jsou jen v telefonu. Záloha a obnova přes Nastavení.

## Soubory
| Soubor | Co v něm je |
|---|---|
| `program.js` | **Tréninkový plán**: cviky, série, pauzy, úrovně. Tady se dá všechno upravit. |
| `figures.js` | Animované ukázky cviků (pozice panáčka) |
| `app.js` | Logika aplikace |
| `styles.css` | Vzhled |
| `sw.js` | Offline režim. Po změně souborů zvyš číslo v `CACHE = 'forma-v3'`. |
| `tools/make-icons.ps1` | Vygeneruje ikony |

## Spuštění na počítači
```powershell
python -m http.server 8765
```
Pak otevři http://localhost:8765

## Na iPhone
Aplikace musí běžet na adrese s HTTPS (třeba GitHub Pages nebo Netlify, obojí zdarma).
Otevři ji v **Safari** → **Sdílet** → **Přidat na plochu**.
