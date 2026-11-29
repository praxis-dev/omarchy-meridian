// The order the list shows its cities in. "manual" is the stored order, the
// one dragging rows arranges; "asc" and "desc" follow each city's own time of
// day, so the markers on the daylight strips step across the list in a line.

var MODES = ["manual", "asc", "desc"]

function normalize(mode) {
  var text = String(mode === undefined || mode === null ? "" : mode).toLowerCase()
  return MODES.indexOf(text) >= 0 ? text : "manual"
}

function next(mode) {
  return MODES[(MODES.indexOf(normalize(mode)) + 1) % MODES.length]
}

// Minutes since the city's own midnight, or null before its offset is known.
function minuteOfDay(zone, probe, nowMs) {
  var known = zone && probe ? probe[zone.id] : null
  var offset = known ? Number(known.offsetMinutes) : NaN
  var now = Number(nowMs)
  if (!isFinite(offset) || !isFinite(now)) return null
  var minutes = (Math.floor(now / 60000) + Math.round(offset)) % 1440
  return minutes < 0 ? minutes + 1440 : minutes
}

// `zones` itself in manual order, else a sorted copy holding the same row
// objects. Cities on one time keep their stored order, and cities whose offset
// is not known yet wait at the end in it, whichever way the sort runs.
function sorted(zones, probe, nowMs, mode) {
  var list = zones || []
  var order = normalize(mode)
  if (order === "manual" || list.length < 2) return list
  var keyed = list.map(function(zone, index) {
    return { zone: zone, index: index, minutes: minuteOfDay(zone, probe, nowMs) }
  })
  var sign = order === "desc" ? -1 : 1
  keyed.sort(function(a, b) {
    if (a.minutes === null || b.minutes === null) {
      if (a.minutes !== b.minutes) return a.minutes === null ? 1 : -1
      return a.index - b.index
    }
    if (a.minutes !== b.minutes) return sign * (a.minutes - b.minutes)
    return a.index - b.index
  })
  return keyed.map(function(entry) { return entry.zone })
}

// Whether two lists hold the same rows in the same order, so the list is only
// replaced, and its rows rebuilt, when the order really changed.
function sameList(a, b) {
  if (a === b) return true
  if (!a || !b || a.length !== b.length) return false
  for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

if (typeof module !== "undefined") {
  module.exports = {
    MODES: MODES,
    normalize: normalize,
    next: next,
    minuteOfDay: minuteOfDay,
    sorted: sorted,
    sameList: sameList
  }
}
