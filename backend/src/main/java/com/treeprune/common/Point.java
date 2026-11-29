package com.treeprune.common;

/** A point in normalised image coordinates: 0..1 from the left and from the top. */
public record Point(double x, double y) {
    public Point {
        if (x < 0 || x > 1 || y < 0 || y > 1) {
            throw new IllegalArgumentException("Point coordinates must be between 0 and 1");
        }
    }
}
