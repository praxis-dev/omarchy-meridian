// The stock exchange a city trades on and where its day stands: pre-market,
// the regular session, after hours, and how long until each starts or ends.
//
// The hours are a bundled table in each exchange's own local time, weekdays
// only, and exchanges do move their hours; a wrong row is fixed in EXCHANGES
// below. The US market's holidays and early closes follow its own rules and
// are worked out here. Elsewhere only the country's public holidays are known,
// which an exchange may or may not keep, so those are reported, not acted on.

var DAY_MS = 86400000
var MINUTE_MS = 60000

function at(hour, minute) { return hour * 60 + (minute || 0) }

var WEEKDAYS = [1, 2, 3, 4, 5]

// Each session is [kind, from, to] in minutes of the exchange's day. "pre"
// covers pre-market trading and opening auctions, "post" after-hours trading
// and closing auctions; two "open" sessions have a lunch break between them.
var EXCHANGES = {
  us: { name: "NYSE · Nasdaq", zone: "America/New_York", country: "US",
        sessions: [["pre", at(4), at(9, 30)], ["open", at(9, 30), at(16)], ["post", at(16), at(20)]] },
  tsx: { name: "TSX", zone: "America/Toronto", country: "CA",
         sessions: [["pre", at(7), at(9, 30)], ["open", at(9, 30), at(16)], ["post", at(16, 15), at(17)]] },
  lse: { name: "LSE", zone: "Europe/London", country: "GB",
         sessions: [["pre", at(7, 50), at(8)], ["open", at(8), at(16, 30)], ["post", at(16, 30), at(16, 35)]] },
  xetra: { name: "Xetra", zone: "Europe/Berlin", country: "DE",
           sessions: [["pre", at(8, 50), at(9)], ["open", at(9), at(17, 30)], ["post", at(17, 30), at(17, 35)]] },
  paris: { name: "Euronext Paris", zone: "Europe/Paris", country: "FR",
           sessions: [["pre", at(7, 15), at(9)], ["open", at(9), at(17, 30)], ["post", at(17, 30), at(17, 40)]] },
  amsterdam: { name: "Euronext Amsterdam", zone: "Europe/Amsterdam", country: "NL",
               sessions: [["pre", at(7, 15), at(9)], ["open", at(9), at(17, 30)], ["post", at(17, 30), at(17, 40)]] },
  brussels: { name: "Euronext Brussels", zone: "Europe/Brussels", country: "BE",
              sessions: [["pre", at(7, 15), at(9)], ["open", at(9), at(17, 30)], ["post", at(17, 30), at(17, 40)]] },
  lisbon: { name: "Euronext Lisbon", zone: "Europe/Lisbon", country: "PT",
            sessions: [["pre", at(6, 15), at(8)], ["open", at(8), at(16, 30)], ["post", at(16, 30), at(16, 40)]] },
  dublin: { name: "Euronext Dublin", zone: "Europe/Dublin", country: "IE",
            sessions: [["pre", at(6, 15), at(8)], ["open", at(8), at(16, 30)], ["post", at(16, 30), at(16, 40)]] },
  milan: { name: "Borsa Italiana", zone: "Europe/Rome", country: "IT",
           sessions: [["pre", at(8), at(9)], ["open", at(9), at(17, 30)], ["post", at(17, 30), at(17, 35)]] },
  madrid: { name: "BME", zone: "Europe/Madrid", country: "ES",
            sessions: [["pre", at(8, 30), at(9)], ["open", at(9), at(17, 30)], ["post", at(17, 30), at(17, 35)]] },
  six: { name: "SIX", zone: "Europe/Zurich", country: "CH",
         sessions: [["open", at(9), at(17, 20)], ["post", at(17, 20), at(17, 40)]] },
  stockholm: { name: "Nasdaq Stockholm", zone: "Europe/Stockholm", country: "SE", sessions: [["open", at(9), at(17, 30)]] },
  copenhagen: { name: "Nasdaq Copenhagen", zone: "Europe/Copenhagen", country: "DK", sessions: [["open", at(9), at(17)]] },
  helsinki: { name: "Nasdaq Helsinki", zone: "Europe/Helsinki", country: "FI", sessions: [["open", at(10), at(18, 30)]] },
  warsaw: { name: "GPW", zone: "Europe/Warsaw", country: "PL",
            sessions: [["pre", at(8, 30), at(9)], ["open", at(9), at(17)], ["post", at(17), at(17, 5)]] },
  istanbul: { name: "Borsa Istanbul", zone: "Europe/Istanbul", country: "TR",
              sessions: [["pre", at(9, 40), at(10)], ["open", at(10), at(18)], ["post", at(18), at(18, 10)]] },
  moex: { name: "MOEX", zone: "Europe/Moscow", country: "RU",
          sessions: [["pre", at(6, 50), at(9)], ["open", at(9), at(18, 50)], ["post", at(19), at(23, 50)]] },
  amx: { name: "AMX", zone: "Asia/Yerevan", country: "AM",
         sessions: [["pre", at(10, 50), at(11)], ["open", at(11), at(15, 5)]] },
  tadawul: { name: "Tadawul", zone: "Asia/Riyadh", country: "SA", days: [0, 1, 2, 3, 4],
             sessions: [["pre", at(9, 30), at(10)], ["open", at(10), at(15)], ["post", at(15), at(15, 20)]] },
  dfm: { name: "DFM", zone: "Asia/Dubai", country: "AE",
         sessions: [["pre", at(9, 30), at(10)], ["open", at(10), at(15)]] },
  jse: { name: "JSE", zone: "Africa/Johannesburg", country: "ZA",
         sessions: [["pre", at(8, 30), at(9)], ["open", at(9), at(17)]] },
  nse: { name: "NSE · BSE", zone: "Asia/Kolkata", country: "IN",
         sessions: [["pre", at(9), at(9, 15)], ["open", at(9, 15), at(15, 30)], ["post", at(15, 40), at(16)]] },
  sse: { name: "SSE · SZSE", zone: "Asia/Shanghai", country: "CN",
         sessions: [["pre", at(9, 15), at(9, 30)], ["open", at(9, 30), at(11, 30)], ["open", at(13), at(15)]] },
  hkex: { name: "HKEX", zone: "Asia/Hong_Kong", country: "HK",
          sessions: [["pre", at(9), at(9, 30)], ["open", at(9, 30), at(12)], ["open", at(13), at(16)], ["post", at(16), at(16, 10)]] },
  twse: { name: "TWSE", zone: "Asia/Taipei", country: "TW",
          sessions: [["open", at(9), at(13, 30)], ["post", at(14), at(14, 30)]] },
  krx: { name: "KRX", zone: "Asia/Seoul", country: "KR",
         sessions: [["pre", at(8, 30), at(9)], ["open", at(9), at(15, 30)], ["post", at(15, 40), at(18)]] },
  tse: { name: "TSE", zone: "Asia/Tokyo", country: "JP",
         sessions: [["open", at(9), at(11, 30)], ["open", at(12, 30), at(15, 30)]] },
  sgx: { name: "SGX", zone: "Asia/Singapore", country: "SG",
         sessions: [["pre", at(8, 30), at(9)], ["open", at(9), at(12)], ["open", at(13), at(17)], ["post", at(17), at(17, 16)]] },
  bursa: { name: "Bursa Malaysia", zone: "Asia/Kuala_Lumpur", country: "MY",
           sessions: [["pre", at(8, 30), at(9)], ["open", at(9), at(12, 30)], ["open", at(14, 30), at(17)]] },
  asx: { name: "ASX", zone: "Australia/Sydney", country: "AU",
         sessions: [["pre", at(7), at(10)], ["open", at(10), at(16)], ["post", at(16), at(16, 12)]] },
  nzx: { name: "NZX", zone: "Pacific/Auckland", country: "NZ",
         sessions: [["pre", at(9), at(10)], ["open", at(10), at(16, 45)], ["post", at(16, 45), at(17)]] },
  latinex: { name: "Latinex", zone: "America/Panama", country: "PA",
             sessions: [["pre", at(8), at(9)], ["open", at(10), at(15)]] },
  bves: { name: "BVES", zone: "America/El_Salvador", country: "SV", sessions: [["open", at(8, 30), at(15, 30)]] }
}

// Zones that trade somewhere other than an exchange in their own zone.
var ZONE_EXCHANGE = {
  "America/Chicago": "us", "America/Denver": "us", "America/Los_Angeles": "us", "America/Phoenix": "us",
  "America/Anchorage": "us", "America/Detroit": "us", "America/Boise": "us", "America/Juneau": "us",
  "Pacific/Honolulu": "us",
  "America/Vancouver": "tsx", "America/Edmonton": "tsx", "America/Winnipeg": "tsx", "America/Halifax": "tsx",
  "America/Regina": "tsx", "America/St_Johns": "tsx", "America/Montreal": "tsx",
  "Asia/Calcutta": "nse"
}
var ZONE_PREFIX = [
  ["America/Indiana/", "us"], ["America/Kentucky/", "us"], ["America/North_Dakota/", "us"], ["US/", "us"],
  ["Australia/", "asx"]
]

// The exchange for a city's zone with its key, or null when none is on file.
function forZone(zoneId) {
  var id = String(zoneId || "")
  var key = null
  if (Object.prototype.hasOwnProperty.call(ZONE_EXCHANGE, id)) key = ZONE_EXCHANGE[id]
  else {
    for (var name in EXCHANGES) if (EXCHANGES[name].zone === id) { key = name; break }
    for (var i = 0; key === null && i < ZONE_PREFIX.length; i++)
      if (id.indexOf(ZONE_PREFIX[i][0]) === 0) key = ZONE_PREFIX[i][1]
  }
  if (!key) return null
  var ex = EXCHANGES[key]
  return { key: key, name: ex.name, zone: ex.zone, country: ex.country, days: ex.days || WEEKDAYS, sessions: ex.sessions }
}

// The exchanges' own zones for these cities, where they differ from the
// cities': their offsets must be probed too.
function zonesNeeded(zones) {
  var out = []
  for (var i = 0; i < (zones || []).length; i++) {
    var ex = forZone(zones[i].id)
    if (ex && ex.zone !== zones[i].id && out.indexOf(ex.zone) < 0) out.push(ex.zone)
  }
  return out
}

// The instant a zone's current day began.
function midnightMs(nowMs, offsetMinutes) {
  var shift = Number(offsetMinutes) * MINUTE_MS
  return Math.floor((Number(nowMs) + shift) / DAY_MS) * DAY_MS - shift
}

// ---- the US market's calendar

function pad2(n) { return (n < 10 ? "0" : "") + n }
function ymd(year, month, day) { return year + "-" + pad2(month + 1) + "-" + pad2(day) }
function weekdayOf(year, month, day) { return new Date(Date.UTC(year, month, day)).getUTCDay() }

// The `nth` given weekday of a month, or the last one for nth < 0.
function nthWeekday(year, month, weekday, nth) {
  if (nth < 0) {
    var last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    return last - (weekdayOf(year, month, last) - weekday + 7) % 7
  }
  return 1 + (weekday - weekdayOf(year, month, 1) + 7) % 7 + (nth - 1) * 7
}

// Easter Sunday, by the Gregorian computus: [month, day].
function easter(year) {
  var a = year % 19, b = Math.floor(year / 100), c = year % 100
  var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25)
  var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7
  var m = Math.floor((a + 11 * h + 22 * l) / 451)
  var month = Math.floor((h + l - 7 * m + 114) / 31) - 1
  return [month, (h + l - 7 * m + 114) % 31 + 1]
}

// The days the US market is shut in a year, { date: name }, and the days it
// shuts at 13:00, { date: true }. A holiday on a Sunday is kept on the Monday
// and one on a Saturday on the Friday, except New Year's Day, which is then
// not kept at all.
var usYears = {}
function usCalendar(year) {
  if (usYears[year]) return usYears[year]
  var closed = {}, early = {}
  function fixed(month, day, name, skipSaturday) {
    var w = weekdayOf(year, month, day)
    if (w === 6 && skipSaturday) return
    var d = new Date(Date.UTC(year, month, day + (w === 0 ? 1 : w === 6 ? -1 : 0)))
    closed[ymd(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())] = name
  }
  fixed(0, 1, "New Year's Day", true)
  closed[ymd(year, 0, nthWeekday(year, 0, 1, 3))] = "Martin Luther King Jr. Day"
  closed[ymd(year, 1, nthWeekday(year, 1, 1, 3))] = "Presidents' Day"
  var e = easter(year)
  var friday = new Date(Date.UTC(year, e[0], e[1] - 2))
  closed[ymd(year, friday.getUTCMonth(), friday.getUTCDate())] = "Good Friday"
  closed[ymd(year, 4, nthWeekday(year, 4, 1, -1))] = "Memorial Day"
  fixed(5, 19, "Juneteenth")
  fixed(6, 4, "Independence Day")
  closed[ymd(year, 8, nthWeekday(year, 8, 1, 1))] = "Labor Day"
  var thanksgiving = nthWeekday(year, 10, 4, 4)
  closed[ymd(year, 10, thanksgiving)] = "Thanksgiving"
  early[ymd(year, 10, thanksgiving + 1)] = true
  fixed(11, 25, "Christmas Day")
  var eve = weekdayOf(year, 11, 24)
  if (eve >= 1 && eve <= 4) early[ymd(year, 11, 24)] = true
  usYears[year] = { closed: closed, early: early }
  return usYears[year]
}

var US_EARLY = [["pre", at(4), at(9, 30)], ["open", at(9, 30), at(13)], ["post", at(13), at(17)]]

// The holiday an exchange is shut for on a date, or "".
function closedFor(exchange, date) {
  if (exchange.key !== "us") return ""
  return usCalendar(Number(date.slice(0, 4))).closed[date] || ""
}

function sessionsOn(exchange, date) {
  if (exchange.key === "us" && usCalendar(Number(date.slice(0, 4))).early[date]) return US_EARLY
  return exchange.sessions
}

// ---- sessions as instants

// `clock` is { offset, transitions }: the exchange zone's offset now, in
// minutes, and its coming changes as Calendar.js reads them, so a session
// after a clock change still lands on the right instant.
function offsetAt(clock, ms) {
  var list = clock.transitions || []
  if (list.length === 0) return clock.offset
  var out = list[0].from
  for (var i = 0; i < list.length && list[i].at <= ms; i++) out = list[i].to
  return out
}

// Every session from `first` to `last` days from the exchange's today.
function intervals(exchange, nowMs, clock, first, last) {
  var now = Number(nowMs)
  var here = offsetAt(clock, now)
  // The exchange's wall clock, as if it were UTC.
  var today = Math.floor((now + here * MINUTE_MS) / DAY_MS) * DAY_MS
  function instant(wall) {
    var guess = offsetAt(clock, wall - here * MINUTE_MS)
    return wall - offsetAt(clock, wall - guess * MINUTE_MS) * MINUTE_MS
  }
  var out = []
  for (var d = first; d <= last; d++) {
    var day = new Date(today + d * DAY_MS)
    if (exchange.days.indexOf(day.getUTCDay()) < 0) continue
    var date = ymd(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate())
    if (closedFor(exchange, date) !== "") continue
    var sessions = sessionsOn(exchange, date)
    for (var i = 0; i < sessions.length; i++) {
      var s = sessions[i]
      out.push({ kind: s[0], start: instant(day.getTime() + s[1] * MINUTE_MS),
                 end: instant(day.getTime() + s[2] * MINUTE_MS), day: d })
    }
  }
  return out
}

// The exchange's own date at an instant, "2026-12-01".
function dateAt(clock, ms) {
  var d = new Date(Number(ms) + offsetAt(clock, Number(ms)) * MINUTE_MS)
  return ymd(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

// Where the exchange stands at `nowMs`:
//   stage    "pre", "open", "post", "break" (lunch) or "closed"
//   liveStart the running session's start, or -1
//   untilMs  to the next boundary, and `then` what begins there: a session
//            kind, or "end" when the running session just ends
//   holiday  the holiday it is shut for today, or ""
//   notice   a public holiday today that it may or may not keep, or "";
//            `publicHolidays` is its country's { date: name }
//   stages   the sessions of the trading day in play, today's until its last
//            one is over and the next trading day's after, each with a state
//            ("done", "live", "next") and the time to its end or start
function status(exchange, nowMs, clock, publicHolidays) {
  var now = Number(nowMs)
  var list = intervals(exchange, now, clock, 0, 10)
  var date = dateAt(clock, now)
  var holiday = closedFor(exchange, date)
  var notice = exchange.key !== "us" && publicHolidays && publicHolidays[date]
    && exchange.days.indexOf(new Date(date + "T00:00:00Z").getUTCDay()) >= 0 ? publicHolidays[date] : ""
  var prev = null, current = null, next = null
  for (var i = 0; i < list.length; i++) {
    if (list[i].end <= now) prev = list[i]
    else if (list[i].start <= now) current = list[i]
    else { next = list[i]; break }
  }

  var stage = "closed"
  if (current) stage = current.kind
  else if (prev && next && prev.day === next.day && prev.kind === "open" && next.kind === "open") stage = "break"

  var untilMs = -1, then = ""
  if (current) {
    untilMs = current.end - now
    then = current.kind !== "open" && next && next.start === current.end ? next.kind : "end"
  } else if (next) {
    untilMs = next.start - now
    then = next.kind
  }

  var day = current ? current.day : next ? next.day : -1
  var stages = []
  for (var j = 0; j < list.length; j++) {
    var iv = list[j]
    if (iv.day !== day) continue
    var state = iv.end <= now ? "done" : iv.start <= now ? "live" : "next"
    stages.push({ kind: iv.kind, start: iv.start, end: iv.end, state: state,
                  ms: state === "live" ? iv.end - now : state === "next" ? iv.start - now : 0 })
  }

  return { stage: stage, liveStart: current ? current.start : -1, untilMs: untilMs, then: then,
           holiday: holiday, notice: notice, stages: stages }
}

// The sessions falling on a city's day, as fractions of it for the row's strip.
// `dayStartMs` is the city's midnight; `start` tells the spans apart.
function spans(exchange, dayStartMs, clock) {
  var from = Number(dayStartMs)
  var list = intervals(exchange, from + DAY_MS / 2, clock, -1, 1)
  var out = []
  for (var i = 0; i < list.length; i++) {
    var a = Math.max(list[i].start, from), b = Math.min(list[i].end, from + DAY_MS)
    if (b <= a) continue
    out.push({ kind: list[i].kind, start: list[i].start, x0: (a - from) / DAY_MS, x1: (b - from) / DAY_MS })
  }
  return out
}

// Minute of the day an instant falls on at a zone offset.
function minuteOfDay(ms, offsetMinutes) {
  var m = Math.floor((Number(ms) + Number(offsetMinutes) * MINUTE_MS) / MINUTE_MS) % 1440
  return m < 0 ? m + 1440 : m
}

// "2d 4h", "1h 42m", "42m 10s", "10s": two units, seconds only in the last hour.
function countdown(ms, words) {
  var t = words && words.t ? words.t : function(key, english) { return english }
  var fmt = words && words.fmt ? words.fmt : function(value) { return String(value) }
  function unit(key, english, value) { return String(t(key, english)).replace("%1", fmt(value)) }
  var total = Math.max(0, Math.ceil(Number(ms) / 1000))
  var d = Math.floor(total / 86400), h = Math.floor(total % 86400 / 3600)
  var m = Math.floor(total % 3600 / 60), s = total % 60
  var days = unit("elsewhen.daysShort", "%1d", d), hours = unit("elsewhen.hoursShort", "%1h", h)
  var minutes = unit("elsewhen.minutesShort", "%1m", m), seconds = unit("worldclock.secondsShort", "%1s", s)
  if (d > 0) return days + " " + hours
  if (h > 0) return hours + " " + minutes
  if (m > 0) return minutes + " " + seconds
  return seconds
}

if (typeof module !== "undefined") {
  module.exports = {
    EXCHANGES: EXCHANGES,
    forZone: forZone,
    zonesNeeded: zonesNeeded,
    midnightMs: midnightMs,
    usCalendar: usCalendar,
    intervals: intervals,
    status: status,
    spans: spans,
    minuteOfDay: minuteOfDay,
    countdown: countdown
  }
}
