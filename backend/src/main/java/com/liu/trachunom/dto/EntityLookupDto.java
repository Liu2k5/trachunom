package com.liu.trachunom.dto;

import java.util.List;
import java.util.Map;

/**
 * Dữ liệu tra cứu chi tiết một thực thể, dành riêng cho API đọc (Next.js).
 * Mọi trường tham chiếu đều đã được đổi sang DTO phẳng để serialize an toàn.
 */
public record EntityLookupDto(
        Long id,
        String hnomString,
        String qnguString,
        String explanationsString,
        String description,
        boolean compound,
        boolean attested,
        boolean standardised,
        StructureDto structure,
        String structureIds,
        PronunciationDto pronunciation,
        MeaningDto meaning,
        List<EntityDto> synonyms,
        List<EntityDto> variants,
        List<EntityDto> compositionComponents,
        List<EntityDto> beingSemanticComponents,
        List<EntityDto> beingPhoneticComponents,
        Map<String, List<EntityDto>> havingSameSemanticComponents,
        Map<String, List<EntityDto>> havingSamePhoneticComponents,
        List<EntityEvolutionDto> evolutions,
        List<ExampleDto> examples,
        List<SourceYearDto> sources,
        List<ImageEvidenceDto> evidences
) {
}
