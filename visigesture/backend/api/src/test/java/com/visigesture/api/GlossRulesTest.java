package com.visigesture.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.visigesture.api.service.GlossRules;
import java.util.List;
import org.junit.jupiter.api.Test;

class GlossRulesTest {

    @Test
    void joinsFingerspellingAndMapsGlosses() {
        assertThat(GlossRules.toEnglish(List.of("HELLO", "A", "N", "N"))).isEqualTo("Hello, Ann.");
        assertThat(GlossRules.toEnglish(List.of("I LOVE YOU"))).isEqualTo("I love you.");
        assertThat(GlossRules.toEnglish(List.of("HELLO"))).isEqualTo("Hello!");
        assertThat(GlossRules.toEnglish(List.of("HELP"))).isEqualTo("Help!");
    }

    @Test
    void collapsesRepeatedWordSignsButKeepsRepeatedLetters() {
        assertThat(GlossRules.toEnglish(List.of("THANK YOU", "THANK YOU"))).isEqualTo("Thank you.");
        assertThat(GlossRules.toEnglish(List.of("L", "L"))).isEqualTo("Ll.");
        assertThat(GlossRules.toEnglish(List.of())).isEmpty();
    }
}
