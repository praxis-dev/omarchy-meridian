import QtQuick
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "GlobeModel.js" as Solar

// The head of the panel, laid out like every Omarchy panel's: the little
// globe where the icon goes, the title with the city you are in under it, a
// rule, then the list's controls on a line of their own. The globe is the
// door into globe mode and, once the big globe has left it, the cross back out.
Item {
  id: hero

  property color foreground: Commons.Color.foreground
  property color dim: Qt.darker(foreground, 1.55)
  property string fontFamily: Style.font.family

  property string title: ""
  // Under the title, in capitals: the city you are in.
  property string meta: ""

  // What the sort toggle reads, and a note beside it: how far the clocks are
  // shifted while a strip is scrubbed.
  property string sortLabel: ""
  property bool sortActive: false
  // The clock the rows are on, "24h" or "AM/PM"; a click flips it.
  property string hourLabel: ""
  // How tall the panel may grow; a click steps to the next size.
  property string sizeLabel: ""
  property string note: ""
  // Whether the row you are in is marked, and what its selector says on hover.
  property bool locateOn: false
  property string locateTip: ""

  // 0 is the list, 1 is the globe filling the panel.
  property real zoom: 0
  property bool globeEnabled: true
  property real bigGlobeOpacity: 0

  // Where the little globe rests, and the city it marks.
  property real restLon: 0
  property bool markerShown: false
  property real markerLat: 0
  property real markerLon: 0

  readonly property Item icon: heroIcon
  readonly property bool iconHovered: heroMouse.containsMouse
  readonly property real spin: heroIcon.spin

  signal sortClicked()
  signal hourClicked()
  signal sizeClicked()
  signal locateClicked()
  signal globeClicked(bool slow)

  // Three turns that land on `lon`; null replays the last endpoints. The
  // globe is redrawn every frame it turns, so the turn waits until the
  // panel's card has grown out of the bar.
  function spinOpening(lon) {
    globeSpin.stop()
    focusSpin.stop()
    if (lon !== null) {
      spinTurn.from = lon - 1080
      spinTurn.to = lon
    }
    globeSpin.restart()
    heroIcon.spin = spinTurn.from
  }

  // `from` is passed in: once the focus changes, the rest binding has already
  // moved spin. `wait` holds the globe still that long first.
  function turn(from, lon, wait) {
    globeSpin.stop()
    focusSpin.stop()
    focusWait.duration = wait || 0
    focusTurn.from = from
    focusTurn.to = from + Solar.shortestTurn(from, lon)
    focusSpin.restart()
    heroIcon.spin = from
  }

  readonly property real headHeight: Math.max(heroIcon.implicitHeight, heroLabels.implicitHeight)
  implicitHeight: headHeight + Style.space(12) + 1 + Style.space(12) + listControls.implicitHeight

  Column {
    id: heroLabels
    anchors.left: heroIcon.right
    anchors.leftMargin: Style.space(14)
    anchors.right: locator.left
    anchors.rightMargin: Style.spacing.md
    anchors.verticalCenter: heroIcon.verticalCenter
    spacing: Style.space(2)

    Text {
      textFormat: Text.PlainText
      width: parent.width
      text: hero.title
      color: hero.foreground
      font.family: hero.fontFamily
      font.pixelSize: Style.font.title
      font.bold: true
      elide: Text.ElideRight
    }

    Text {
      textFormat: Text.PlainText
      width: parent.width
      text: hero.meta.toUpperCase()
      visible: text !== ""
      color: Qt.darker(hero.foreground, 1.4)
      font.family: hero.fontFamily
      font.pixelSize: Style.font.caption
      font.bold: true
      font.letterSpacing: 1.2
      elide: Text.ElideRight
    }
  }

  PanelSeparator {
    y: hero.headHeight + Style.space(12)
    foreground: hero.foreground
  }

  // The list's controls leave with the list.
  Row {
    id: listControls
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.bottom: parent.bottom
    spacing: Style.space(14)
    opacity: 1 - Util.clamp(hero.zoom / 0.3, 0, 1)
    visible: opacity > 0

    Row {
      spacing: Style.space(6)

      Text {
        textFormat: Text.PlainText
        text: "↕"
        color: sortHover.hovered || hero.sortActive ? hero.foreground : hero.dim
        font.family: hero.fontFamily
        font.pixelSize: Style.font.caption
        font.bold: true
      }

      Text {
        textFormat: Text.PlainText
        text: hero.sortLabel
        color: sortHover.hovered || hero.sortActive ? hero.foreground : hero.dim
        font.family: hero.fontFamily
        font.pixelSize: Style.font.caption
        font.bold: true
      }

      HoverHandler {
        id: sortHover
        cursorShape: Qt.PointingHandCursor
      }
      TapHandler { onTapped: hero.sortClicked() }
    }

    Text {
      textFormat: Text.PlainText
      text: hero.hourLabel
      visible: text !== ""
      color: hourHover.hovered ? hero.foreground : hero.dim
      font.family: hero.fontFamily
      font.pixelSize: Style.font.caption
      font.bold: true

      HoverHandler {
        id: hourHover
        cursorShape: Qt.PointingHandCursor
      }
      TapHandler { onTapped: hero.hourClicked() }
    }

    Text {
      textFormat: Text.PlainText
      text: hero.sizeLabel
      visible: text !== ""
      color: sizeHover.hovered ? hero.foreground : hero.dim
      font.family: hero.fontFamily
      font.pixelSize: Style.font.caption
      font.bold: true

      HoverHandler {
        id: sizeHover
        cursorShape: Qt.PointingHandCursor
      }
      TapHandler { onTapped: hero.sizeClicked() }
    }

    // Accent, so a shifted time is never taken for now.
    Text {
      textFormat: Text.PlainText
      text: hero.note
      visible: text !== ""
      color: Commons.Color.accent
      font.family: hero.fontFamily
      font.pixelSize: Style.font.caption
      font.bold: true
    }
  }

  // The selector for the brackets on the row you are in: the same brackets,
  // small, and dim while off. It keeps its place by the globe whatever the labels
  // beside it grow to.
  Item {
    id: locator
    anchors.right: parent.right
    anchors.verticalCenter: heroIcon.verticalCenter
    width: locatorMark.width + Style.space(8)
    height: locatorMark.height + Style.space(8)
    opacity: listControls.opacity
    visible: opacity > 0

    Brackets {
      id: locatorMark
      anchors.centerIn: parent
      width: Style.space(15)
      height: Style.space(11)
      leg: Style.space(4)
      color: hero.locateOn || locatorMouse.containsMouse ? hero.foreground : hero.dim
    }

    MouseArea {
      id: locatorMouse
      anchors.fill: parent
      hoverEnabled: true
      cursorShape: Qt.PointingHandCursor
      onClicked: hero.locateClicked()
    }

    PanelToolTip {
      visible: hero.locateTip !== "" && locatorMouse.containsMouse
      text: hero.locateTip
      fontFamily: hero.fontFamily
    }
  }

  Item {
    id: heroIcon
    anchors.left: parent.left
    y: Math.round((hero.headHeight - height) / 2)
    implicitWidth: Math.round(Style.font.display * 1.1)
    implicitHeight: Math.round(Style.font.display * 1.1)
    width: implicitWidth
    height: implicitHeight

    // Degrees of longitude facing the viewer; the globe draws the spin itself.
    property real spin: 0

    Binding {
      target: heroIcon
      property: "spin"
      value: hero.restLon
      when: !globeSpin.running && !focusSpin.running
      restoreMode: Binding.RestoreNone
    }

    rotation: Solar.AXIAL_TILT

    Text {
      anchors.centerIn: parent
      textFormat: Text.PlainText
      text: "×"
      color: heroMouse.containsMouse ? hero.foreground : hero.dim
      font.family: hero.fontFamily
      font.pixelSize: Math.round(heroIcon.width * 0.8)
      // The globe leans with the earth; the cross stays upright.
      rotation: -Solar.AXIAL_TILT
      opacity: Util.clamp((hero.zoom - 0.2) / 0.35, 0, 1)
      visible: opacity > 0
    }

    MiniGlobe {
      anchors.fill: parent
      opacity: 1 - hero.bigGlobeOpacity
      visible: opacity > 0
      spin: heroIcon.spin
      // Full strength: at this size a dimmed globe reads as washed out.
      color: hero.foreground
      bold: true
      showMarker: hero.markerShown
      markerLat: hero.markerLat
      markerLon: hero.markerLon
    }

    // A MouseArea rather than a TapHandler: only mouse events carry the
    // Shift modifier that asks for slow motion.
    MouseArea {
      id: heroMouse
      anchors.fill: parent
      enabled: hero.globeEnabled
      hoverEnabled: true
      acceptedButtons: Qt.LeftButton
      cursorShape: Qt.PointingHandCursor
      onClicked: function(mouse) {
        hero.globeClicked((mouse.modifiers & Qt.ShiftModifier) !== 0)
      }
    }

    SequentialAnimation {
      id: globeSpin

      PauseAnimation { duration: Style.duration(220) }

      NumberAnimation {
        id: spinTurn
        target: heroIcon
        property: "spin"
        duration: Style.duration(1250)
        easing.type: Easing.OutQuart
      }
    }

    SequentialAnimation {
      id: focusSpin

      PauseAnimation { id: focusWait; duration: 0 }

      NumberAnimation {
        id: focusTurn
        target: heroIcon
        property: "spin"
        duration: Style.duration(700)
        easing.type: Easing.OutCubic
      }
    }
  }
}
