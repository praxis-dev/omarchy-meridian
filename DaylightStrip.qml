import QtQuick
import QtQuick.Controls
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "Model.js" as Model
import "Sun.js" as Sun

// A city's 24 hours, midnight to midnight: its real daylight lit, a marker at
// now (the sun by day, tonight's moon by night). Dragging along it scrubs
// every clock.
Item {
  id: strip

  property bool ready: false
  property int offsetMinutes: 0
  property real progress: 0
  // The fixed civil band's answer, for a city with no coordinates yet.
  property bool fallbackLit: false
  // { lat, lon } from the fetcher's geocode, or null.
  property var place: null
  property double nowMs: 0
  property bool hovered: false
  property bool hour24: false
  property var words: null
  property real moonPhase: 0
  property color foreground: Commons.Color.foreground
  property color fainter: Qt.darker(foreground, 2.1)
  property color daylightMarker: "#E5C736"
  property string fontFamily: Style.font.family

  readonly property int trackHeight: Math.max(2, Style.space(3))

  // The day runs the way the language reads, like a slider: midnight at the
  // right and the evening at the left in a right-to-left layout. Everything
  // on the strip is placed by x, so it flips here; fractions stay in day order.
  readonly property bool mirrored: LayoutMirroring.enabled
  function stripFraction(fraction) { return mirrored ? 1 - fraction : fraction }

  signal scrubStarted(real fraction)
  signal scrubMoved(real fraction)
  signal scrubEnded()
  signal moonShowRequested()

  height: Style.space(18)

  // Keyed to local midnight, not the ticking clock, so the sun and the
  // Repeaters below rebuild once a day rather than once a second.
  readonly property double dayMs: ready ? Sun.localMidnightMs(nowMs, offsetMinutes) : 0

  readonly property var sun: {
    if (!ready || !place || place.lat === undefined || place.lon === undefined) return null
    // Local noon: the instant furthest from either edge of the day.
    return Sun.sunTimes(place.lat, place.lon, dayMs + 43200000, offsetMinutes)
  }

  // Read from the band that is drawn, so the sun never sits in the dark.
  readonly property bool litNow: sun ? Sun.litAt(sun, ready ? progress * 1440 : 0)
                                     : (ready && fallbackLit)

  Rectangle {
    id: track
    visible: strip.ready
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.verticalCenter: parent.verticalCenter
    height: strip.trackHeight
    radius: height / 2
    color: Util.alpha(strip.foreground, 0.10)

    // Polar night has no band at all, rather than a zero-width one.
    Repeater {
      model: strip.sun ? Sun.litSpans(strip.sun)
                       : [{ x0: Model.daylightStart(), x1: Model.daylightEnd() }]

      Rectangle {
        required property var modelData
        x: parent.width * (strip.mirrored ? 1 - modelData.x1 : modelData.x0)
        width: Math.max(1, parent.width * (modelData.x1 - modelData.x0))
        height: parent.height
        radius: parent.radius
        color: Util.alpha(strip.foreground, 0.28)
      }
    }

    Rectangle {
      id: nowMarker
      width: Math.max(8, Style.space(10))
      height: width
      radius: width / 2
      x: Math.round(parent.width * strip.stripFraction(strip.ready ? strip.progress : 0) - width / 2)
      y: (parent.height - height) / 2
      color: strip.litNow ? strip.daylightMarker : "transparent"

      MoonDot {
        anchors.fill: parent
        visible: !strip.litNow
        phase: strip.moonPhase
        color: strip.foreground
      }

      Behavior on x { NumberAnimation { duration: Style.duration(400); easing.type: Easing.OutCubic } }
    }
  }

  // Scrub, or Shift-click the moon to run its phase show.
  MouseArea {
    anchors.fill: parent
    cursorShape: Qt.SizeHorCursor
    preventStealing: true
    enabled: strip.ready

    property bool showing: false

    function onMoon(mouse) {
      if (strip.litNow) return false
      return Math.abs(mouse.x - (nowMarker.x + nowMarker.width / 2)) <= nowMarker.width
    }

    function finish() {
      if (!showing) strip.scrubEnded()
      showing = false
    }

    onPressed: function(mouse) {
      showing = (mouse.modifiers & Qt.ShiftModifier) !== 0 && onMoon(mouse)
      if (showing) strip.moonShowRequested()
      else strip.scrubStarted(strip.stripFraction(mouse.x / width))
    }
    onPositionChanged: function(mouse) {
      if (!showing) strip.scrubMoved(strip.stripFraction(mouse.x / width))
    }
    onReleased: finish()
    onCanceled: finish()
  }
}
