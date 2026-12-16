package com.liu.trachunom.dto;

import java.util.List;

/**
 * Một nút trong cây diễn biến âm đọc của một cách đọc.
 *
 * @param id                  id cách đọc
 * @param pronunciationString âm đọc (quốc ngữ)
 * @param ancestors           các âm đọc trước đó (đi vào âm này)
 * @param descendants         các âm đọc sau đó (đi ra từ âm này)
 */
public record PronunciationEvolutionNodeDto(
        Long id,
        String pronunciationString,
        List<PronunciationEvolutionNodeDto> ancestors,
        List<PronunciationEvolutionNodeDto> descendants
) {
}
