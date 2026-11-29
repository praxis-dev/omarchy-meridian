import QtQuick
import qs.Commons

// The mark for where you are: a ring and four ticks, and a dot once it is
// armed. Nothing in it moves. The header's selector and the row it points at
// draw the same mark, so one reads as the switch for the other.
Item {
  id: reticle

  property color color: "white"
  property bool armed: true
  property real size: Style.space(15)

  readonly property real line: Math.max(1, Style.space(1))
  readonly property real tick: Math.round(size * 0.2)

  implicitWidth: size
  implicitHeight: size
  width: size
  height: size

  Rectangle {
    anchors.centerIn: parent
    width: Math.round(reticle.size * 0.56)
    height: width
    radius: width / 2
    color: "transparent"
    border.color: reticle.color
    border.width: reticle.line
  }

  Rectangle {
    anchors.centerIn: parent
    visible: reticle.armed
    width: Math.max(2, Math.round(reticle.size * 0.2))
    height: width
    radius: width / 2
    color: reticle.color
  }

  // Left, top, right, bottom.
  Repeater {
    model: 4

    Rectangle {
      required property int index
      readonly property bool flat: index % 2 === 0
      width: flat ? reticle.tick : reticle.line
      height: flat ? reticle.line : reticle.tick
      x: flat ? (index === 0 ? 0 : reticle.width - width) : (reticle.width - width) / 2
      y: flat ? (reticle.height - height) / 2 : (index === 1 ? 0 : reticle.height - height)
      color: reticle.color
    }
  }
}
