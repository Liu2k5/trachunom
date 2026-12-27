package com.liu.trachunom.endpoint.api;

import com.liu.trachunom.dto.ApiConfigDto;
import com.liu.trachunom.dto.CharacterLookupDto;
import com.liu.trachunom.dto.CompositionMatchDto;
import com.liu.trachunom.dto.EntityDetailDto;
import com.liu.trachunom.dto.EntityDto;
import com.liu.trachunom.dto.EntityLookupDto;
import com.liu.trachunom.dto.ExampleDto;
import com.liu.trachunom.dto.ImageEvidenceDto;
import com.liu.trachunom.dto.PronunciationEvolutionNodeDto;
import com.liu.trachunom.dto.StructureNodeDto;
import com.liu.trachunom.dto.StructureSummaryDto;
import com.liu.trachunom.dto.SourceYearDto;
import com.liu.trachunom.endpoint.guest.CompositionEndpoint;
import com.liu.trachunom.endpoint.guest.EntityDetailEndpoint;
import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.entity.evidence.Source;
import com.liu.trachunom.entity.evidence.Source;
import com.liu.trachunom.entity.evidence.Image;
import com.liu.trachunom.entity.evidence.Mark;
import com.liu.trachunom.entity.pronunciation.Pronunciation;
import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.entity.structure.StructureComponent;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.service.character.CharacterService;
import com.liu.trachunom.service.entity.EntityService;
import com.liu.trachunom.service.evidence.SourceService;
import com.liu.trachunom.service.evidence.MarkService;
import com.liu.trachunom.service.example.ExampleService;
import com.liu.trachunom.service.pronunciation.PronunciationEvolutionService;
import com.liu.trachunom.service.pronunciation.PronunciationService;
import com.liu.trachunom.service.pronunciation.QuocNguService;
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
    /** Số chữ gợi ý tối đa khi tra theo cấu tạo. */
    private static final int MAX_COMPOSITION_RESULTS = 50;
    /** Số âm đọc gợi ý tối đa khi tìm bộ. */
    private static final int MAX_PRONUNCIATION_RESULTS = 200;
    /** Số chữ tra một lần khi client cần mở rộng các bộ. */
    private static final int MAX_CHARACTER_LOOKUPS = 200;
    /** Giới hạn độ sâu khi dựng cây cấu tạo (tránh đệ quy vô hạn). */
    private static final int MAX_TREE_DEPTH = 8;
    /** Giới hạn độ sâu khi dựng cây diễn biến âm đọc (tránh đệ quy vô hạn). */
    private static final int MAX_PRONUNCIATION_EVOLUTION_DEPTH = 12;

    private final EntityService entityService;
    private final EntityMapper entityMapper;
    private final CharacterService characterService;
    private final EntityDetailEndpoint entityDetailEndpoint;
    private final CompositionEndpoint compositionEndpoint;
    private final QuocNguService quocNguService;
    private final PronunciationService pronunciationService;
    private final PronunciationEvolutionService pronunciationEvolutionService;
    private final SourceService sourceService;
    private final MarkService markService;
    private final StructureService structureService;
    private final StructureComponentService structureComponentService;
    private final ExampleService exampleService;

    /** Đọc cấu hình: API cập nhật từ điển có đang mở hay không. */
    @Value("${app.api.update.enabled:false}")
    private boolean updateEnabled;

    /** Cho client biết trạng thái cấu hình (API cập nhật mở hay đóng). */
    @GetMapping("/config")
    public ApiConfigDto config() {
        return new ApiConfigDto(updateEnabled);
    }

    /** Lấy ngẫu nhiên một câu ví dụ đã có các chữ cấu thành. */
    @GetMapping("/examples/random")
    public ExampleDto randomExample() {
        return exampleService.findRandomWithWords()
                .map(entityMapper::toExampleDto)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy câu ví dụ chữ Nôm"));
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

    /**
     * Tra chữ đã có trong dữ liệu theo xâu mô tả cấu tạo (IDS) đang soạn.
     * Ưu tiên khớp chính xác, sau đó mới tới khớp một phần (giống CompositionEndpoint).
     */
    @GetMapping("/compositions")
    public List<CompositionMatchDto> compositions(@RequestParam(name = "ids", defaultValue = "") String ids,
                                                  @RequestParam(name = "limit", defaultValue = "12") int limit) {
        String query = ids == null ? "" : ids.trim();
        if (query.isEmpty()) {
            return List.of();
        }
        int max = Math.max(1, Math.min(limit, MAX_COMPOSITION_RESULTS));
        return compositionEndpoint.findCompositionMatches(query, max).stream()
                .filter(Objects::nonNull)
                .collect(Collectors.toList());
    }

    /**
     * Danh sách âm đọc (quốc ngữ) để gợi ý chữ cần chèn khi ghép cấu tạo.
     * Lọc theo chuỗi con, xâu ngắn trước rồi tới thứ tự chữ cái.
     */
    @GetMapping("/pronunciations")
    public List<String> pronunciations(@RequestParam(name = "contains", defaultValue = "") String contains,
                                       @RequestParam(name = "limit", defaultValue = "30") int limit) {
        String needle = contains == null ? "" : contains.trim().toLowerCase();
        int max = Math.max(1, Math.min(limit, MAX_PRONUNCIATION_RESULTS));
        return quocNguService.findAllPronunciations().stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .filter(value -> needle.isEmpty() || value.toLowerCase().contains(needle))
                .distinct()
                .sorted((left, right) -> left.length() == right.length()
                        ? left.compareTo(right)
                        : Integer.compare(left.length(), right.length()))
                .limit(max)
                .collect(Collectors.toList());
    }

    /**
     * Cây diễn biến âm đọc của một cách đọc: các âm trước đó (nguồn) và các âm
     * sau đó (đích) theo quan hệ pronunciation_evolution, kèm chặn vòng lặp.
     */
    @GetMapping("/pronunciations/{id}/evolution")
    public PronunciationEvolutionNodeDto pronunciationEvolution(@PathVariable("id") Long id) {
        Pronunciation pronunciation = pronunciationService.findById(id);
        if (pronunciation == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy âm đọc " + id);
        }
        return buildPronunciationEvolutionRoot(pronunciation, new java.util.HashSet<>(), 0);
    }

    private PronunciationEvolutionNodeDto buildPronunciationEvolutionRoot(Pronunciation pronunciation,
                                                                         java.util.Set<Long> path,
                                                                         int depth) {
        Long id = pronunciation.getId();
        String value = pronunciation.getString();
        if (id == null || depth > MAX_PRONUNCIATION_EVOLUTION_DEPTH || path.contains(id)) {
            return new PronunciationEvolutionNodeDto(id, value, List.of(), List.of());
        }
        java.util.Set<Long> nextPath = new java.util.HashSet<>(path);
        nextPath.add(id);

        List<PronunciationEvolutionNodeDto> ancestors = pronunciationEvolutionService.findByToPronunciationId(id).stream()
                .filter(Objects::nonNull)
                .map(evolution -> evolution.getFromPronunciation())
                .filter(Objects::nonNull)
                .map(parent -> buildPronunciationAncestor(parent, nextPath, depth + 1))
                .collect(Collectors.toList());
        List<PronunciationEvolutionNodeDto> descendants = pronunciationEvolutionService.findByFromPronunciationId(id).stream()
                .filter(Objects::nonNull)
                .map(evolution -> evolution.getToPronunciation())
                .filter(Objects::nonNull)
                .map(child -> buildPronunciationDescendant(child, nextPath, depth + 1))
                .collect(Collectors.toList());
        return new PronunciationEvolutionNodeDto(id, value, ancestors, descendants);
    }

    private PronunciationEvolutionNodeDto buildPronunciationAncestor(Pronunciation pronunciation,
                                                                      java.util.Set<Long> path,
                                                                      int depth) {
        Long id = pronunciation.getId();
        String value = pronunciation.getString();
        if (id == null || depth > MAX_PRONUNCIATION_EVOLUTION_DEPTH || path.contains(id)) {
            return new PronunciationEvolutionNodeDto(id, value, List.of(), List.of());
        }
        java.util.Set<Long> nextPath = new java.util.HashSet<>(path);
        nextPath.add(id);
        List<PronunciationEvolutionNodeDto> ancestors = pronunciationEvolutionService.findByToPronunciationId(id).stream()
                .filter(Objects::nonNull)
                .map(evolution -> evolution.getFromPronunciation())
                .filter(Objects::nonNull)
                .map(parent -> buildPronunciationAncestor(parent, nextPath, depth + 1))
                .collect(Collectors.toList());
        return new PronunciationEvolutionNodeDto(id, value, ancestors, List.of());
    }

    private PronunciationEvolutionNodeDto buildPronunciationDescendant(Pronunciation pronunciation,
                                                                       java.util.Set<Long> path,
                                                                       int depth) {
        Long id = pronunciation.getId();
        String value = pronunciation.getString();
        if (id == null || depth > MAX_PRONUNCIATION_EVOLUTION_DEPTH || path.contains(id)) {
            return new PronunciationEvolutionNodeDto(id, value, List.of(), List.of());
        }
        java.util.Set<Long> nextPath = new java.util.HashSet<>(path);
        nextPath.add(id);
        List<PronunciationEvolutionNodeDto> descendants = pronunciationEvolutionService.findByFromPronunciationId(id).stream()
                .filter(Objects::nonNull)
                .map(evolution -> evolution.getToPronunciation())
                .filter(Objects::nonNull)
                .map(child -> buildPronunciationDescendant(child, nextPath, depth + 1))
                .collect(Collectors.toList());
        return new PronunciationEvolutionNodeDto(id, value, List.of(), descendants);
    }

    /**
     * Thông tin chữ theo mã Unicode (tối đa 200 mã một lần), dùng để client mở
     * rộng một bộ thành cấu tạo của chính nó khi font không hiển thị được bộ đó.
     */
    @GetMapping("/characters")
    public List<CharacterLookupDto> characters(@RequestParam(name = "unicodes", defaultValue = "") String unicodes) {
        if (unicodes == null || unicodes.isBlank()) {
            return List.of();
        }

        List<CharacterLookupDto> result = new ArrayList<>();
        for (String part : unicodes.split(",")) {
            if (result.size() >= MAX_CHARACTER_LOOKUPS) {
                break;
            }
            String value = part.trim();
            if (value.isEmpty()) {
                continue;
            }
            try {
                CharacterX character = characterService.findByUnicode(Integer.parseInt(value));
                if (character == null || character.getUnicode() == null) {
                    continue;
                }
                result.add(new CharacterLookupDto(
                        character.getUnicode(),
                        character.getString(),
                        character.getIds()));
            } catch (NumberFormatException ignored) {
                // Bỏ qua mã không hợp lệ, vẫn trả các chữ còn lại
            }
        }
        return result;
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
                listOrEmpty(detail.getExplanations()),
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
                listOrEmpty(detail.getExamples()),
                toSourceYears(id),
                toImageEvidences(id));
    }

    /** Vùng đánh dấu của thực thể trên các ảnh dẫn chứng (kèm nguồn và số trang). */
    private List<ImageEvidenceDto> toImageEvidences(Long entityId) {
        List<Mark> marks = markService.findByEntityId(entityId);
        if (marks == null) {
            return List.of();
        }
        return marks.stream()
                .filter(Objects::nonNull)
                .map(mark -> {
                    Image image = mark.getImage();
                    Source source = image == null ? null : image.getSource();
                    return new ImageEvidenceDto(
                            mark.getId(),
                            image == null ? null : image.getId(),
                            mark.getEntity() == null ? null : mark.getEntity().getId(),
                            image == null ? null : image.getLink(),
                            mark.getCropLink(),
                            source == null ? null : source.getNameQngu(),
                            source == null ? null : source.getNameHnom(),
                            image == null ? null : image.getPage(),
                            mark.getX(),
                            mark.getY(),
                            mark.getWidth(),
                            mark.getHeight());
                })
                .collect(Collectors.toList());
    }

    /** Khoảng thời gian xuất hiện theo các nguồn tư liệu gắn với thực thể. */
    private List<SourceYearDto> toSourceYears(Long entityId) {
        List<Source> sources = sourceService.findByEntityId(entityId);
        if (sources == null) {
            return List.of();
        }
        return sources.stream()
                .filter(Objects::nonNull)
                .map(source -> new SourceYearDto(
                        source.getId(),
                        source.getNameQngu(),
                        source.getNameHnom(),
                        source.getStartYear(),
                        source.getEndYear()))
                .collect(Collectors.toList());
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
                    .sorted(this::compareComponents)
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

    /**
     * Thứ tự hiển thị các bộ: ưu tiên biểu ý, rồi tới biểu âm, cuối cùng là các bộ
     * không phân loại (trống); cùng nhóm thì theo vị trí, cuối cùng so id để thứ tự
     * luôn ổn định khi dữ liệu trùng vị trí.
     */
    private int compareComponents(StructureComponent left, StructureComponent right) {
        int byClassification = Integer.compare(classificationRank(left), classificationRank(right));
        if (byClassification != 0) {
            return byClassification;
        }
        int byPosition = Long.compare(positionOf(left), positionOf(right));
        if (byPosition != 0) {
            return byPosition;
        }
        return Long.compare(componentIdOf(left), componentIdOf(right));
    }

    /** Hình bàng (1) đứng trước thanh bàng (-1), sau đó mới tới các bộ khác. */
    private int classificationRank(StructureComponent component) {
        if (component == null || component.getStructureClassification() == null
                || component.getStructureClassification().getId() == null) {
            return 2;
        }
        long id = component.getStructureClassification().getId();
        if (id == 1L) {
            return 0;
        }
        if (id == -1L) {
            return 1;
        }
        return 2;
    }

    private long componentIdOf(StructureComponent component) {
        if (component == null || component.getStructureComponent() == null
                || component.getStructureComponent().getId() == null) {
            return Long.MAX_VALUE;
        }
        return component.getStructureComponent().getId();
    }

    /**
     * Cây cấu tạo của một chữ: mỗi mắt là một cấu tạo, con là các bộ trực tiếp
     * kèm phân loại (hình bàng / thanh bàng / khác) để frontend tô màu như bản cũ.
     */
    @GetMapping("/structures/{id}/tree")
    public StructureNodeDto structureTree(@PathVariable("id") Long id) {
        Structure structure = structureService.findById(id);
        if (structure == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy cấu tạo " + id);
        }
        return buildStructureNode(structure, null, new java.util.HashSet<>(), 0);
    }

    private StructureNodeDto buildStructureNode(Structure structure,
                                                String classification,
                                                java.util.Set<Long> ancestors,
                                                int depth) {
        Long structureId = structure.getId();
        String character = structure.getCharacterString();
        String operator = structure.getStructureType() == null
                ? null
                : structure.getStructureType().getDescription();

        if (structureId == null || depth > MAX_TREE_DEPTH || ancestors.contains(structureId)) {
            return new StructureNodeDto(structureId, character, operator, classification, "1fr", List.of());
        }

        java.util.Set<Long> path = new java.util.HashSet<>(ancestors);
        path.add(structureId);

        List<StructureComponent> components = structureComponentService.findByStructureId(structureId);
        List<StructureNodeDto> children = new ArrayList<>();
        if (components != null) {
            components.stream()
                    .filter(Objects::nonNull)
                    .sorted(this::compareComponents)
                    .forEach(component -> {
                        Structure child = component.getStructureComponent();
                        if (child == null) {
                            return;
                        }
                        children.add(buildStructureNode(child, classificationOf(component), path, depth + 1));
                    });
        }

        // Mẫu lưới cho hàng bộ con: mỗi bộ chiếm số cột theo số lá của nó
        // (giống getGridTemplateColumnsByStructureId của bản Vaadin cũ).
        String gridTemplateColumns = children.isEmpty()
                ? "1fr"
                : children.stream()
                .map(child -> leafCount(child) + "fr")
                .collect(java.util.stream.Collectors.joining(" "));

        return new StructureNodeDto(structureId, character, operator, classification, gridTemplateColumns, children);
    }

    /** Số lá của một mắt (mắt không có con tính là 1). */
    private int leafCount(StructureNodeDto node) {
        List<StructureNodeDto> children = node.children();
        if (children == null || children.isEmpty()) {
            return 1;
        }
        int total = 0;
        for (StructureNodeDto child : children) {
            total += leafCount(child);
        }
        return Math.max(total, 1);
    }

    private String classificationOf(StructureComponent component) {
        if (component == null || component.getStructureClassification() == null
                || component.getStructureClassification().getId() == null) {
            return "other";
        }
        long classificationId = component.getStructureClassification().getId();
        if (classificationId == 1L) {
            return "semantic";
        }
        if (classificationId == -1L) {
            return "phonetic";
        }
        return "other";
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
