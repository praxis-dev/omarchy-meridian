// What the calendar holds for a place: when its clocks next change, read from
// the system's zone database with `zdump`, and its public holidays, fetched by
// country from Nager.Date and kept on disk for a month.

var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
var SAFE_ZONE = /^[A-Za-z][A-Za-z0-9_+\-\/]*$/

function pad2(n) { return (n < 10 ? "0" : "") + n }

// "2026-12-01" from { year, month (0-based), day }.
function dateKey(parts) {
  return parts.year + "-" + pad2(parts.month + 1) + "-" + pad2(parts.day)
}

// ---- clock changes

// argv listing every offset change of these zones from this year to the end
// of the next. Zones are arguments, and none may read as an option.
function transitionsCommand(ids, year) {
  var zones = (ids || []).filter(function(id) { return SAFE_ZONE.test(String(id)) })
  return ["zdump", "-V", "-c", year + "," + (year + 2)].concat(zones)
}

// zdump prints the second before and the second of each change:
//   "Zone  Sun Mar  8 07:00:00 2026 UT = Sun Mar  8 03:00:00 2026 EDT isdst=1 gmtoff=-14400"
// -> { zone: [{ at, from, to }] }, offsets in minutes, oldest first. A change
// of name alone, with the offset as it was, is not a change of the clock.
function parseTransitions(text) {
  var out = {}
  var last = {}
  var lines = String(text || "").split("\n")
  var shape = /^(\S+)\s+\w{3} (\w{3})\s+(\d+) (\d{2}):(\d{2}):(\d{2}) (\d{4}) UT = .* gmtoff=(-?\d+)$/
  for (var i = 0; i < lines.length; i++) {
    var m = shape.exec(lines[i].trim())
    if (!m) continue
    var zone = m[1]
    var at = Date.UTC(Number(m[7]), MONTHS.indexOf(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]))
    var offset = Math.round(Number(m[8]) / 60)
    if (!out[zone]) out[zone] = []
    if (last[zone] !== undefined && last[zone] !== offset) out[zone].push({ at: at, from: last[zone], to: offset })
    last[zone] = offset
  }
  return out
}

// A zone's offset at an instant: `current` is the probed one, for a zone
// whose changes are not known.
function offsetAt(transitions, ms, current) {
  var list = transitions || []
  if (list.length === 0) return current
  var out = list[0].from
  for (var i = 0; i < list.length && list[i].at <= ms; i++) out = list[i].to
  return out
}

// The next change after `nowMs`: { at, minutes } with minutes > 0 when the
// clocks go forward; null when none is ahead.
function nextChange(transitions, nowMs) {
  var list = transitions || []
  for (var i = 0; i < list.length; i++)
    if (list[i].at > nowMs) return { at: list[i].at, minutes: list[i].to - list[i].from, to: list[i].to }
  return null
}

// ---- countries

// The country a zone belongs to, from zone.tab ("PA\t+0858-07932\tAmerica/Panama").
function zoneCountry(tabText, zone) {
  var lines = String(tabText || "").split("\n")
  for (var i = 0; i < lines.length; i++) {
    if (lines[i].charAt(0) === "#") continue
    var parts = lines[i].split("\t")
    if (parts.length >= 3 && parts[2] === zone) return /^[A-Z]{2}$/.test(parts[0]) ? parts[0] : ""
  }
  return ""
}

// ---- public holidays

// argv that prints each "CC:YEAR" list, fetching the ones missing from the
// cache or a month old. Downloads land in a temporary file in a private
// directory and are renamed into place. Each answer follows a line "\036CC".
function holidaysCommand(keys) {
  var script = [
    'dir="${XDG_CACHE_HOME:-$HOME/.cache}/omarchy/meridian/holidays"',
    'mkdir -p "$dir" && chmod 700 "$dir" || exit 0',
    'for key; do',
    '  cc=${key%%:*} year=${key##*:} file="$dir/${key/:/-}.json"',
    '  if [[ ! -s $file || -n $(find "$file" -mmin +43200) ]]; then',
    '    tmp=$(mktemp "$dir/.fetch.XXXXXX") || continue',
    '    if curl -fsS --max-time 8 --proto =https -o "$tmp" --url "https://date.nager.at/api/v3/PublicHolidays/$year/$cc"; then',
    '      mv -f "$tmp" "$file"',
    '    else',
    '      rm -f "$tmp"',
    '    fi',
    '  fi',
    '  [[ -s $file ]] && { printf "\\036%s\\n" "$cc"; cat "$file"; printf "\\n"; }',
    'done',
    'true'
  ].join("\n")
  var valid = (keys || []).filter(function(key) { return /^[A-Z]{2}:\d{4}$/.test(String(key)) })
  return ["bash", "-c", script, "bash"].concat(valid)
}

// -> { CC: { "2026-12-25": "Christmas Day" } }: nationwide public holidays
// only, merged over the years asked for. Names are the service's English ones.
function parseHolidays(text) {
  var out = {}
  var blocks = String(text || "").split("\u001e")
  for (var i = 0; i < blocks.length; i++) {
    var cut = blocks[i].indexOf("\n")
    if (cut < 0) continue
    var cc = blocks[i].slice(0, cut).trim()
    if (!/^[A-Z]{2}$/.test(cc)) continue
    var list
    try { list = JSON.parse(blocks[i].slice(cut + 1)) } catch (e) { continue }
    if (!Array.isArray(list)) continue
    if (!out[cc]) out[cc] = {}
    for (var j = 0; j < list.length; j++) {
      var h = list[j]
      if (!h || !/^\d{4}-\d{2}-\d{2}$/.test(String(h.date)) || h.global !== true) continue
      if (!Array.isArray(h.types) || h.types.indexOf("Public") < 0) continue
      var name = String(h.name || "").replace(/\s+/g, " ").trim()
      if (name !== "" && !out[cc][h.date]) out[cc][h.date] = name
    }
  }
  return out
}

// The holiday on `today` and the first one after it, from a { date: name } map.
function holidaysAround(map, today) {
  var out = { today: "", next: null }
  if (!map) return out
  if (map[today]) out.today = map[today]
  var dates = Object.keys(map).sort()
  for (var i = 0; i < dates.length; i++) {
    if (dates[i] <= today) continue
    var p = dates[i].split("-")
    out.next = { date: dates[i], name: map[dates[i]], year: Number(p[0]), month: Number(p[1]) - 1, day: Number(p[2]) }
    break
  }
  return out
}

if (typeof module !== "undefined") {
  module.exports = {
    dateKey: dateKey,
    transitionsCommand: transitionsCommand,
    parseTransitions: parseTransitions,
    offsetAt: offsetAt,
    nextChange: nextChange,
    zoneCountry: zoneCountry,
    holidaysCommand: holidaysCommand,
    parseHolidays: parseHolidays,
    holidaysAround: holidaysAround
  }
}
