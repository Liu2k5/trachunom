package com.liu.trachunom.client;

import java.util.Map;

import com.liu.trachunom.entity.evidence.Style;

public record GlyphResponse(
    // String trienGlyph,
    // String leGlyph,
    // String khaiGlyph,
    // String hanhGlyph,
    // String thaoGlyph
    Map<Style, String> glyphs
) {}
