package dev.andrex.chronos.task.adapter.in.rest;

import dev.andrex.chronos.task.application.ConnectionStatus;

public record ConnectionResponse(ConnectionStatus status) {}
