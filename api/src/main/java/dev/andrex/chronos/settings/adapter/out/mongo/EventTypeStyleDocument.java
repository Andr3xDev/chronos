package dev.andrex.chronos.settings.adapter.out.mongo;

import dev.andrex.chronos.settings.domain.EventTypeStyle;
import dev.andrex.chronos.settings.domain.enums.BlockColor;

record EventTypeStyleDocument(String color, String customName) {

  static EventTypeStyleDocument from(EventTypeStyle style) {
    return new EventTypeStyleDocument(style.color().token(), style.customName());
  }

  EventTypeStyle toStyle() {
    // A stored name over the limit would otherwise make the constructor, and so GET settings, fail.
    String name =
        customName != null && customName.length() > EventTypeStyle.MAX_CUSTOM_NAME_LENGTH
            ? customName.substring(0, EventTypeStyle.MAX_CUSTOM_NAME_LENGTH)
            : customName;
    return new EventTypeStyle(BlockColor.fromToken(color), name);
  }
}
