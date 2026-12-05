# Meridian (Omarchy plugin `praxis-dev.meridian`)

Public, open-source fork of Omarchy's built-in Elsewhen world clock
(`/usr/share/omarchy/shell/plugins/panels/elsewhen`). The first commit is the
unmodified upstream import, so `git diff <first-commit>` shows the whole fork.
Keep personal details (names, email, the author's own city list) out of code,
tests, and commits.

## Following upstream

The `upstream` branch holds Elsewhen exactly as Omarchy ships it, one commit
per Omarchy release that changed it; nothing of ours goes there. When a new
Omarchy release changes Elsewhen: check out `upstream`, replace its files with
the new `shell/plugins/panels/elsewhen`, commit as "Import Elsewhen <version>
from Omarchy <release>", then merge `upstream` into `main` and run the tests.
New upstream code can need the new shell (4.6's search needs its `TextField`),
so merge on a side branch before the update and move `main` to it after.

## What differs from upstream

- `Header.qml` replaces `HeroTitle.qml`: sort toggle, globe icon in the corner
- `Sort.js` — the list order; tested with `node --test`, as are `Markets.js` and `Calendar.js`
- `places.json` — bundled GeoNames cities (CC BY 4.0) the search reads first;
  rebuilt with `tools/build-places.py`. The geocoder is asked only when no
  bundled city or zone matches, so results never arrive in two steps
- Panel size (`size` setting: compact, medium, full), stepped from the header
- `locate` setting: marks the row of `hereZone` with `Brackets.qml`,
  which is also the header's selector; `ensureLocated()` adds the row
  when missing, `setZones()` clears the setting when that row is removed
- `Model.js` `NAMED_ZONES` — US zones by name ("Pacific Time"), searchable by abbreviation (pst, mnt)
- The card: a click on a row opens it (`expandedKey` in `Panel.qml`, one at a
  time). `Markets.js` holds the exchange table, the US market's holiday rules
  and the stage countdowns; `Calendar.js` reads clock changes from `zdump` and
  public holidays from Nager.Date. A city's `market: true` shows its market
  line. Rows that are `Model.isNamedZone` get neither market nor holidays
- Storing `market` rebuilds the rows, so `marketFlip` tells the rebuilt row to
  animate the change (`flipHold` in `CityRow.qml`)
- `Panel.qml` — `storedZones` is the saved order and every edit works on it;
  `zones` is what is shown (sorted or not) and is only replaced by `resort()`
- `i18n/` — the plugin's own catalogs, copied from Omarchy's `elsewhen.*`
  keys; new strings are `worldclock.*`
- Own id, IPC target, and data-file paths, so it runs beside the built-in
- The look of the other panels: `Header.qml` is laid out as a `PanelHero`
  (globe, title, the city you are in), the rows are flat with a rule between
  them and the shared cursor (`CursorSurface`) on the hovered or picked one
- One motion per click: a card, the panel's height and the scroll all move in
  `cardTime` on one curve (`followRows()` and `revealRow()` in `Panel.qml`),
  and the little globe turns only after it. Anything new that changes a row's
  height calls `followRows()` and counts in the row's `finalHeight`

## Rules

- Every `Text` sets `textFormat: Text.PlainText`.
- Strings go through the plugin's `Commons.Translations`, never `Commons.I18n.t`.
- Row indexes from the list are indexes into `zones`; map them with
  `storedIndex()` before editing `storedZones`.
- Never edit `/usr/share/omarchy`.
- QML and JS changes need `omarchy restart shell`; the symlinked folder is not hot-reloaded.

## Checks

```bash
node --test tests/ && omarchy plugin validate .
omarchy-shell praxis-dev.meridian sort asc && omarchy-shell praxis-dev.meridian times
```

`omarchy plugin validate` rejects the symlink in `~/.config/omarchy/plugins`;
run it on this folder.
