package dev.andrex.chronos.task.adapter.out.linear;

import dev.andrex.chronos.task.domain.enums.TaskPriority;
import dev.andrex.chronos.task.domain.enums.TaskStatusCategory;
import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/** Maps Linear state values to task categories. An unknown value is BACKLOG, never a failure. */
final class LinearStatusMapper {

  private static final Pattern REVIEW_WORD = Pattern.compile("\\b(review|revision)\\b");
  private static final Pattern COMBINING_MARKS = Pattern.compile("\\p{M}+");

  private LinearStatusMapper() {}

  static TaskStatusCategory issueCategory(String stateType, String stateName) {
    return switch (stateType) {
      case "unstarted" -> TaskStatusCategory.TODO;
      case "started" ->
          isReview(stateName) ? TaskStatusCategory.IN_REVIEW : TaskStatusCategory.IN_PROGRESS;
      case "completed" -> TaskStatusCategory.DONE;
      case "canceled", "duplicate" -> TaskStatusCategory.CANCELED;
      default -> TaskStatusCategory.BACKLOG;
    };
  }

  static TaskStatusCategory projectCategory(String statusType) {
    return switch (statusType) {
      case "planned" -> TaskStatusCategory.TODO;
      case "started", "paused" -> TaskStatusCategory.IN_PROGRESS;
      case "completed" -> TaskStatusCategory.DONE;
      case "canceled" -> TaskStatusCategory.CANCELED;
      default -> TaskStatusCategory.BACKLOG;
    };
  }

  static TaskStatusCategory initiativeCategory(String status) {
    return switch (status.toLowerCase(Locale.ROOT)) {
      case "planned" -> TaskStatusCategory.TODO;
      case "active" -> TaskStatusCategory.IN_PROGRESS;
      case "completed" -> TaskStatusCategory.DONE;
      case "canceled" -> TaskStatusCategory.CANCELED;
      default -> TaskStatusCategory.BACKLOG;
    };
  }

  static TaskPriority priority(Integer linearPriority) {
    if (linearPriority == null) {
      return TaskPriority.NONE;
    }
    return switch (linearPriority) {
      case 1 -> TaskPriority.URGENT;
      case 2 -> TaskPriority.HIGH;
      case 3 -> TaskPriority.MEDIUM;
      case 4 -> TaskPriority.LOW;
      default -> TaskPriority.NONE;
    };
  }

  private static boolean isReview(String stateName) {
    String plain =
        COMBINING_MARKS
            .matcher(Normalizer.normalize(stateName.toLowerCase(Locale.ROOT), Normalizer.Form.NFD))
            .replaceAll("");
    return REVIEW_WORD.matcher(plain).find();
  }
}
