package dev.andrex.chronos.task.application;

/** Port to the system that owns the tasks. */
public interface TaskSource {

  OpenTaskItems listOpen();
}
