package dev.andrex.chronos.settings.adapter.out.mongo;

import dev.andrex.chronos.settings.domain.EventTypeStyle;
import dev.andrex.chronos.settings.domain.enums.BlockColor;

record EventTypeStyleDocument(String color, String customName) {

  static EventTypeStyleDocument from(EventTypeStyle style) {
    return new EventTypeStyleDocument(style.color().token(), style.customName());
  }

  EventTypeStyle toStyle() {
    return new EventTypeStyle(BlockColor.fromToken(color), customName);
  }
}
