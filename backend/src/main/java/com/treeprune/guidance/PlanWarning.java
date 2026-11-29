package com.treeprune.guidance;

/**
 * A warning shown with a pruning plan. severity: INFO | CAUTION | STOP.
 * source says where the rule came from so users can check it.
 */
public record PlanWarning(String code, String severity, String message, String source) {}
