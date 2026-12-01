const assert = require("node:assert")
const test = require("node:test")
const Markets = require("../Markets.js")
const Calendar = require("../Calendar.js")
const Model = require("../Model.js")

const H = 3600000
const est = { offset: -300, transitions: [] }
const nyse = Markets.forZone("America/New_York")
// Tuesday 1 December 2026, New York time.
const ny = (day, hour, minute) => Date.UTC(2026, 11, day, hour + 5, minute || 0)

test("a city trades on its own exchange, a US city on the US market", () => {
  assert.equal(Markets.forZone("Asia/Tokyo").name, "TSE")
  assert.equal(Markets.forZone("America/Los_Angeles").key, "us")
  assert.equal(Markets.forZone("America/Indiana/Knox").key, "us")
  assert.equal(Markets.forZone("Africa/Kinshasa"), null)
  assert.deepEqual(Markets.zonesNeeded([{ id: "America/Denver" }, { id: "Asia/Tokyo" }]), ["America/New_York"])
})

test("a named time zone is told from a city on it", () => {
  assert.ok(Model.isNamedZone({ label: "Pacific Time", id: "America/Los_Angeles" }))
  assert.ok(!Model.isNamedZone({ label: "Los Angeles", id: "America/Los_Angeles" }))
})

test("the market flag is stored and cleared", () => {
  const zones = Model.parseCities([{ name: "New York", zone: "America/New_York" }], "")
  const on = Model.setMarketAt(zones, 0, true)
  assert.equal(Model.serializeCities(on)[0].market, true)
  assert.equal(Model.parseCities(Model.serializeCities(on), "")[0].market, true)
  assert.equal(Model.setMarketAt(on, 0, true), on)
  assert.equal(Model.serializeCities(Model.setMarketAt(on, 0, false))[0].market, undefined)
})

test("pre-market runs into the open", () => {
  const s = Markets.status(nyse, ny(1, 7, 47), est)
  assert.equal(s.stage, "pre")
  assert.equal(s.then, "open")
  assert.equal(s.untilMs, 103 * 60000)
  assert.deepEqual(s.stages.map(x => x.state), ["live", "next", "next"])
})

test("the open counts down to the close, after hours to their end", () => {
  const open = Markets.status(nyse, ny(1, 12), est)
  assert.equal(open.stage, "open")
  assert.equal(open.then, "post")
  assert.equal(open.untilMs, 4 * H)
  const post = Markets.status(nyse, ny(1, 19), est)
  assert.equal(post.stage, "post")
  assert.equal(post.then, "end")
  assert.equal(post.untilMs, H)
})

test("after the last session the next trading day is in play", () => {
  const s = Markets.status(nyse, ny(1, 21), est)
  assert.equal(s.stage, "closed")
  assert.equal(s.then, "pre")
  assert.equal(s.untilMs, 7 * H)
  assert.deepEqual(s.stages.map(x => x.state), ["next", "next", "next"])
})

test("a weekend is skipped", () => {
  // Saturday 5 December, noon: pre-market is Monday 04:00.
  const s = Markets.status(nyse, ny(5, 12), est)
  assert.equal(s.stage, "closed")
  assert.equal(s.untilMs, 40 * H)
})

test("a lunch break is a break", () => {
  const tse = Markets.forZone("Asia/Tokyo")
  const s = Markets.status(tse, Date.UTC(2026, 11, 1, 3, 0), { offset: 540, transitions: [] })
  assert.equal(s.stage, "break")
  assert.equal(s.then, "open")
  assert.equal(s.untilMs, 30 * 60000)
})

test("the US market keeps its holidays and early closes", () => {
  const y26 = Markets.usCalendar(2026)
  assert.equal(y26.closed["2026-04-03"], "Good Friday")
  assert.equal(y26.closed["2026-07-03"], "Independence Day")
  assert.equal(y26.closed["2026-11-26"], "Thanksgiving")
  assert.equal(y26.closed["2026-12-25"], "Christmas Day")
  assert.ok(y26.early["2026-11-27"] && y26.early["2026-12-24"])
  const y27 = Markets.usCalendar(2027)
  assert.equal(y27.closed["2027-01-01"], "New Year's Day")
  assert.equal(y27.closed["2027-01-18"], "Martin Luther King Jr. Day")
  assert.equal(y27.closed["2027-03-26"], "Good Friday")
  assert.equal(y27.closed["2027-06-18"], "Juneteenth")
  assert.equal(y27.closed["2027-07-05"], "Independence Day")
  assert.equal(y27.closed["2027-12-24"], "Christmas Day")
  // New Year's Day 2028 is a Saturday: not kept.
  assert.equal(y27.closed["2027-12-31"], undefined)

  const xmas = Markets.status(nyse, ny(25, 12), est)
  assert.equal(xmas.holiday, "Christmas Day")
  assert.equal(xmas.stage, "closed")
  // Christmas 2026 is a Friday: next pre-market is Monday 04:00.
  assert.equal(xmas.untilMs, (2 * 24 + 16) * H)
  const eve = Markets.status(nyse, ny(24, 12), est)
  assert.equal(eve.untilMs, H)
})

test("another country's public holiday is reported, not acted on", () => {
  const lse = Markets.forZone("Europe/London")
  const s = Markets.status(lse, Date.UTC(2026, 11, 1, 10), { offset: 0, transitions: [] }, { "2026-12-01": "Some Day" })
  assert.equal(s.stage, "open")
  assert.equal(s.notice, "Some Day")
})

test("sessions after a clock change land on the new offset", () => {
  const text = [
    "America/New_York  Sun Mar 14 06:59:59 2027 UT = Sun Mar 14 01:59:59 2027 EST isdst=0 gmtoff=-18000",
    "America/New_York  Sun Mar 14 07:00:00 2027 UT = Sun Mar 14 03:00:00 2027 EDT isdst=1 gmtoff=-14400"
  ].join("\n")
  const transitions = Calendar.parseTransitions(text)["America/New_York"]
  assert.deepEqual(transitions, [{ at: Date.UTC(2027, 2, 14, 7), from: -300, to: -240 }])
  // Friday 12 March 2027, 21:00 EST: Monday's pre-market is 04:00 EDT, 08:00 UTC.
  const now = Date.UTC(2027, 2, 13, 2)
  const s = Markets.status(nyse, now, { offset: -300, transitions })
  assert.equal(now + s.untilMs, Date.UTC(2027, 2, 15, 8))
  const change = Calendar.nextChange(transitions, now)
  assert.equal(change.minutes, 60)
  assert.equal(Calendar.offsetAt(transitions, now, -300), -300)
  assert.equal(Calendar.offsetAt(transitions, change.at, -300), -240)
})

test("the strip shows a city's sessions on its own day", () => {
  // Los Angeles, PST: the US open is 06:30 to 13:00 there.
  const la = Markets.forZone("America/Los_Angeles")
  const dayStart = Markets.midnightMs(ny(1, 12), -480)
  const open = Markets.spans(la, dayStart, est).filter(s => s.kind === "open")[0]
  assert.equal(Math.round(open.x0 * 1440), 390)
  assert.equal(Math.round(open.x1 * 1440), 780)
  assert.equal(Markets.minuteOfDay(open.start, -480), 390)
})

test("countdowns read in two units", () => {
  assert.equal(Markets.countdown(103 * 60000), "1h 43m")
  assert.equal(Markets.countdown(42 * 60000 + 10000), "42m 10s")
  assert.equal(Markets.countdown(9500), "10s")
  assert.equal(Markets.countdown(52 * H), "2d 4h")
})

test("holidays are read by country, nationwide public ones only", () => {
  const body = JSON.stringify([
    { date: "2026-12-25", name: "Christmas Day", global: true, types: ["Public"] },
    { date: "2026-12-26", name: "Regional", global: false, types: ["Public"] },
    { date: "2026-12-28", name: "Observance", global: true, types: ["Observance"] }
  ])
  const map = Calendar.parseHolidays("\u001ePA\n" + body + "\n\u001eXX\nnot json\n")
  assert.deepEqual(map, { PA: { "2026-12-25": "Christmas Day" } })
  assert.equal(Calendar.holidaysAround(map.PA, "2026-12-25").today, "Christmas Day")
  assert.equal(Calendar.holidaysAround(map.PA, "2026-12-01").next.day, 25)
  assert.equal(Calendar.zoneCountry("# c\nPA\t+0858-07932\tAmerica/Panama\n", "America/Panama"), "PA")
  assert.deepEqual(Calendar.holidaysCommand(["PA:2026", "x; rm"]).slice(3), ["bash", "PA:2026"])
})
