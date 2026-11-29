package com.treeprune.plan;

/**
 * A proposed cut is never approved automatically. Only an explicit review call can
 * move it to APPROVED, and any later edit to an approved cut moves it back to PROPOSED.
 */
public enum ReviewStatus { PROPOSED, APPROVED, REJECTED }
