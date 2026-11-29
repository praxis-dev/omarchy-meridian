const assert = require("node:assert")
const test = require("node:test")
const Sort = require("../Sort.js")

const zones = [
  { label: "Yerevan", id: "Asia/Yerevan" },
  { label: "Tokyo", id: "Asia/Tokyo" },
  { label: "New York", id: "America/New_York" },
  { label: "London", id: "Europe/London" },
  { label: "Panama City", id: "America/Panama" }
]
const probe = {
  "Asia/Yerevan": { offsetMinutes: 240 },
  "Asia/Tokyo": { offsetMinutes: 540 },
  "America/New_York": { offsetMinutes: -300 },
  "Europe/London": { offsetMinutes: 0 },
  "America/Panama": { offsetMinutes: -300 }
}
const names = list => list.map(z => z.label)
// 06:34 UTC: Yerevan 10:34, Tokyo 15:34, New York and Panama 01:34.
const morning = Date.UTC(2026, 10, 29, 6, 34)

test("unknown modes are manual", () => {
  for (const mode of [undefined, null, "", "up", 3, "<b>asc</b>"]) assert.equal(Sort.normalize(mode), "manual")
  assert.equal(Sort.normalize("ASC"), "asc")
})

test("the toggle walks manual, ascending, descending", () => {
  assert.equal(Sort.next("manual"), "asc")
  assert.equal(Sort.next("asc"), "desc")
  assert.equal(Sort.next("desc"), "manual")
  assert.equal(Sort.next("nonsense"), "asc")
})

test("manual order is the stored list itself", () => {
  assert.equal(Sort.sorted(zones, probe, morning, "manual"), zones)
})

test("ascending runs from the earliest time of day, ties in stored order", () => {
  assert.deepEqual(names(Sort.sorted(zones, probe, morning, "asc")),
    ["New York", "Panama City", "London", "Yerevan", "Tokyo"])
})

test("descending runs from the latest, ties still in stored order", () => {
  assert.deepEqual(names(Sort.sorted(zones, probe, morning, "desc")),
    ["Tokyo", "Yerevan", "London", "New York", "Panama City"])
})

test("the order is by time of day, not by date", () => {
  // 20:00 UTC: Tokyo is 05:00 tomorrow, Yerevan 00:00 tomorrow, New York 15:00 today.
  const evening = Date.UTC(2026, 10, 29, 20, 0)
  assert.deepEqual(names(Sort.sorted(zones, probe, evening, "asc")),
    ["Yerevan", "Tokyo", "New York", "Panama City", "London"])
})

test("cities without an offset wait at the end either way", () => {
  const partial = { "Asia/Tokyo": probe["Asia/Tokyo"], "Europe/London": probe["Europe/London"] }
  assert.deepEqual(names(Sort.sorted(zones, partial, morning, "asc")),
    ["London", "Tokyo", "Yerevan", "New York", "Panama City"])
  assert.deepEqual(names(Sort.sorted(zones, partial, morning, "desc")),
    ["Tokyo", "London", "Yerevan", "New York", "Panama City"])
  assert.deepEqual(names(Sort.sorted(zones, {}, morning, "asc")), names(zones))
  assert.deepEqual(names(Sort.sorted(zones, null, morning, "desc")), names(zones))
})

test("sorting copies the list and keeps its rows", () => {
  const out = Sort.sorted(zones, probe, morning, "asc")
  assert.notEqual(out, zones)
  assert.equal(names(zones)[0], "Yerevan")
  assert.ok(out.every(z => zones.indexOf(z) >= 0))
})

test("half-hour and negative offsets land inside the day", () => {
  const odd = { "Asia/Kolkata": { offsetMinutes: 330 }, "Pacific/Marquesas": { offsetMinutes: -570 } }
  assert.equal(Sort.minuteOfDay({ id: "Asia/Kolkata" }, odd, Date.UTC(2026, 0, 1, 20, 0)), 90)
  assert.equal(Sort.minuteOfDay({ id: "Pacific/Marquesas" }, odd, Date.UTC(2026, 0, 1, 2, 0)), 990)
  assert.equal(Sort.minuteOfDay({ id: "Nowhere/Else" }, odd, 0), null)
})

test("sameList compares rows and order", () => {
  assert.ok(Sort.sameList(zones, zones.slice()))
  assert.ok(!Sort.sameList(zones, zones.slice().reverse()))
  assert.ok(!Sort.sameList(zones, zones.slice(1)))
  assert.ok(!Sort.sameList(zones, null))
})
