import QtQuick
import QtQuick.Layouts
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "Model.js" as Model
import "Greetings.js" as Greet
import "Markets.js" as Markets
import "Calendar.js" as Cal

// One city: name, weather, the people there, date (or a local greeting on
// hover) and the time, over its daylight strip. Drag the body to reorder
// while the list is in manual order, click it to turn the globe there and open
// its card: the next clock change, the next public holiday, and a checkbox for
// the local stock market's hours. Checked, the market's day is drawn under the
// daylight strip as a fine accent line with a countdown to its next stage, on the shut row too.
// A named time zone's card has the clock change alone. Every other toggle on
// the row flips the setting for the whole list.
Rectangle {
  id: row

  required property var modelData
  required property int index
  // The owning Panel: the row reads its clock, facts and drag state.
  property var panel

  readonly property color foreground: panel.foreground
  readonly property color dim: panel.dim
  readonly property color fainter: panel.fainter
  readonly property string fontFamily: panel.fontFamily

  readonly property var rowData: panel.clockRows[index]
    || ({ ready: false, label: modelData.label, id: modelData.id })
  readonly property bool ready: rowData.ready
  readonly property var greeting: Greet.greeting(rowData.id, ready ? rowData.hour : 0)
  readonly property bool removable: panel.clockRows.length > 1
  readonly property bool dragged: panel.dragIndex === index
  readonly property var people: modelData.people || []
  readonly property bool editingPeople: panel.peopleEditIndex === index
  // The row you are in, while the header's selector is on.
  readonly property bool here: panel.hereRow !== null
    && modelData.label === panel.hereRow.label && modelData.id === panel.hereRow.id
  // 0 to 1 as the mark closes on the row; it rests there and does not move again.
  property real lock: here ? 1 : 0
  Behavior on lock { NumberAnimation { duration: Style.duration(320); easing.type: Easing.OutCubic } }

  // Lightest at midday, darkest at night, so the list dims into the small hours.
  readonly property real dayFill: 0.10
  readonly property real phaseFill: {
    var p = ready ? rowData.phase : "day"
    if (p === "day") return dayFill
    if (p === "night") return 0.035
    return 0.07
  }
  readonly property real hoverLift: 0.05

  readonly property int pad: Style.space(15)
  readonly property int stripGap: Style.space(9)
  readonly property real hairline: Math.max(1, Style.space(1))

  // ---- the card
  readonly property string key: Model.factsKey(modelData)
  readonly property bool expanded: panel.expandedKey === key
  // 0 shut, 1 open: the card's height and opacity both ride on it.
  property real openness: expanded ? 1 : 0
  Behavior on openness { NumberAnimation { duration: Style.duration(320); easing.type: Easing.OutQuart } }

  // A zone row has a clock and nothing else.
  readonly property bool zoneRow: Model.isNamedZone(modelData)
  readonly property var exchange: zoneRow ? null : Markets.forZone(modelData.id)
  readonly property bool marketOn: exchange !== null && modelData.market === true
  // Storing the flag rebuilds this row, so the new one starts from the old
  // state for a moment (see Component.onCompleted) and plays the change.
  property bool flipHold: false
  property real marketReveal: marketOn !== flipHold ? 1 : 0
  Behavior on marketReveal {
    id: marketEase
    NumberAnimation { duration: Style.duration(320); easing.type: Easing.OutQuart }
  }
  Component.onCompleted: {
    if (panel.marketFlip !== key) return
    panel.marketFlip = ""
    marketEase.enabled = false
    flipHold = true
    marketEase.enabled = true
    flipHold = false
  }

  readonly property var exchangeClock: exchange ? panel.clockFor(exchange.zone) : null
  readonly property bool marketShown: ready && exchangeClock !== null && marketReveal > 0
  readonly property var market: marketShown
    ? Markets.status(exchange, panel.effectiveMs, exchangeClock, panel.holidays[exchange.country]) : null
  readonly property int stageCount: market ? market.stages.length : 0
  // The city's midnight: it moves once a day, and the market's spans with it.
  readonly property double dayStartMs: ready ? Markets.midnightMs(panel.effectiveMs, rowData.offsetMinutes) : 0
  readonly property var marketSpans: marketShown ? Markets.spans(exchange, dayStartMs, exchangeClock) : []

  // The city's own date decides its holidays; a zone row has none.
  readonly property string country: zoneRow ? "" : panel.countryOf(modelData.id)
  readonly property string today: ready ? Cal.dateKey(Model.zoneParts(panel.effectiveMs, rowData.offsetMinutes)) : ""
  readonly property var holidayInfo: Cal.holidaysAround(country === "" ? null : panel.holidays[country], today)
  readonly property var clockChange: openness > 0 ? Cal.nextChange(panel.transitions[modelData.id], panel.nowMs) : null

  function stageName(kind) {
    var t = panel.words.t
    if (kind === "pre") return t("worldclock.stagePre")
    if (kind === "open") return t("worldclock.stageOpen")
    if (kind === "post") return t("worldclock.stagePost")
    if (kind === "break") return t("worldclock.stageBreak")
    return t("worldclock.stageClosed")
  }

  // "opens in 1h 43m": the next boundary of the market's day.
  function boundaryText(m) {
    if (!m || m.untilMs < 0) return ""
    var t = panel.words.t
    var left = Markets.countdown(m.untilMs, panel.words)
    if (m.then === "open") return t("worldclock.opensIn").arg(left)
    if (m.then === "pre") return t("worldclock.preIn").arg(left)
    if (m.then === "post") return t("worldclock.postIn").arg(left)
    return t(m.stage === "open" ? "worldclock.closesIn" : "worldclock.endsIn").arg(left)
  }

  // The card's two calendar lines, each a statement and its date.
  function clockChangeLine(change) {
    var t = panel.words.t
    if (!ready) return { left: "", right: "" }
    if (!change) return { left: t("worldclock.noClockChange"), right: "" }
    var by = Model.formatScrubDelta(Math.abs(change.minutes), panel.words).slice(1)
    return { left: t(change.minutes > 0 ? "worldclock.clocksForward" : "worldclock.clocksBack").arg(by),
             right: Model.formatDate(Model.zoneParts(change.at, change.to), panel.words) }
  }

  function holidayLine(info) {
    if (zoneRow) return { left: "", right: "" }
    if (info.today !== "") return { left: info.today, right: panel.words.t("worldclock.today") }
    if (!info.next) return { left: "", right: "" }
    return { left: info.next.name, right: panel.words.date(info.next) }
  }

  width: parent.width
  // The top pad is measured to the cap height, not the line box, so the row
  // looks as tall above the name as below the strip.
  readonly property real baseHeight: (pad - panel.capGap) + rowLabels.implicitHeight + stripGap + strip.trackHeight + pad
  implicitHeight: baseHeight + marketWrap.height + cardWrap.height
  radius: Style.cornerRadius
  // Opaque: knocked-aside rows pass over one another and over the globe.
  // Hover lifts a row from its own time of day. The picked city takes the
  // brightest lifted fill whatever its time of day, so a night row picked by the
  // arrow keys never reads darker than the daytime rows around it.
  readonly property bool picked: panel.focusIndex === index && !panel.addSelected
  readonly property bool lit: rowHover.hovered || picked
  color: Model.mix(Commons.Color.popups.background, foreground,
    picked ? dayFill + hoverLift : rowHover.hovered ? phaseFill + hoverLift : phaseFill)

  // Transforms leave the Column's layout alone: the knock that clears the
  // globe's way, then the drag offset.
  transform: [
    Translate {
      x: Model.knockX(row.index, row.panel.zoom, Style.space(95))
      y: Model.knockY(row.index, row.panel.zoom, row.panel.knockFall)
    },
    Rotation {
      origin.x: row.width / 2
      origin.y: row.height / 2
      angle: Model.knockTilt(row.index, row.panel.zoom)
    },
    Scale {
      origin.x: row.width / 2
      origin.y: row.height / 2
      xScale: Model.knockShrink(row.index, row.panel.zoom)
      yScale: Model.knockShrink(row.index, row.panel.zoom)
    },
    Translate {
      y: Model.rowShift(row.index, row.panel.dragIndex, row.panel.dragTarget,
                        row.panel.dragOffset, row.panel.rowPitch)
      // The dragged row follows the pointer one-to-one; the others ease aside.
      Behavior on y {
        enabled: !row.dragged
        NumberAnimation { duration: Style.duration(130); easing.type: Easing.OutCubic }
      }
    }
  ]
  z: dragged ? 2 : lit ? 1 : 0
  opacity: dragged ? 0.9 : 1
  Behavior on opacity { NumberAnimation { duration: Style.duration(120) } }

  HoverHandler { id: rowHover }

  // Under the row's buttons, which share its top corner.
  Brackets {
    anchors.fill: parent
    visible: row.lock > 0
    opacity: row.lock
    inset: (1 - row.lock) * Style.space(9)
    color: row.dim
  }

  // The row body is the reorder grab; later siblings keep their own taps.
  MouseArea {
    id: grab
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: parent.top
    anchors.bottom: strip.top
    preventStealing: true
    // A sorted list keeps its own order, so there is nothing to grab.
    cursorShape: !row.panel.reorderable ? Qt.PointingHandCursor : row.dragged ? Qt.ClosedHandCursor : Qt.OpenHandCursor

    property real pressY: 0
    property bool armed: false

    // Measured in the Column, which does not move; the row's own frame slides
    // with the drag and would feed the offset back into itself.
    function pointerY(mouse) { return grab.mapToItem(row.parent, 0, mouse.y).y }

    function finish() { armed = false }

    onPressed: function(mouse) {
      pressY = pointerY(mouse)
      armed = false
    }

    onPositionChanged: function(mouse) {
      var dy = pointerY(mouse) - pressY
      // A few pixels of slack, so a click is never a reorder.
      if (!armed) {
        if (Math.abs(dy) < Style.space(4)) return
        armed = true
        row.panel.beginRowDrag(row.index, row.height + row.parent.spacing)
      }
      row.panel.moveRowDrag(dy)
    }

    onReleased: {
      if (armed) row.panel.releaseRowDrag()
      else { row.panel.focusOn(row.index); row.panel.toggleExpanded(row.index) }
      finish()
    }
    onCanceled: {
      row.panel.cancelRowDrag()
      finish()
    }
  }

  Column {
    id: rowLabels
    anchors.left: parent.left
    anchors.leftMargin: Style.spacing.rowPaddingX
    anchors.right: timeBlock.left
    anchors.rightMargin: Style.spacing.xl
    anchors.top: parent.top
    anchors.topMargin: row.pad - row.panel.capGap
    spacing: Style.space(2)

    // A layout so the name is what gives way when the line is tight.
    RowLayout {
      width: parent.width
      spacing: Style.space(7)

      // Caps the name at its unelided width; the Text's own implicitWidth
      // shrinks as it elides, which would make the cap circular.
      TextMetrics {
        id: nameMetrics
        font.family: row.fontFamily
        font.pixelSize: Style.font.subtitle
        font.weight: Font.DemiBold
        text: row.rowData.label
      }

      Text {
        Layout.fillWidth: true
        Layout.maximumWidth: Math.ceil(nameMetrics.advanceWidth) + 2
        Layout.minimumWidth: 0
        Layout.alignment: Qt.AlignBaseline
        textFormat: Text.PlainText
        text: row.rowData.label
        color: row.foreground
        font.family: row.fontFamily
        font.pixelSize: Style.font.subtitle
        font.weight: Font.DemiBold
        elide: Text.ElideRight
      }

      // Takes the slack, so the weather sits against the time column in every row.
      Item {
        Layout.fillWidth: true
      }

      Caption {
        Layout.alignment: Qt.AlignBaseline
        text: Model.tempLabel(row.panel.facts[Model.factsKey(row.rowData)], row.panel.units, row.panel.words)
        visible: text !== ""
        color: tempHover.hovered ? row.foreground : row.dim

        HoverHandler {
          id: tempHover
          cursorShape: Qt.PointingHandCursor
        }
        // Takes the press whole, so the row under it does not open as well.
        TapHandler {
          gesturePolicy: TapHandler.ReleaseWithinBounds
          onTapped: row.panel.toggleUnits()
        }
      }

      Caption {
        Layout.alignment: Qt.AlignBaseline
        text: row.panel.weatherGlyph(row.rowData)
        visible: text !== ""
        font.pixelSize: Style.font.bodySmall
      }
    }

    // Who is here: faces, then names. City first, people under it.
    RowLayout {
      width: parent.width
      spacing: Style.space(6)
      visible: row.people.length > 0 && !row.editingPeople

      Row {
        // Overlapping, the way a group photo stands.
        spacing: -Math.round(peopleNames.font.pixelSize * 0.3)
        Layout.alignment: Qt.AlignVCenter

        Repeater {
          model: row.people.slice(0, 4)

          Avatar {
            required property var modelData
            name: Model.personName(modelData, row.panel.profiles)
            source: {
              var profile = row.panel.profiles[Model.personHandle(modelData)]
              return profile ? profile.avatar : ""
            }
            stamp: row.panel.profileStamp
            size: Math.round(peopleNames.font.pixelSize * 1.45)
            foreground: row.foreground
            ground: row.color
            fontFamily: row.fontFamily
          }
        }
      }

      Caption {
        id: peopleNames
        Layout.fillWidth: true
        Layout.minimumWidth: 0
        Layout.alignment: Qt.AlignVCenter
        text: row.people.map(function(p) { return Model.personName(p, row.panel.profiles) }).join(", ")
        color: row.dim
        elide: Text.ElideRight
      }
    }

    // Names, or @handles for a GitHub face; Return keeps them, Escape doesn't.
    TextField {
      id: peopleField
      width: parent.width
      visible: row.editingPeople
      verticalPadding: Style.space(3)
      font.pixelSize: Style.font.caption
      font.family: row.fontFamily
      foreground: row.foreground
      placeholderText: row.panel.words.t("elsewhen.peoplePlaceholder")
      // Focused a beat later, as the city search does: in the same pass the
      // field is not yet shown and the focus does not hold.
      onVisibleChanged: if (visible) {
        text = Model.peopleText(row.people)
        cursorPosition = text.length
        Qt.callLater(function() { if (peopleField.visible) peopleField.forceActiveFocus() })
      }
      // Leaving the field keeps what was typed, the way Return does.
      onEditingFinished: if (row.editingPeople) row.panel.finishPeopleEdit(row.index, text)
      Keys.onEscapePressed: row.panel.cancelPeopleEdit()
    }

    // The date, and the greeting in its place while hovered. Stacked in one
    // slot so the row never changes size under the pointer.
    Item {
      width: parent.width
      implicitHeight: dateLine.implicitHeight

      // No greeting before the probe lands: a wrong one is worse than none.
      readonly property bool greeting: row.ready && rowHover.hovered

      Row {
        id: dateLine
        spacing: Style.spacing.sm
        opacity: parent.greeting ? 0 : 1
        visible: opacity > 0
        Behavior on opacity { NumberAnimation { duration: Style.duration(110) } }

        Caption {
          text: row.ready ? row.rowData.date : "\u2026"
          color: row.ready && row.rowData.dayLabel !== "" ? row.dim : row.fainter
        }

        Caption {
          text: "\u00b7"
          visible: row.ready && row.rowData.dayLabel !== ""
          color: row.fainter
        }

        Caption {
          text: row.ready ? row.rowData.dayLabel : ""
          visible: text !== ""
        }

        // A public holiday there today, said on the shut row too.
        Caption {
          text: "\u00b7"
          visible: row.holidayInfo.today !== ""
          color: row.fainter
        }

        Caption {
          text: row.holidayInfo.today
          visible: text !== ""
          width: Math.min(implicitWidth, Math.max(0, rowLabels.width - x))
          elide: Text.ElideRight
        }
      }

      Row {
        spacing: Style.space(5)
        opacity: parent.greeting ? 1 : 0
        visible: opacity > 0
        Behavior on opacity { NumberAnimation { duration: Style.duration(110) } }

        // Non-Latin scripts fall back per character through fontconfig.
        Caption {
          text: row.greeting.text
          color: row.foreground
        }

        // A pronunciation, not a translation; absent for Latin scripts.
        Caption {
          text: row.greeting.roman
          visible: text !== ""
          color: row.fainter
        }
      }
    }
  }

  DaylightStrip {
    id: strip
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.leftMargin: Style.spacing.rowPaddingX
    anchors.rightMargin: Style.spacing.rowPaddingX
    anchors.verticalCenter: parent.top
    anchors.verticalCenterOffset: row.baseHeight - row.pad - trackHeight / 2

    ready: row.ready
    offsetMinutes: row.ready ? row.rowData.offsetMinutes : 0
    progress: row.ready ? row.rowData.progress : 0
    fallbackLit: row.ready && row.rowData.lit
    place: row.panel.facts[Model.factsKey(row.modelData)] || null
    nowMs: row.panel.effectiveMs
    hovered: rowHover.hovered
    hour24: row.panel.hour24
    words: row.panel.words
    moonPhase: row.panel.moonPhase
    foreground: row.foreground
    fainter: row.fainter
    daylightMarker: row.panel.daylightMarker
    fontFamily: row.fontFamily

    onScrubStarted: function(fraction) { row.panel.beginScrub(row.rowData, fraction) }
    onScrubMoved: function(fraction) { row.panel.scrubTo(row.rowData, fraction) }
    onScrubEnded: row.panel.endScrub()
    onMoonShowRequested: row.panel.startMoonShow()
  }

  // ---- below the strip: the market's day, then the card
  Column {
    id: extras
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.leftMargin: Style.spacing.rowPaddingX
    anchors.rightMargin: Style.spacing.rowPaddingX
    y: row.baseHeight - row.pad

    // The market's day on the strip's own scale, and where it stands.
    Item {
      id: marketWrap
      width: parent.width
      height: marketLine.implicitHeight * row.marketReveal
      opacity: row.marketReveal
      visible: row.marketReveal > 0
      clip: true

      Column {
        id: marketLine
        width: parent.width
        topPadding: Style.space(9)
        spacing: Style.space(8)

        // Apart from the daylight above it: pre-market a fine gold line, the
        // regular session an accent bar a little slimmer than the daylight
        // track, after hours a serrated accent line, with a tick where each
        // stage starts and ends. The running stage is at full strength.
        Item {
          id: marketTrack
          width: parent.width
          height: Style.space(5)

          Repeater {
            model: row.marketSpans

            Item {
              id: span
              required property var modelData
              readonly property string kind: modelData.kind
              readonly property bool live: row.market !== null && row.market.liveStart === modelData.start
              readonly property color ink: Util.alpha(kind === "pre" ? row.panel.daylightMarker : Commons.Color.accent,
                                                      live ? 1 : kind === "post" ? 0.55 : 0.7)
              readonly property color tick: Util.alpha(Commons.Color.accent, 0.85)
              x: Math.round(parent.width * (strip.mirrored ? 1 - modelData.x1 : modelData.x0))
              width: Math.max(2, Math.round(parent.width * (modelData.x1 - modelData.x0)))
              height: parent.height

              Rectangle {
                visible: span.kind !== "post"
                anchors.verticalCenter: parent.verticalCenter
                width: parent.width
                height: span.kind === "open" ? Math.max(row.hairline + 1, strip.trackHeight - Style.space(1)) : row.hairline
                color: span.ink
                Behavior on color { ColorAnimation { duration: Style.duration(400) } }
              }

              // Saw teeth across the stage's height.
              Canvas {
                id: teeth
                visible: span.kind === "post"
                anchors.fill: parent
                readonly property color ink: span.ink
                onInkChanged: requestPaint()
                onWidthChanged: requestPaint()
                onPaint: {
                  var ctx = getContext("2d")
                  ctx.reset()
                  if (span.kind !== "post") return
                  var tooth = Math.max(3, Style.space(4))
                  var top = 0.5, bottom = height - 0.5
                  ctx.strokeStyle = teeth.ink
                  ctx.lineWidth = row.hairline
                  ctx.lineJoin = "miter"
                  ctx.beginPath()
                  ctx.moveTo(0, bottom)
                  for (var at = 0; at < width; at += tooth) {
                    ctx.lineTo(Math.min(width, at + tooth / 2), top)
                    ctx.lineTo(Math.min(width, at + tooth), bottom)
                  }
                  ctx.stroke()
                }
              }

              // The separators: one at each end of the stage. Stages that
              // meet share a tick, drawn on the same pixel.
              Rectangle { x: 0; width: row.hairline; height: parent.height; color: span.tick }
              Rectangle { x: parent.width; width: row.hairline; height: parent.height; color: span.tick }
            }
          }
        }

        Item {
          width: parent.width
          implicitHeight: stageLabel.implicitHeight

          Row {
            anchors.left: parent.left
            anchors.right: boundary.left
            anchors.rightMargin: Style.spacing.md
            spacing: Style.space(8)
            clip: true

            Caption {
              text: row.exchange ? row.exchange.name : ""
              color: row.fainter
              font.letterSpacing: Style.space(0.3)
            }

            Caption {
              id: stageLabel
              text: !row.market ? ""
                : row.market.holiday !== "" ? row.panel.words.t("worldclock.closedFor").arg(row.market.holiday)
                : row.stageName(row.market.stage)
              color: row.market && row.market.liveStart >= 0 ? row.foreground : row.dim
            }

            // A public holiday the exchange may or may not keep.
            Caption {
              text: row.market && row.market.notice !== "" ? row.panel.words.t("worldclock.marketHoliday") : ""
              visible: text !== ""
              color: row.fainter
            }
          }

          Caption {
            id: boundary
            anchors.right: parent.right
            text: row.boundaryText(row.market)
          }
        }
      }
    }

    Item {
      id: cardWrap
      width: parent.width
      height: card.implicitHeight * row.openness
      opacity: row.openness
      visible: row.openness > 0
      clip: true

      Column {
        id: card
        width: parent.width
        topPadding: Style.space(13)
        spacing: Style.space(9)

        Rectangle {
          width: parent.width
          height: row.hairline
          color: Util.alpha(row.foreground, 0.09)
        }

        FactLine { fact: row.clockChangeLine(row.clockChange) }
        FactLine { fact: row.holidayLine(row.holidayInfo) }

        Caption {
          text: row.panel.words.t("worldclock.marketNone")
          visible: !row.zoneRow && row.exchange === null
          color: row.fainter
        }

        Column {
          width: parent.width
          visible: row.exchange !== null

          // The checkbox: a fine square that fills from its center.
          Item {
            width: parent.width
            implicitHeight: toggleLabel.implicitHeight + Style.space(6)

            readonly property bool lit: toggleHover.hovered || row.marketOn

            Rectangle {
              id: box
              anchors.verticalCenter: parent.verticalCenter
              width: Style.space(11)
              height: width
              radius: Style.space(2)
              color: "transparent"
              border.width: row.hairline
              border.color: parent.lit ? row.foreground : row.dim
              Behavior on border.color { ColorAnimation { duration: Style.duration(160) } }

              Rectangle {
                anchors.centerIn: parent
                width: parent.width - Style.space(6)
                height: width
                radius: Style.space(1)
                color: row.foreground
                scale: row.marketReveal
                opacity: row.marketReveal
              }
            }

            Caption {
              id: toggleLabel
              anchors.left: box.right
              anchors.leftMargin: Style.space(9)
              anchors.verticalCenter: parent.verticalCenter
              text: row.panel.words.t("worldclock.marketHours")
              color: parent.lit ? row.foreground : row.dim
              Behavior on color { ColorAnimation { duration: Style.duration(160) } }
            }

            // Named here until the market line above takes it over.
            Caption {
              anchors.right: parent.right
              anchors.verticalCenter: parent.verticalCenter
              text: row.exchange ? row.exchange.name : ""
              color: row.fainter
              font.letterSpacing: Style.space(0.3)
              opacity: 1 - row.marketReveal
            }

            HoverHandler {
              id: toggleHover
              cursorShape: Qt.PointingHandCursor
            }
            TapHandler {
              gesturePolicy: TapHandler.ReleaseWithinBounds
              onTapped: row.panel.toggleMarketAt(row.index)
            }
          }

          // Each stage of the trading day in play, in the city's own time.
          Item {
            width: parent.width
            height: stageTable.implicitHeight * row.marketReveal
            opacity: row.marketReveal
            visible: row.marketReveal > 0
            clip: true

            Column {
              id: stageTable
              width: parent.width
              topPadding: Style.space(7)
              spacing: Style.space(5)

              Repeater {
                model: row.stageCount

                Item {
                  id: stageRow
                  required property int index
                  readonly property var stage: row.market && row.market.stages[index] ? row.market.stages[index] : null
                  readonly property string phase: stage ? stage.state : ""
                  readonly property color ink: phase === "live" ? row.foreground : phase === "done" ? row.fainter : row.dim
                  width: stageTable.width
                  implicitHeight: stageTitle.implicitHeight

                  Rectangle {
                    anchors.verticalCenter: parent.verticalCenter
                    width: Style.space(5)
                    height: width
                    radius: width / 2
                    color: Commons.Color.accent
                    opacity: stageRow.phase === "live" ? 1 : 0
                    Behavior on opacity { NumberAnimation { duration: Style.duration(400) } }
                  }

                  Caption {
                    id: stageTitle
                    x: Style.space(13)
                    text: !stageRow.stage ? ""
                      : stageRow.stage.kind === "open" ? row.panel.words.t("worldclock.stageRegular")
                      : row.stageName(stageRow.stage.kind)
                    color: stageRow.ink
                  }

                  Caption {
                    x: Style.space(101)
                    text: !stageRow.stage || !row.ready ? ""
                      : Model.formatMinuteOfDay(Markets.minuteOfDay(stageRow.stage.start, row.rowData.offsetMinutes), row.panel.hour24, row.panel.words)
                        + "\u2013"
                        + Model.formatMinuteOfDay(Markets.minuteOfDay(stageRow.stage.end, row.rowData.offsetMinutes), row.panel.hour24, row.panel.words)
                    color: stageRow.phase === "done" ? row.fainter : row.dim
                  }

                  Caption {
                    anchors.right: parent.right
                    text: !stageRow.stage ? ""
                      : stageRow.phase === "live" ? row.panel.words.t("worldclock.left").arg(Markets.countdown(stageRow.stage.ms, row.panel.words))
                      : stageRow.phase === "next" ? row.panel.words.t("worldclock.startsIn").arg(Markets.countdown(stageRow.stage.ms, row.panel.words))
                      : row.panel.words.t("worldclock.ended")
                    color: stageRow.ink
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  // The last city stays; removing it would leave no way back.
  PanelActionButton {
    id: removeButton
    anchors.horizontalCenter: parent.right
    anchors.horizontalCenterOffset: -Style.space(22) * 5 / 24
    anchors.verticalCenter: parent.top
    size: fontSize + (Style.space(22) - fontSize) * 0.85
    radius: size / 2
    color: Model.mix(Commons.Color.popups.background, row.foreground, _hot ? 0.24 : 0.14)
    borderSpec: Border.flat(Model.mix(Commons.Color.popups.background, row.foreground, _hot ? 0.65 : 0.35), Style.space(1))
    iconText: "\u00d7"
    tooltipText: row.panel.words.t("elsewhen.remove")
    foreground: row.dim
    hoverColor: row.foreground
    fontFamily: row.fontFamily
    fontSize: Style.font.bodySmall
    enabled: row.removable
    opacity: row.removable && (rowHover.hovered || removeButton._hot) ? 1 : 0
    visible: opacity > 0
    Behavior on opacity { NumberAnimation { duration: Style.duration(120) } }
    onClicked: row.panel.removeCityAt(row.index)
  }

  // Beside the ×, or in its corner on the last row, where there is no ×.
  PanelActionButton {
    id: peopleButton
    anchors.horizontalCenter: parent.right
    anchors.horizontalCenterOffset: -Style.space(22) * 5 / 24
      - (row.removable ? removeButton.size + Style.space(5) : 0)
    anchors.verticalCenter: parent.top
    size: removeButton.size
    radius: size / 2
    color: Model.mix(Commons.Color.popups.background, row.foreground, _hot ? 0.24 : 0.14)
    borderSpec: Border.flat(Model.mix(Commons.Color.popups.background, row.foreground, _hot ? 0.65 : 0.35), Style.space(1))
    iconText: "\udb80\udc14"  // account-plus
    tooltipText: row.panel.words.t("elsewhen.editPeople")
    foreground: row.dim
    hoverColor: row.foreground
    fontFamily: row.fontFamily
    fontSize: Style.font.caption
    opacity: !row.editingPeople && (rowHover.hovered || peopleButton._hot) ? 1 : 0
    visible: opacity > 0
    Behavior on opacity { NumberAnimation { duration: Style.duration(120) } }
    onClicked: row.panel.startPeopleEdit(row.index)
  }

  Column {
    id: timeBlock
    // One width for every row, so the labels beside it line up.
    width: Math.max(row.panel.timeColumnWidth, implicitWidth)
    anchors.right: parent.right
    anchors.rightMargin: Style.spacing.rowPaddingX
    anchors.verticalCenter: rowLabels.verticalCenter
    spacing: Style.space(1)

    // The hour is already the brightest thing on the row, so hover lifts the meridiem.
    LinkRow {
      id: timeLine
      anchors.right: parent.right
      spacing: Style.spacing.xs
      onClicked: row.panel.toggleHour24()

      Text {
        id: bigTime
        textFormat: Text.PlainText
        text: row.ready ? row.rowData.time : "--:--"
        color: row.foreground
        font.family: row.fontFamily
        font.pixelSize: Style.font.heading
        font.weight: Font.DemiBold
      }

      Caption {
        anchors.baseline: bigTime.baseline
        text: row.rowData.meridiem || ""
        visible: text !== ""
        color: timeLine.hovered ? row.foreground : row.dim
      }
    }

    LinkRow {
      id: offsetLine
      anchors.right: parent.right
      spacing: Style.space(5)
      visible: row.ready
      onClicked: row.panel.toggleOffsetMode()

      Caption {
        text: row.ready ? row.rowData.abbr : ""
        color: offsetLine.hovered ? row.dim : row.fainter
      }

      Caption {
        text: row.panel.offsetTextFor(row.rowData)
        visible: text !== ""
        color: offsetLine.hovered ? row.foreground : row.fainter
      }
    }
  }

  component Caption: Text {
    textFormat: Text.PlainText
    color: row.dim
    font.family: row.fontFamily
    font.pixelSize: Style.font.caption
  }

  // A statement on the left, its date on the right; the statement gives way.
  component FactLine: Item {
    property var fact: ({ left: "", right: "" })
    width: parent ? parent.width : 0
    implicitHeight: factLeft.implicitHeight
    visible: fact.left !== ""

    Caption {
      id: factLeft
      anchors.left: parent.left
      anchors.right: factRight.left
      anchors.rightMargin: Style.spacing.md
      text: parent.fact.left
      elide: Text.ElideRight
    }

    Caption {
      id: factRight
      anchors.right: parent.right
      text: parent.fact.right
      color: row.fainter
    }
  }

  component LinkRow: Row {
    id: link
    signal clicked()
    readonly property bool hovered: linkHover.hovered
    HoverHandler {
      id: linkHover
      cursorShape: Qt.PointingHandCursor
    }
    TapHandler {
      gesturePolicy: TapHandler.ReleaseWithinBounds
      onTapped: link.clicked()
    }
  }
}
