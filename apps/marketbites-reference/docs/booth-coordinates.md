# Consolidated booth coordinates

The final coordinate list from the PDF/map review is stored in [`../data/booth-coordinates.csv`](../data/booth-coordinates.csv). It contains 17 entries and Google Maps links for each.

## Source and limitations

- Source plan: `Plan-WM-26-Final.pdf`, titled **Bonner Weihnachtsmarkt 2026** (originally supplied at `/Users/mdl/Downloads/Plan-WM-26-Final.pdf`). Stand numbers refer to that plan, not necessarily the app's existing identifiers.
- Coordinates are estimated booth centres in decimal latitude/longitude (WGS84), derived from the plan and map references, then corrected through user review of Google Maps pins and annotated screenshots.
- `visually_checked`: the user accepted the pin's approximate position. This is not an on-site GPS measurement or surveyed location.
- `best_guess`: not individually confirmed. Stands **29, 70, 77, and 117** have this status. Stand 117 (Schwarzwaldgrill) is estimated relative to the reviewed stand 116; stand 29 (Verpoorten Eierpunsch) is estimated near the Sterntor using the PDF and the reviewed stand 59 as references.
- Accuracy has not been measured. Five decimal places are retained to reproduce the reviewed pins, not to imply metre-level accuracy.
- The 14 `Ausschank` entries identify drinks-service stands; the plan does not establish that every one serves Glühwein. Stand **70**, Zum Kupferkessel, is an additional restaurant candidate (`Restauration`), not an explicitly labelled Ausschank.
- User corrections are incorporated for stands **8, 39, 59, 65, and 156**; superseded estimates should not be used.
- `scripts/build.mjs` joins this CSV to the directory snapshot at build time. All 17 app stands now have positions; `data/stands.json` remains the unchanged source snapshot.
