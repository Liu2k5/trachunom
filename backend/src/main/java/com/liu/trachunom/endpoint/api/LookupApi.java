package com.liu.trachunom.endpoint.api;

import com.liu.trachunom.dto.ApiConfigDto;
import com.liu.trachunom.dto.EntityDetailDto;
import com.liu.trachunom.dto.EntityDto;
import com.liu.trachunom.dto.EntityLookupDto;
import com.liu.trachunom.dto.StructureSummaryDto;
import com.liu.trachunom.endpoint.guest.EntityDetailEndpoint;
import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.entity.structure.StructureComponent;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.service.entity.EntityService;
import com.liu.trachunom.service.structure.StructureComponentService;
import com.liu.trachunom.service.structure.StructureService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * API tra cứu (chỉ đọc) cho frontend Next.js.
 * <p>
 * Chỉ gồm các thao tác đọc dữ liệu; không có endpoint cập nhật/xoá.
 * Dùng lại đúng các service/endpoint mà bản Vaadin đang dùng để kết quả tra cứu
 * giống hệt bản cũ.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class LookupApi {

    private static final int MAX_SEARCH_RESULTS = 200;

    private final EntityService entityService;
    private final EntityMapper entityMapper;
    private final EntityDetailEndpoint entityDetailEndpoint;
    private final StructureService structureService;
    private final StructureComponentService structureComponentService;

    /** Đọc cấu hình: API cập nhật từ điển có đang mở hay không. */
    @Value("${app.api.update.enabled:false}")
    private boolean updateEnabled;

    /** Cho client biết trạng thái cấu hình (API cập nhật mở hay đóng). */
    @GetMapping("/config")
    public ApiConfigDto config() {
        return new ApiConfigDto(updateEnabled);
    }

    /** Tra cứu theo quốc ngữ / chữ Nôm / âm đọc (giống ô tìm kiếm của bản cũ). */
    @GetMapping("/search")
    public List<EntityDto> search(@RequestParam(name = "q", defaultValue = "") String q,
                                  @RequestParam(name = "limit", defaultValue = "50") int limit) {
        String query = q == null ? "" : q.trim();
        if (query.isEmpty()) {
            return List.of();
        }
        int max = Math.max(1, Math.min(limit, MAX_SEARCH_RESULTS));
        return entityService.findByQuery(query).stream()
                .filter(Objects::nonNull)
                .map(entityMapper::toEntityDto)
                .filter(Objects::nonNull)
                .limit(max)
                .collect(Collectors.toList());
    }

    /** Chi tiết một thực thể: chữ, cách đọc, nghĩa, cấu tạo, dị thể, từ đồng nghĩa… */
    @GetMapping("/entities/{id}")
    public EntityLookupDto entity(@PathVariable("id") Long id) {
        EntityDetailDto detail = entityDetailEndpoint.getEntityDetail(id);
        if (detail == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy thực thể " + id);
        }

        Long structureId = detail.getStructure() == null ? null : detail.getStructure().getId();

        return new EntityLookupDto(
                detail.getId(),
                detail.getHnomString(),
                detail.getQnguString(),
                detail.getExplanationsString(),
                detail.getDescription(),
                detail.isCompound(),
                detail.isAttested(),
                detail.isStandardised(),
                detail.getStructure(),
                structureId == null ? null : structureService.getIds(structureId),
                detail.getPronunciation(),
                detail.getMeaning(),
                listOrEmpty(detail.getSynonyms()),
                listOrEmpty(detail.getVariants()),
                listOrEmpty(detail.getCompositionComponents()),
                listOrEmpty(detail.getBeingSemanticComponents()),
                listOrEmpty(detail.getBeingPhoneticComponents()),
                toEntityDtoMap(detail.getHavingSameSemanticComponents()),
                toEntityDtoMap(detail.getHavingSamePhoneticComponents()),
                listOrEmpty(detail.getEvolutions()),
                listOrEmpty(detail.getExamples()));
    }

    /** Cấu tạo của một chữ: chữ, xâu IDS, ký tự bao và các bộ trực tiếp. */
    @GetMapping("/structures/{id}")
    public StructureSummaryDto structure(@PathVariable("id") Long id) {
        Structure structure = structureService.findById(id);
        if (structure == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy cấu tạo " + id);
        }

        List<StructureComponent> components = structureComponentService.findByStructureId(id);
        List<String> parts = new ArrayList<>();
        if (components != null) {
            components.stream()
                    .filter(Objects::nonNull)
                    .sorted(Comparator.comparingLong(this::positionOf))
                    .forEach(component -> parts.add(component.getStructureComponent() == null
                            ? ""
                            : component.getStructureComponent().getCharacterString()));
        }

        return new StructureSummaryDto(
                structure.getId(),
                structure.getCharacterString(),
                structureService.getIds(id),
                structure.getStructureType() == null ? null : structure.getStructureType().getDescription(),
                parts);
    }

    private long positionOf(StructureComponent component) {
        if (component == null || component.getId() == null || component.getId().getPosition() == null) {
            return 0L;
        }
        return component.getId().getPosition().longValue();
    }

    private <T> List<T> listOrEmpty(List<T> source) {
        return source == null ? List.of() : source.stream().filter(Objects::nonNull).collect(Collectors.toList());
    }

    private Map<String, List<EntityDto>> toEntityDtoMap(Map<String, List<EntityX>> source) {
        if (source == null || source.isEmpty()) {
            return Map.of();
        }
        Map<String, List<EntityDto>> result = new LinkedHashMap<>();
        source.forEach((key, list) -> result.put(key, list == null
                ? List.of()
                : list.stream()
                .filter(Objects::nonNull)
                .map(entityMapper::toEntityDto)
                .filter(Objects::nonNull)
                .collect(Collectors.toList())));
        return result;
    }
}
