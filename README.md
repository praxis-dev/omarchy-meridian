# World Clock for Omarchy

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

Everything else is Elsewhen's: weather, sunrise and sunset, scrubbing a strip
to shift every clock, the people in each city, and the globe.

![The panel: one row per city, each with its weather, time and daylight strip](preview.png)

## Install

```bash
omarchy plugin add https://github.com/praxis-dev/omarchy-world-clock --enable
```

It can sit beside the built-in Elsewhen or replace it. To carry your cities
over, rename the `omarchy.elsewhen` entry in `~/.config/omarchy/shell.json` to
`praxis-dev.world-clock`; the settings are the same.

## Remove

```bash
omarchy plugin remove praxis-dev.world-clock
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
omarchy-shell praxis-dev.world-clock sort asc     # or desc, manual
omarchy-shell praxis-dev.world-clock size compact # or medium, full
omarchy-shell praxis-dev.world-clock locate on    # or off
omarchy-shell praxis-dev.world-clock toggle
```

## Keys

`↑` `↓` pick a city, `←` `→` shift the clocks an hour, `Space` opens the globe,
`s` sorts, `l` marks where you are, `z` steps the panel size, `a` adds a city, `p` edits who is there, `w` sets where you are,
`h` returns to home, `t` flips 12/24-hour, `Alt+T` flips °F/°C, `r` refreshes.

## Network

Like Elsewhen, the panel looks up city coordinates and weather from
[Open-Meteo](https://open-meteo.com/) while it is open, and fetches a GitHub
profile and avatar for any `@handle` you add to a city. City search reads the
bundled `places.json` and asks Open-Meteo only for a name it does not hold.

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
