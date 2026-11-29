package com.treeprune.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;

class LabelsTest {
    @Test
    void nextLabelFollowsHighestExisting() {
        assertThat(Labels.next("C", List.of())).isEqualTo("C-1");
        assertThat(Labels.next("C", List.of("C-1", "C-7", "C-3", "junk"))).isEqualTo("C-8");
    }

    @Test
    void pointsMustBeNormalised() {
        assertThatThrownBy(() -> new Point(1.2, 0.5)).isInstanceOf(IllegalArgumentException.class);
    }
}
