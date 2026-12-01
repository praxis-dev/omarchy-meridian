# Meridian: a world clock for Omarchy

A world clock for the [Omarchy](https://omarchy.org/) bar: the time in several
cities at once, each over a strip of its daylight, and a globe to spin.

It is a fork of **Elsewhen** by Jason Fried, the world clock that ships with
Omarchy, with a plainer panel and a sortable list:

- No title and no "It's … here" line: the panel opens straight onto the cities
- The globe sits in the panel's top corner; click it for the big globe
- A sort toggle: your own order, furthest ahead first, or furthest behind first
- A 24h / AM/PM switch beside it
- A pair of small brackets beside the globe marks the row of the city you are in: corner
  brackets round it. Turned on, it adds that city when
  the list lacks it; remove the row and it turns itself off. The city is the
  one set with `w`, else your time zone's own, so nothing is looked up online
- The big globe shades its night side, darkening through the twilights
- A size switch: compact (a third of the screen), medium (two thirds) or full
  height; a list taller than its size scrolls
- US time zones by name: search `pst`, `mnt`, `est` or "Pacific" to add
  Pacific Time and the others beside your cities
- City search answers at once and offline, from a bundled list of 34,000 cities
- Click a city to open its card: the next clock change there, the next public
  holiday, and a checkbox for the local stock market's hours
- Market hours, once checked, are drawn in grey under the city's daylight
  strip: pre-market as a fine line, the regular session as a slim bar, after
  hours as a serrated line, a tick between stages. The stage running now, the
  one under the sun marker, is gold, beside its name and "Regular in 49m".
  The open card lists every stage with the time until it starts or ends
- A named time zone (Pacific Time) has a clock change on its card and nothing
  else: no market, no holidays

Everything else is Elsewhen's: weather, the daylight strip, scrubbing a strip
to shift every clock, the people in each city, and the globe.

![The panel: one row per city, each with its weather, time and daylight strip](preview.png)

## Install

```bash
omarchy plugin add https://github.com/praxis-dev/omarchy-meridian --enable
```

It can sit beside the built-in Elsewhen or replace it. To carry your cities
over, rename the `omarchy.elsewhen` entry in `~/.config/omarchy/shell.json` to
`praxis-dev.meridian`; the settings are the same.

## Remove

```bash
omarchy plugin remove praxis-dev.meridian
```

That disables the plugin and deletes its folder; nothing else on the system is
changed.

## Sorting

Click the toggle at the top of the panel, or press `s`, to step through:

| Order | Setting | What it does |
|-------|---------|--------------|
| Manual order | `"sort": "manual"` | The order you drag the rows into |
| Furthest ahead first | `"sort": "asc"` | By date and time, from the city furthest ahead (the first into each new day) |
| Furthest behind first | `"sort": "desc"` | The reverse, from the city furthest behind |

The sort follows the date and the time together, so a city already on tomorrow
sorts ahead of every city still on today. Rows can only be dragged in manual
order, and sorting never changes the order you arranged.

```bash
omarchy-shell praxis-dev.meridian sort asc     # or desc, manual
omarchy-shell praxis-dev.meridian size compact # or medium, full
omarchy-shell praxis-dev.meridian locate on    # or off
omarchy-shell praxis-dev.meridian toggle
```

## Markets and holidays

Exchange hours are a bundled table (`Markets.js`) of about 35 exchanges, in
each exchange's own time, weekdays only. A US city follows NYSE and Nasdaq,
with their holidays and 13:00 early closes worked out by rule. For other
exchanges only the country's public holidays are known, and an exchange does
not keep all of them, so on such a day the row says "holiday, hours may
differ" and keeps counting. Exchanges move their hours now and then; correct
the table when one does.

Clock changes come from the system's zone database (`zdump`), so countdowns
across a change land on the right hour. Public holidays come from
[Nager.Date](https://date.nager.at/) by country and are kept on disk for a
month.

```bash
omarchy-shell praxis-dev.meridian market "New York" on   # or off
```

## Keys

`↑` `↓` pick a city, `←` `→` shift the clocks an hour, `Space` opens the globe,
`s` sorts, `l` marks where you are, `z` steps the panel size, `a` adds a city, `Return` opens the picked city's card, `m` shows its market hours, `p` edits who is there, `w` sets where you are,
`h` returns to home, `t` flips 12/24-hour, `Alt+T` flips °F/°C, `r` refreshes.

## Network

Like Elsewhen, the panel looks up city coordinates and weather from
[Open-Meteo](https://open-meteo.com/) while it is open, and fetches a GitHub
profile and avatar for any `@handle` you add to a city. City search reads the
bundled `places.json` and asks Open-Meteo only for a name it does not hold. Public
holidays are fetched from Nager.Date, one request per country and year, which
sends the country code and nothing else.

## Data

`places.json` is built by `tools/build-places.py` from the
[GeoNames](https://www.geonames.org/) `cities15000` list, licensed
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Development

```bash
node --test tests/
omarchy plugin validate .
```

## License

MIT. Elsewhen is by Jason Fried and ships with Omarchy, both MIT.
