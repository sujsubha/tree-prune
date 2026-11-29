package com.treeprune.common;

/**
 * Until authentication is added (backlog item AUTH-1), the acting user is taken
 * from the X-User-Name header the frontend sends. This is NOT security; it only
 * fills audit fields so the trail is meaningful in demos.
 */
public final class Actor {
    public static final String HEADER = "X-User-Name";

    private Actor() {}

    public static String orAnonymous(String headerValue) {
        return headerValue == null || headerValue.isBlank() ? "anonymous" : headerValue.trim();
    }
}
