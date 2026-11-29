package com.treeprune.common;

import java.util.Collection;

/** Generates short human labels like B-3 or C-12. */
public final class Labels {
    private Labels() {}

    public static String next(String prefix, Collection<String> existing) {
        int max = 0;
        for (String label : existing) {
            if (label != null && label.startsWith(prefix + "-")) {
                try {
                    max = Math.max(max, Integer.parseInt(label.substring(prefix.length() + 1)));
                } catch (NumberFormatException ignored) {
                    // not one of ours
                }
            }
        }
        return prefix + "-" + (max + 1);
    }
}
