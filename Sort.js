// The order the list shows its cities in. "manual" is the stored order, the
// one dragging rows arranges; "asc" and "desc" follow each city's date and
// time together: "asc" starts with the city furthest ahead, the first to reach
// each new day, and "desc" with the one furthest behind.

var MODES = ["manual", "asc", "desc"]

function normalize(mode) {
  var text = String(mode === undefined || mode === null ? "" : mode).toLowerCase()
  return MODES.indexOf(text) >= 0 ? text : "manual"
}

function next(mode) {
  return MODES[(MODES.indexOf(normalize(mode)) + 1) % MODES.length]
}

// Minutes the city's clock runs ahead of UTC, or null before that is known.
// Cities share one instant, so this alone orders their dates and times.
function offsetOf(zone, probe) {
  var known = zone && probe ? probe[zone.id] : null
  var offset = known ? Number(known.offsetMinutes) : NaN
  return isFinite(offset) ? Math.round(offset) : null
}

// `zones` itself in manual order, else a sorted copy holding the same row
// objects. Cities on one time keep their stored order, and cities whose offset
// is not known yet wait at the end in it, whichever way the sort runs.
function sorted(zones, probe, nowMs, mode) {
  var list = zones || []
  var order = normalize(mode)
  if (order === "manual" || list.length < 2) return list
  var keyed = list.map(function(zone, index) {
    return { zone: zone, index: index, offset: offsetOf(zone, probe) }
  })
  var sign = order === "desc" ? 1 : -1
  keyed.sort(function(a, b) {
    if (a.offset === null || b.offset === null) {
      if (a.offset !== b.offset) return a.offset === null ? 1 : -1
      return a.index - b.index
    }
    if (a.offset !== b.offset) return sign * (a.offset - b.offset)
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
    offsetOf: offsetOf,
    sorted: sorted,
    sameList: sameList
  }
}
