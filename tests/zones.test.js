const assert = require("node:assert")
const test = require("node:test")
const Model = require("../Model.js")

const catalog = "America/Los_Angeles\nAmerica/Denver\nEurope/Paris\n"
const labels = list => list.map(o => o.label)

test("a US zone is found by its abbreviation, ahead of everything else", () => {
  const options = Model.zoneOptions(catalog, [])
  assert.strictEqual(Model.searchZones(options, "pst", 6)[0].label, "Pacific Time")
  assert.strictEqual(Model.searchZones(options, "PDT", 6)[0].value, "America/Los_Angeles")
  assert.strictEqual(Model.searchZones(options, "mnt", 6)[0].label, "Mountain Time")
  assert.strictEqual(Model.searchZones(options, "est", 6)[0].value, "America/New_York")
})

test("a US zone is found by its name and keeps the cities beside it", () => {
  const options = Model.zoneOptions(catalog, [])
  assert.strictEqual(Model.searchZones(options, "pacific", 6)[0].label, "Pacific Time")
  assert.ok(labels(Model.searchZones(options, "los", 6)).includes("Los Angeles"))
})

test("a named zone carries a place, and one already on the list is not offered", () => {
  const pacific = Model.searchZones(Model.zoneOptions(catalog, []), "pst", 6)[0]
  assert.strictEqual(pacific.lat, 34.05)
  const added = Model.addZone([], pacific.value, pacific.label, pacific)
  assert.strictEqual(added[0].label, "Pacific Time")
  assert.deepStrictEqual(Model.searchZones(Model.zoneOptions(catalog, added), "pst", 6), [])
})

const places = Model.placeIndex(JSON.stringify({
  zones: ["Europe/Zurich", "America/New_York", "Europe/London"],
  regions: ["Zurich, CH", "New York, US", "England, GB", "Kentucky, US"],
  cities: [
    ["New York City", 0, 1, 40.71, -74.01, 1],
    ["London", 0, 2, 51.51, -0.13, 2],
    ["Zürich", "Zurich", 0, 47.37, 8.55, 0],
    ["London", 0, 1, 37.13, -84.08, 3]
  ]
}))

test("bundled cities are found by prefix, largest first, with their place", () => {
  const found = Model.searchPlaces(places, "lon", 10)
  assert.deepStrictEqual(found.map(o => o.region), ["England, GB", "Kentucky, US"])
  assert.strictEqual(found[0].value, "Europe/London")
  assert.strictEqual(found[0].lat, 51.51)
  assert.deepStrictEqual(Model.searchPlaces(places, "lon", 1).length, 1)
})

test("bundled cities match without accents, with them, and on a later word", () => {
  assert.strictEqual(Model.searchPlaces(places, "zuri", 10)[0].label, "Zürich")
  assert.strictEqual(Model.searchPlaces(places, "ZÜR", 10)[0].label, "Zürich")
  assert.strictEqual(Model.searchPlaces(places, "york", 10)[0].label, "New York City")
})

test("a short query, no index or a broken file finds nothing", () => {
  assert.deepStrictEqual(Model.searchPlaces(places, "l", 10), [])
  assert.deepStrictEqual(Model.searchPlaces(null, "london", 10), [])
  assert.strictEqual(Model.placeIndex("not json"), null)
  assert.strictEqual(Model.placeIndex("{}"), null)
})

test("the shipped city list loads and knows the big cities", () => {
  const fs = require("node:fs")
  const shipped = Model.placeIndex(fs.readFileSync(__dirname + "/../places.json", "utf8"))
  assert.ok(shipped.cities.length > 30000)
  const tokyo = Model.searchPlaces(shipped, "tokyo", 10)[0]
  assert.strictEqual(tokyo.value, "Asia/Tokyo")
  assert.strictEqual(Model.searchPlaces(shipped, "san fran", 10)[0].label, "San Francisco")
})

test("panel sizes step round and cap the height", () => {
  assert.strictEqual(Model.normalizeSize("huge"), "full")
  assert.strictEqual(Model.nextSize("compact"), "medium")
  assert.strictEqual(Model.nextSize("medium"), "full")
  assert.strictEqual(Model.nextSize("full"), "compact")
  assert.strictEqual(Model.sizeCap("compact", 900), 300)
  assert.strictEqual(Model.sizeCap("medium", 900), 600)
  assert.strictEqual(Model.sizeCap("full", 900), 0)
})

test("with nothing chosen, a city already tracked on the machine's zone is here", () => {
  const rows = [{ label: "Tokyo", id: "Asia/Tokyo" }, { label: "Panama City", id: "America/Panama", lat: 8.99, lon: -79.52 }]
  const here = Model.resolveHere(null, "", "America/Panama", rows)
  assert.deepStrictEqual(here, { label: "Panama City", id: "America/Panama", chosen: false, lat: 8.99, lon: -79.52 })
  assert.strictEqual(Model.resolveHere(null, "", "America/Bogota", rows).label, "Bogota")
  // A choice made on this zone still wins.
  assert.strictEqual(Model.resolveHere({ name: "Colon", zone: "America/Panama" }, "", "America/Panama", rows).label, "Colon")
})
