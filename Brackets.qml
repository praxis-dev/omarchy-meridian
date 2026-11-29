import QtQuick
import qs.Commons

// Four corner brackets round whatever this fills: the frame on the row you
// are in. `inset` pulls them in from the corners, which is how they close on
// the row when it is first marked.
Item {
  id: frame

  property color color: "white"
  property real leg: Style.space(10)
  property real inset: 0

  readonly property real line: Math.max(1, Style.space(1))

  Repeater {
    model: 4

    Item {
      id: corner
      required property int index
      readonly property bool east: index % 2 === 1
      readonly property bool south: index >= 2
      width: frame.leg
      height: frame.leg
      x: east ? frame.width - width - frame.inset : frame.inset
      y: south ? frame.height - height - frame.inset : frame.inset

      Rectangle {
        width: parent.width
        height: frame.line
        y: corner.south ? parent.height - height : 0
        color: frame.color
      }

      Rectangle {
        width: frame.line
        height: parent.height
        x: corner.east ? parent.width - width : 0
        color: frame.color
      }
    }
  }
}
