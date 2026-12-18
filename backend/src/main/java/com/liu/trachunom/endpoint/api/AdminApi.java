package com.liu.trachunom.endpoint.api;

import com.liu.trachunom.dto.CharacterDto;
import com.liu.trachunom.dto.EntityCompositionDto;
import com.liu.trachunom.dto.EntityDto;
import com.liu.trachunom.dto.EntityEvolutionDto;
import com.liu.trachunom.dto.ExampleDto;
import com.liu.trachunom.dto.ExampleWordDto;
import com.liu.trachunom.dto.ExplanationDto;
import com.liu.trachunom.dto.ImageDto;
import com.liu.trachunom.dto.LanguageDto;
import com.liu.trachunom.dto.MarkDto;
import com.liu.trachunom.dto.MeaningDto;
import com.liu.trachunom.dto.MeaningExplanationDto;
import com.liu.trachunom.dto.PronunciationDto;
import com.liu.trachunom.dto.PronunciationEvolutionDto;
import com.liu.trachunom.dto.QuocNguDto;
import com.liu.trachunom.dto.RadicalDto;
import com.liu.trachunom.dto.SourceDto;
import com.liu.trachunom.dto.StructureDto;
import com.liu.trachunom.dto.StructureComponentDto;
import com.liu.trachunom.dto.StyleDto;
import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.character.Radical;
import com.liu.trachunom.entity.entity.EntityComposition;
import com.liu.trachunom.entity.entity.EntityCompositionId;
import com.liu.trachunom.entity.entity.EntityEvolution;
import com.liu.trachunom.entity.entity.EntityEvolutionId;
import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.entity.evidence.Image;
import com.liu.trachunom.entity.evidence.Mark;
import com.liu.trachunom.entity.evidence.Source;
import com.liu.trachunom.entity.example.Example;
import com.liu.trachunom.entity.example.ExampleWord;
import com.liu.trachunom.entity.example.ExampleWordId;
import com.liu.trachunom.entity.meaning.Explanation;
import com.liu.trachunom.entity.meaning.Meaning;
import com.liu.trachunom.entity.meaning.MeaningExplanation;
import com.liu.trachunom.entity.meaning.MeaningExplanationId;
import com.liu.trachunom.entity.pronunciation.Pronunciation;
import com.liu.trachunom.entity.pronunciation.PronunciationEvolution;
import com.liu.trachunom.entity.pronunciation.PronunciationEvolutionId;
import com.liu.trachunom.entity.pronunciation.QuocNgu;
import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.entity.structure.StructureClassification;
import com.liu.trachunom.entity.structure.StructureComponent;
import com.liu.trachunom.entity.structure.StructureComponentId;
import com.liu.trachunom.entity.structure.StructureType;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.repository.CharacterRepository;
import com.liu.trachunom.repository.EntityRepository;
import com.liu.trachunom.service.character.CharacterService;
import com.liu.trachunom.service.character.RadicalService;
import com.liu.trachunom.service.entity.EntityCompositionService;
import com.liu.trachunom.service.entity.EntityEvolutionService;
import com.liu.trachunom.service.entity.EntityService;
import com.liu.trachunom.service.entity.EvolutionDescriptionService;
import com.liu.trachunom.service.entity.LanguageService;
import com.liu.trachunom.service.evidence.ImageService;
import com.liu.trachunom.service.evidence.MarkService;
import com.liu.trachunom.service.evidence.SourceService;
import com.liu.trachunom.service.evidence.StyleService;
import com.liu.trachunom.service.media.EvidenceMediaService;
import com.liu.trachunom.service.media.ImageCropService;
import com.liu.trachunom.service.example.ExampleService;
import com.liu.trachunom.service.example.ExampleWordService;
import com.liu.trachunom.service.meaning.ExplanationService;
import com.liu.trachunom.service.meaning.MeaningExplanationService;
import com.liu.trachunom.service.meaning.MeaningService;
import com.liu.trachunom.service.pronunciation.PronunciationEvolutionService;
import com.liu.trachunom.service.pronunciation.PronunciationService;
import com.liu.trachunom.service.pronunciation.QuocNguService;
import com.liu.trachunom.service.structure.StructureService;
import com.liu.trachunom.service.structure.StructureClassificationService;
import com.liu.trachunom.service.structure.StructureComponentService;
import com.liu.trachunom.service.structure.StructureTypeService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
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

/**
 * API quản lý từ điển cho bảng điều khiển Next.js.
 * <p>
 * Thay cho các endpoint Hilla của bản Vaadin: mỗi tài nguyên có danh sách (kèm
 * tìm kiếm), tạo mới, cập nhật và xoá. Dùng lại đúng các mapper/service của ứng
 * dụng để dữ liệu lưu xuống giống bản cũ.
 * <p>
 * Chỉ đăng ký khi bật {@code app.api.update.enabled=true}.
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.api.update.enabled", havingValue = "true")
public class AdminApi {

    /** Số dòng tối đa trả về cho một danh sách. */
    private static final int MAX_ROWS = 50;
    /** Số lựa chọn tối đa trong các ô chọn của biểu mẫu (giới hạn 50 kết quả). */
    private static final int MAX_OPTIONS = 50;

    private final CharacterService characterService;
    private final CharacterRepository characterRepository;
    private final EntityRepository entityRepository;
    private final RadicalService radicalService;
    private final EntityService entityService;
    private final EntityCompositionService entityCompositionService;
    private final EntityEvolutionService entityEvolutionService;
    private final EvolutionDescriptionService evolutionDescriptionService;
    private final LanguageService languageService;
    private final StyleService styleService;
    private final SourceService sourceService;
    private final ImageService imageService;
    private final MarkService markService;
    private final ImageCropService imageCropService;
    private final EvidenceMediaService evidenceMediaService;
    private final ExampleService exampleService;
    private final ExampleWordService exampleWordService;
    private final ExplanationService explanationService;
    private final MeaningService meaningService;
    private final MeaningExplanationService meaningExplanationService;
    private final PronunciationService pronunciationService;
    private final PronunciationEvolutionService pronunciationEvolutionService;
    private final QuocNguService quocNguService;
    private final StructureService structureService;
    private final StructureComponentService structureComponentService;
    private final StructureClassificationService structureClassificationService;
    private final StructureTypeService structureTypeService;
    private final EntityMapper entityMapper;

    // ------------------------------------------------------------------ chọn lựa

    /** Dữ liệu cho các ô chọn trong biểu mẫu (bộ thủ, ngôn ngữ, nguồn…). */
    @GetMapping("/lookups")
    public Map<String, List<Option>> lookups() {
        Map<String, List<Option>> result = new LinkedHashMap<>();
        result.put("radicals", radicalService.findAll().stream()
                .filter(Objects::nonNull)
                .map(radical -> new Option(radical.getId(), radical.getString()))
                .toList());
        result.put("languages", languageService.findAll().stream()
                .filter(Objects::nonNull)
                .map(language -> new Option(String.valueOf(language.getId()), language.getAbbreviation()))
                .toList());
        result.put("styles", styleService.findAll().stream()
                .filter(Objects::nonNull)
                .map(style -> new Option(String.valueOf(style.getId()), style.getDescription()))
                .toList());
        result.put("sources", sourceService.findAll().stream()
                .filter(Objects::nonNull)
                .map(source -> new Option(String.valueOf(source.getId()), source.getNameQngu()))
                .toList());
        result.put("structureTypes", structureTypeService.findAll().stream()
                .filter(Objects::nonNull)
                .map(type -> new Option(String.valueOf(type.getId()), type.getDescription()))
                .toList());
        result.put("structureClassifications", structureClassificationService.findAll().stream()
                .filter(Objects::nonNull)
                .map(classification -> new Option(String.valueOf(classification.getId()),
                        classification.getDescription()))
                .toList());
        result.put("structures", limited(structureService.findAll()).stream()
                .map(structure -> {
                    StructureDto dto = entityMapper.toStructureDto(structure);
                    String detail = dto == null ? null : dto.getCharacterWithPronunciationsString();
                    if (detail == null || detail.isBlank()) {
                        detail = dto == null ? null : dto.getCharacterString();
                    }
                    // Xâu "191 繄 ê" đã có id ở đầu: bỏ đi để nhãn không lặp số
                    if (detail != null) {
                        detail = detail.replaceFirst("^\\d+\\s*", "").trim();
                    }
                    return new Option(String.valueOf(structure.getId()),
                            structure.getId() + " · " + safe(detail));
                })
                .toList());
        result.put("quocNgus", limited(quocNguService.findAll()).stream()
                .map(quocNgu -> new Option(String.valueOf(quocNgu.getId()), quocNgu.getDescription()))
                .toList());
        result.put("pronunciations", limited(pronunciationService.findAll()).stream()
                .map(pronunciation -> new Option(String.valueOf(pronunciation.getId()),
                        pronunciationOptionLabel(entityMapper.toPronunciationDto(pronunciation))))
                .toList());
        Map<Long, List<String>> meaningCharacters = meaningCharacters();
        result.put("meanings", limited(meaningService.findAll()).stream()
                // Ý nghĩa chưa có giải nghĩa được xếp lên đầu để dễ bổ sung
                .sorted(Comparator.comparingInt((Meaning meaning) ->
                        isBlank(meaning.getExplanationsString()) ? 0 : 1))
                .map(meaning -> new Option(String.valueOf(meaning.getId()),
                        meaningOptionLabel(meaning, meaningCharacters.getOrDefault(meaning.getId(), List.of())),
                        isBlank(meaning.getExplanationsString())))
                .toList());
        result.put("explanations", limited(explanationService.findAll()).stream()
                .map(explanation -> new Option(String.valueOf(explanation.getId()), explanation.getDescription()))
                .toList());
        // Sắp xếp trước khi giới hạn số dòng để mọi thực thể có xâu mô tả trống
        // đều được đưa lên đầu danh sách, kể cả khi bảng có nhiều hơn MAX_OPTIONS dòng.
        List<EntityDto> entityDtos = entityService.findAll().stream()
                .filter(Objects::nonNull)
                .map(entityMapper::toEntityDto)
                .filter(Objects::nonNull)
                // Thực thể chưa có xâu mô tả được xếp lên đầu; cùng nhóm thì ưu tiên
                // thực thể chưa có giải nghĩa để dễ bổ sung.
                .sorted(Comparator.comparingInt((EntityDto dto) ->
                                isBlank(dto.getDescription()) ? 0 : 1)
                        .thenComparingInt(dto -> isBlank(dto.getExplanationsString()) ? 0 : 1))
                .limit(MAX_OPTIONS)
                .toList();
        result.put("entities", entityDtos.stream()
                .map(dto -> new Option(String.valueOf(dto.getId()),
                        dto.getId() + " · " + safe(dto.getHnomString()) + " " + safe(dto.getQnguString()),
                        isBlank(dto.getDescription()),
                        entitySearchText(dto)))
                .toList());
        // Như "entities" nhưng kèm giải nghĩa ngắn (dùng cho ô chọn thực thể thêm vào ví dụ)
        result.put("entitiesWithMeaning", entityDtos.stream()
                .map(dto -> new Option(String.valueOf(dto.getId()), entityOptionLabel(dto),
                        isBlank(dto.getDescription()), entitySearchText(dto)))
                .toList());
        result.put("evolutionDescriptions", evolutionDescriptionService.findAll().stream()
                .filter(Objects::nonNull)
                .map(description -> new Option(String.valueOf(description.getId()), description.getDescription()))
                .toList());
        result.put("examples", limited(exampleService.findAll()).stream()
                .map(example -> {
                    ExampleDto dto = entityMapper.toExampleDto(example);
                    String label = example.getId() + " · "
                            + safe(dto == null ? null : dto.getHnomString())
                            + " " + safe(dto == null ? null : dto.getQnguString());
                    return new Option(String.valueOf(example.getId()), label.trim());
                })
                .toList());
        return result;
    }

    // ------------------------------------------------------------------ bộ thủ

    @GetMapping("/radicals")
    public List<RadicalDto> radicals(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return radicalService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(radical -> needle.isEmpty() || matches(radical.getString(), needle)
                        || matches(radical.getId(), needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toRadicalDto)
                .toList();
    }

    @PostMapping("/radicals")
    public RadicalDto createRadical(@RequestBody RadicalDto dto) {
        dto.setId(null);
        return saveRadical(dto);
    }

    @PutMapping("/radicals/{id}")
    public RadicalDto updateRadical(@PathVariable("id") String id, @RequestBody RadicalDto dto) {
        dto.setId(id);
        return saveRadical(dto);
    }

    private RadicalDto saveRadical(RadicalDto dto) {
        Radical saved = radicalService.save(entityMapper.toRadical(dto));
        return entityMapper.toRadicalDto(saved);
    }

    @DeleteMapping("/radicals/{id}")
    public void deleteRadical(@PathVariable("id") String id) {
        radicalService.deleteById(id);
    }

    // Ngôn ngữ và phong cách là dữ liệu gần như cố định: chỉ còn trong danh sách
    // lựa chọn của biểu mẫu (lookups), không mở API thêm/sửa/xoá.

    // ------------------------------------------------------------------ nguồn

    @GetMapping("/sources")
    public List<SourceDto> sources(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return sourceService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(source -> needle.isEmpty()
                        || matches(source.getNameQngu(), needle)
                        || matches(source.getNameHnom(), needle)
                        || matches(source.getAuthorQngu(), needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toSourceDto)
                .toList();
    }

    @PostMapping("/sources")
    public SourceDto createSource(@RequestBody SourceDto dto) {
        dto.setId(null);
        return saveSource(dto);
    }

    @PutMapping("/sources/{id}")
    public SourceDto updateSource(@PathVariable("id") Long id, @RequestBody SourceDto dto) {
        dto.setId(id);
        return saveSource(dto);
    }

    private SourceDto saveSource(SourceDto dto) {
        Source saved = sourceService.save(entityMapper.toSource(dto));
        return entityMapper.toSourceDto(saved);
    }

    @DeleteMapping("/sources/{id}")
    public void deleteSource(@PathVariable("id") Long id) {
        sourceService.deleteById(id);
    }

    // ------------------------------------------------------------------ ảnh dẫn chứng

    /** Ảnh trang tư liệu dùng làm dẫn chứng; tìm theo nguồn, trang, liên kết hay id. */
    @GetMapping("/images")
    public List<ImageDto> images(@RequestParam(name = "q", defaultValue = "") String q,
                                 @RequestParam(name = "sourceId", required = false) Long sourceId) {
        String needle = normalize(q);
        Long idQuery = parseLong(q);
        List<Image> rows = new ArrayList<>();
        if (idQuery != null) {
            Image byId = imageService.findById(idQuery);
            if (byId != null) {
                rows.add(byId);
            }
        }
        if (rows.isEmpty()) {
            rows.addAll(imageService.findAll());
        }
        return rows.stream()
                .filter(Objects::nonNull)
                .filter(image -> sourceId == null
                        || (image.getSource() != null && sourceId.equals(image.getSource().getId())))
                .filter(image -> needle.isEmpty()
                        || String.valueOf(image.getId()).equals(needle)
                        || String.valueOf(image.getPage()).equals(needle)
                        || matches(image.getLink(), needle)
                        || matches(image.getSource() == null ? null : image.getSource().getNameQngu(), needle)
                        || matches(image.getSource() == null ? null : image.getSource().getNameHnom(), needle))
                .sorted(Comparator.comparing(Image::getPage, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Image::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(MAX_ROWS)
                .map(entityMapper::toImageDto)
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping("/images")
    public ImageDto createImage(@RequestBody ImageDto dto) {
        dto.setId(null);
        return saveImage(dto);
    }

    @PutMapping("/images/{id}")
    public ImageDto updateImage(@PathVariable("id") Long id, @RequestBody ImageDto dto) {
        dto.setId(id);
        return saveImage(dto);
    }

    private ImageDto saveImage(ImageDto dto) {
        Image saved = imageService.save(entityMapper.toImage(dto));
        return entityMapper.toImageDto(saved);
    }

    @DeleteMapping("/images/{id}")
    public void deleteImage(@PathVariable("id") Long id) {
        // Xoá luôn vùng đánh dấu và các tệp ảnh (gốc + ảnh cắt) trên kho R2
        evidenceMediaService.delete(id);
    }

    // ------------------------------------------------------------------ đánh dấu trên ảnh

    /** Các vùng đánh dấu chữ trên một ảnh dẫn chứng. */
    @GetMapping("/images/{id}/marks")
    public List<MarkDto> imageMarks(@PathVariable("id") Long id) {
        return markService.findByImageId(id).stream()
                .filter(Objects::nonNull)
                .map(entityMapper::toMarkDto)
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping("/marks")
    public MarkDto createMark(@RequestBody MarkDto dto) {
        if (dto != null) {
            dto.setId(null);
        }
        return saveMark(dto);
    }

    /** Sửa toạ độ (hoặc đổi chữ) của một vùng đánh dấu đã có. */
    @PutMapping("/marks/{id}")
    public MarkDto updateMark(@PathVariable("id") Long id, @RequestBody MarkDto dto) {
        Mark existing = markService.findById(id);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy vùng đánh dấu " + id);
        }
        if (dto == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu dữ liệu vùng đánh dấu");
        }
        dto.setId(id);
        if (dto.getImageId() == null && existing.getImage() != null) {
            dto.setImageId(existing.getImage().getId());
        }
        if (dto.getEntityId() == null && existing.getEntity() != null) {
            dto.setEntityId(existing.getEntity().getId());
        }
        return saveMark(dto);
    }

    private MarkDto saveMark(MarkDto dto) {
        if (dto == null || dto.getImageId() == null || dto.getEntityId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Thiếu ảnh hoặc thực thể của vùng đánh dấu");
        }
        if (imageService.findById(dto.getImageId()) == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy ảnh " + dto.getImageId());
        }
        if (entityService.findById(dto.getEntityId()) == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy thực thể " + dto.getEntityId());
        }
        Mark saved = markService.save(entityMapper.toMark(dto));
        // Cắt ngay ảnh nhỏ của vùng đánh dấu để trang chi tiết thực thể hiển thị được
        String cropLink = imageCropService.cropAndUpload(saved.getImage(), saved);
        if (cropLink != null) {
            saved.setCropLink(cropLink);
            saved = markService.save(saved);
        }
        return entityMapper.toMarkDto(saved);
    }

    @DeleteMapping("/marks/{id}")
    public void deleteMark(@PathVariable("id") Long id) {
        Mark mark = markService.findById(id);
        if (mark == null) {
            return;
        }
        imageCropService.deleteCrop(mark);
        markService.deleteById(id);
    }

    // ------------------------------------------------------------------ ký tự

    /**
     * Tra chữ để sửa: nhận ký tự, mã Unicode (dạng số hoặc U+XXXX) hay một phần
     * xâu IDS. Không nhập gì thì trả một trang đầu để duyệt.
     */
    @GetMapping("/characters")
    public List<CharacterDto> characters(@RequestParam(name = "q", defaultValue = "") String q,
                                         @RequestParam(name = "limit", defaultValue = "50") int limit) {
        int max = Math.max(1, Math.min(limit, MAX_ROWS));
        String query = q == null ? "" : q.trim();
        List<CharacterX> rows;
        if (query.isEmpty()) {
            rows = characterRepository.findAll(PageRequest.of(0, max)).getContent();
        } else {
            Map<Integer, CharacterX> found = new LinkedHashMap<>();
            Integer unicode = parseUnicode(query);
            if (unicode != null) {
                CharacterX byUnicode = characterService.findByUnicode(unicode);
                if (byUnicode != null) {
                    found.put(byUnicode.getUnicode(), byUnicode);
                }
            }
            int first = query.codePointAt(0);
            CharacterX byCharacter = characterService.findByUnicode(first);
            if (byCharacter != null) {
                found.putIfAbsent(byCharacter.getUnicode(), byCharacter);
            }
            characterService.findByIdsContaining(query).stream()
                    .filter(Objects::nonNull)
                    .limit(max)
                    .forEach(character -> found.putIfAbsent(character.getUnicode(), character));
            rows = new ArrayList<>(found.values());
        }
        return rows.stream()
                .filter(Objects::nonNull)
                .limit(max)
                .map(entityMapper::toCharacterDto)
                .toList();
    }

    @PostMapping("/characters")
    public CharacterDto createCharacter(@RequestBody CharacterSaveRequest request) {
        return saveCharacter(null, request);
    }

    @PutMapping("/characters/{unicode}")
    public CharacterDto updateCharacter(@PathVariable("unicode") Integer unicode,
                                        @RequestBody CharacterSaveRequest request) {
        return saveCharacter(unicode, request);
    }

    private CharacterDto saveCharacter(Integer unicode, CharacterSaveRequest request) {
        Integer target = unicode;
        if (target == null && request != null && request.unicode() != null) {
            target = request.unicode();
        }
        if (target == null && request != null && request.character() != null && !request.character().isBlank()) {
            target = request.character().trim().codePointAt(0);
        }
        if (target == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu ký tự hoặc mã Unicode");
        }

        CharacterX character = characterService.findByUnicode(target);
        if (character == null) {
            character = new CharacterX();
            character.setUnicode(target);
        }
        if (request != null) {
            if (request.ids() != null) {
                character.setIds(request.ids().trim());
            }
            if (request.additionalStrokeNumber() != null) {
                character.setAdditionalStrokeNumber(request.additionalStrokeNumber());
            }
            if (request.totalStrokeNumber() != null) {
                character.setTotalStrokeNumber(request.totalStrokeNumber());
            }
            if (request.radicalId() != null && !request.radicalId().isBlank()) {
                character.setRadical(radicalService.findById(request.radicalId()));
            }
        }
        characterService.save(character);
        return entityMapper.toCharacterDto(character);
    }

    @DeleteMapping("/characters/{unicode}")
    public void deleteCharacter(@PathVariable("unicode") Integer unicode) {
        characterService.delete(unicode);
    }

    // ------------------------------------------------------------------ cấu tạo

    /**
     * Tìm cấu tạo theo chữ, mã id hoặc **cách đọc** của thực thể dùng cấu tạo đó
     * (gõ “bông” vẫn ra cấu tạo 𱽐, không cần gõ đúng chữ hay id).
     */
    @GetMapping("/structures")
    public List<StructureDto> structures(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        Map<Long, List<String>> readings = needle.isEmpty() ? Map.of() : structureReadings();
        return structureService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(structure -> needle.isEmpty()
                        || String.valueOf(structure.getId()).equals(needle)
                        || matches(structure.getCharacterString(), needle)
                        || readings.getOrDefault(structure.getId(), List.of()).stream()
                                .anyMatch(reading -> matches(reading, needle)))
                .limit(MAX_ROWS)
                .map(entityMapper::toStructureDto)
                .toList();
    }

    /** Cách đọc của các thực thể, gom theo mã cấu tạo (một truy vấn duy nhất). */
    private Map<Long, List<String>> structureReadings() {
        Map<Long, List<String>> readings = new LinkedHashMap<>();
        for (Object[] row : entityRepository.findStructureReadings()) {
            if (row == null || row.length < 2 || row[0] == null || row[1] == null) {
                continue;
            }
            Long structureId = ((Number) row[0]).longValue();
            readings.computeIfAbsent(structureId, key -> new ArrayList<>()).add(String.valueOf(row[1]));
        }
        return readings;
    }

    @PostMapping("/structures")
    public StructureDto createStructure(@RequestBody StructureDto dto) {
        dto.setId(null);
        return saveStructure(dto);
    }

    @PutMapping("/structures/{id}")
    public StructureDto updateStructure(@PathVariable("id") Long id, @RequestBody StructureDto dto) {
        dto.setId(id);
        return saveStructure(dto);
    }

    private StructureDto saveStructure(StructureDto dto) {
        Structure saved = structureService.save(entityMapper.toStructure(dto));
        return entityMapper.toStructureDto(saved);
    }

    @DeleteMapping("/structures/{id}")
    public void deleteStructure(@PathVariable("id") Long id) {
        structureService.deleteById(id);
    }

    // ------------------------------------------------------------------ bộ của cấu tạo

    /** Các bộ con trực tiếp của một cấu tạo, sắp theo vị trí. */
    @GetMapping("/structures/{id}/components")
    public List<StructureComponentDto> structureComponents(@PathVariable("id") Long id) {
        return structureComponentService.findByStructureId(id).stream()
                .filter(Objects::nonNull)
                .filter(component -> component.getId() != null)
                .sorted(Comparator.comparingInt(AdminApi::positionOf))
                .map(entityMapper::toStructureComponentDto)
                .filter(Objects::nonNull)
                .toList();
    }

    /**
     * Thêm một cấu tạo con vào quan hệ với cấu tạo gốc. Không nhập vị trí thì
     * bộ mới được xếp vào cuối (vị trí trống kế tiếp).
     */
    @PostMapping("/structures/{id}/components")
    public StructureComponentDto addStructureComponent(@PathVariable("id") Long id,
                                                       @RequestBody StructureComponentDto dto) {
        Structure parent = structureService.findById(id);
        if (parent == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy cấu tạo " + id);
        }
        if (dto == null || dto.getStructureComponentId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu cấu tạo con");
        }
        if (dto.getClassificationId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Thiếu quan hệ phân loại của cấu tạo con");
        }
        Structure child = structureService.findById(dto.getStructureComponentId());
        if (child == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy cấu tạo con " + dto.getStructureComponentId());
        }
        StructureClassification classification = dto.getClassificationId() == null
                ? null
                : structureClassificationService.findById(dto.getClassificationId());

        StructureComponent component = StructureComponent.builder()
                .id(StructureComponentId.builder()
                        .structureId(id)
                        .structureComponentId(dto.getStructureComponentId())
                        .classificationId(dto.getClassificationId())
                        .position(dto.getPosition() != null && dto.getPosition() > 0
                                ? dto.getPosition()
                                : structureComponentService.nextFreePosition(parent))
                        .build())
                .structure(parent)
                .structureComponent(child)
                .structureClassification(classification)
                .build();

        structureComponentService.save(component);
        return entityMapper.toStructureComponentDto(component);
    }

    @DeleteMapping("/structures/{id}/components/{structureComponentId}/{classificationId}/{position}")
    public void deleteStructureComponent(@PathVariable("id") Long id,
                                         @PathVariable("structureComponentId") Long structureComponentId,
                                         @PathVariable("classificationId") Long classificationId,
                                         @PathVariable("position") Integer position) {
        structureComponentService.deleteById(StructureComponentId.builder()
                .structureId(id)
                .structureComponentId(structureComponentId)
                .classificationId(classificationId)
                .position(position)
                .build());
    }

    /**
     * Thay toàn bộ cấu tạo con của một cấu tạo gốc: xoá các quan hệ cũ rồi lưu lại
     * theo đúng thứ tự gửi lên, vị trí đánh lại từ 1 (dùng cho kéo thả đổi vị trí).
     */
    @PutMapping("/structures/{id}/components")
    public List<StructureComponentDto> replaceStructureComponents(
            @PathVariable("id") Long id,
            @RequestBody StructureComponentsRequest request) {
        Structure parent = structureService.findById(id);
        if (parent == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy cấu tạo " + id);
        }

        // Xoá hết quan hệ cũ của cấu tạo này
        for (StructureComponent old : structureComponentService.findByStructureId(id)) {
            if (old != null && old.getId() != null) {
                structureComponentService.deleteById(old.getId());
            }
        }

        List<StructureComponentItem> items = request == null || request.components() == null
                ? List.of()
                : request.components();
        int position = 1;
        List<StructureComponentDto> result = new ArrayList<>();
        for (StructureComponentItem item : items) {
            if (item == null || item.structureComponentId() == null) {
                continue;
            }
            if (item.classificationId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Thiếu quan hệ phân loại của cấu tạo con " + item.structureComponentId());
            }
            Structure child = structureService.findById(item.structureComponentId());
            if (child == null) {
                continue;
            }
            Long classificationId = item.classificationId();
            StructureClassification classification = classificationId == null
                    ? null
                    : structureClassificationService.findById(classificationId);
            StructureComponent component = StructureComponent.builder()
                    .id(StructureComponentId.builder()
                            .structureId(id)
                            .structureComponentId(item.structureComponentId())
                            .classificationId(classificationId)
                            .position(position++)
                            .build())
                    .structure(parent)
                    .structureComponent(child)
                    .structureClassification(classification)
                    .build();
            structureComponentService.save(component);
            StructureComponentDto dto = entityMapper.toStructureComponentDto(component);
            if (dto != null) {
                result.add(dto);
            }
        }
        return result;
    }

    /** Dữ liệu gửi lên khi thay danh sách cấu tạo con của một cấu tạo gốc. */
    public record StructureComponentsRequest(List<StructureComponentItem> components) {
    }

    /** Một cấu tạo con trong danh sách gửi lên (giữ nguyên quan hệ phân loại). */
    public record StructureComponentItem(Long structureComponentId, Long classificationId) {
    }

    /** Vị trí của một bộ (null coi như 0). */
    private static int positionOf(StructureComponent component) {
        if (component == null || component.getId() == null || component.getId().getPosition() == null) {
            return 0;
        }
        return component.getId().getPosition();
    }

    // ------------------------------------------------------------------ quốc ngữ

    @GetMapping("/quoc-ngus")
    public List<QuocNguDto> quocNgus(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        Long idQuery = parseLong(q);
        List<QuocNgu> rows = new ArrayList<>();
        if (idQuery != null) {
            QuocNgu byId = quocNguService.findById(idQuery);
            if (byId != null) {
                rows.add(byId);
            }
        }
        if (rows.isEmpty()) {
            rows.addAll(quocNguService.findAll());
        }
        return rows.stream()
                .filter(Objects::nonNull)
                .filter(quocNgu -> needle.isEmpty()
                        || matches(quocNgu.getDescription(), needle)
                        || String.valueOf(quocNgu.getId()).equals(needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toQuocNguDto)
                .toList();
    }

    @PostMapping("/quoc-ngus")
    public QuocNguDto createQuocNgu(@RequestBody QuocNguDto dto) {
        dto.setId(null);
        return saveQuocNgu(dto);
    }

    @PutMapping("/quoc-ngus/{id}")
    public QuocNguDto updateQuocNgu(@PathVariable("id") Long id, @RequestBody QuocNguDto dto) {
        dto.setId(id);
        return saveQuocNgu(dto);
    }

    private QuocNguDto saveQuocNgu(QuocNguDto dto) {
        QuocNgu saved = quocNguService.save(entityMapper.toQuocNgu(dto));
        return entityMapper.toQuocNguDto(saved);
    }

    @DeleteMapping("/quoc-ngus/{id}")
    public void deleteQuocNgu(@PathVariable("id") Long id) {
        quocNguService.deleteById(id);
    }

    // ------------------------------------------------------------------ phát âm

    @GetMapping("/pronunciations")
    public List<PronunciationDto> pronunciations(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        Long idQuery = parseLong(q);
        List<Pronunciation> rows = new ArrayList<>();
        if (idQuery != null) {
            Pronunciation byId = pronunciationService.findById(idQuery);
            if (byId != null) {
                rows.add(byId);
            }
        }
        if (rows.isEmpty()) {
            rows.addAll(pronunciationService.findAll());
        }
        // Chữ Hán Nôm dùng cách đọc này: cho phép tìm cả theo chữ ("𱽐")
        Map<Long, List<String>> characters = needle.isEmpty() ? Map.of() : pronunciationCharacters();
        return rows.stream()
                .filter(Objects::nonNull)
                .filter(pronunciation -> needle.isEmpty()
                        || matches(pronunciation.getString(), needle)
                        || String.valueOf(pronunciation.getId()).equals(needle)
                        || characters.getOrDefault(pronunciation.getId(), List.of()).stream()
                                .anyMatch(character -> matches(character, needle)))
                .limit(MAX_ROWS)
                .map(entityMapper::toPronunciationDto)
                .toList();
    }

    /** Chữ Hán Nôm theo từng mã cách đọc (một truy vấn duy nhất). */
    private Map<Long, List<String>> pronunciationCharacters() {
        Map<Long, List<String>> characters = new LinkedHashMap<>();
        for (Object[] row : entityRepository.findPronunciationCharacters()) {
            if (row == null || row.length < 2 || row[0] == null || row[1] == null) {
                continue;
            }
            Long pronunciationId = ((Number) row[0]).longValue();
            String character = new String(Character.toChars(((Number) row[1]).intValue()));
            characters.computeIfAbsent(pronunciationId, key -> new ArrayList<>()).add(character);
        }
        return characters;
    }

    @PostMapping("/pronunciations")
    public PronunciationDto createPronunciation(@RequestBody PronunciationDto dto) {
        dto.setId(null);
        return savePronunciation(dto);
    }

    @PutMapping("/pronunciations/{id}")
    public PronunciationDto updatePronunciation(@PathVariable("id") Long id, @RequestBody PronunciationDto dto) {
        dto.setId(id);
        return savePronunciation(dto);
    }

    private PronunciationDto savePronunciation(PronunciationDto dto) {
        Pronunciation saved = pronunciationService.save(entityMapper.toPronunciation(dto));
        return entityMapper.toPronunciationDto(saved);
    }

    @DeleteMapping("/pronunciations/{id}")
    public void deletePronunciation(@PathVariable("id") Long id) {
        pronunciationService.deleteById(id);
    }

    // ------------------------------------------------------------------ giải nghĩa

    @GetMapping("/explanations")
    public List<ExplanationDto> explanations(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        Long idQuery = parseLong(q);
        List<Explanation> rows = new ArrayList<>();
        if (idQuery != null) {
            Explanation byId = explanationService.findById(idQuery);
            if (byId != null) {
                rows.add(byId);
            }
        }
        if (rows.isEmpty()) {
            rows.addAll(explanationService.findAll());
        }
        return rows.stream()
                .filter(Objects::nonNull)
                .filter(explanation -> needle.isEmpty()
                        || matches(explanation.getDescription(), needle)
                        || String.valueOf(explanation.getId()).equals(needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toExplanationDto)
                .toList();
    }

    @PostMapping("/explanations")
    public ExplanationDto createExplanation(@RequestBody ExplanationDto dto) {
        dto.setId(null);
        return saveExplanation(dto);
    }

    @PutMapping("/explanations/{id}")
    public ExplanationDto updateExplanation(@PathVariable("id") Long id, @RequestBody ExplanationDto dto) {
        dto.setId(id);
        return saveExplanation(dto);
    }

    private ExplanationDto saveExplanation(ExplanationDto dto) {
        Explanation saved = explanationService.save(entityMapper.toExplanation(dto));
        return entityMapper.toExplanationDto(saved);
    }

    @DeleteMapping("/explanations/{id}")
    public void deleteExplanation(@PathVariable("id") Long id) {
        explanationService.deleteById(id);
    }

    // ------------------------------------------------------------------ ý nghĩa

    @GetMapping("/meanings")
    public List<MeaningDto> meanings(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        Long idQuery = parseLong(q);
        List<Meaning> rows = new ArrayList<>();
        if (idQuery != null) {
            Meaning byId = meaningService.findById(idQuery);
            if (byId != null) {
                rows.add(byId);
            }
        }
        if (rows.isEmpty()) {
            rows.addAll(meaningService.findAll());
        }
        // Chữ Hán Nôm đã gán cho từng ý nghĩa: vừa để hiện trong nhãn, vừa để tìm theo chữ
        Map<Long, List<String>> characters = meaningCharacters();
        return rows.stream()
                .filter(Objects::nonNull)
                .filter(meaning -> needle.isEmpty()
                        || matches(meaning.getExplanationsString(), needle)
                        || String.valueOf(meaning.getId()).equals(needle)
                        || characters.getOrDefault(meaning.getId(), List.of()).stream()
                                .anyMatch(character -> matches(character, needle)))
                // Ý nghĩa chưa có giải nghĩa được xếp lên đầu
                .sorted(Comparator.comparingInt((Meaning meaning) ->
                        isBlank(meaning.getExplanationsString()) ? 0 : 1))
                .limit(MAX_ROWS)
                .map(meaning -> withMeaningCharacters(entityMapper.toMeaningDto(meaning), characters))
                .toList();
    }

    /** Chữ Hán Nôm theo từng mã ý nghĩa (một truy vấn duy nhất). */
    private Map<Long, List<String>> meaningCharacters() {
        Map<Long, List<String>> characters = new LinkedHashMap<>();
        for (Object[] row : entityRepository.findMeaningCharacters()) {
            if (row == null || row.length < 2 || row[0] == null || row[1] == null) {
                continue;
            }
            Long meaningId = ((Number) row[0]).longValue();
            String character = new String(Character.toChars(((Number) row[1]).intValue()));
            if (character.isBlank()) {
                continue;
            }
            List<String> list = characters.computeIfAbsent(meaningId, key -> new ArrayList<>());
            if (!list.contains(character)) {
                list.add(character);
            }
        }
        return characters;
    }

    /** Gắn `charactersString` cho DTO ý nghĩa để ô chọn dựng nhãn kèm chữ Hán Nôm. */
    private static MeaningDto withMeaningCharacters(MeaningDto dto, Map<Long, List<String>> characters) {
        if (dto == null) {
            return null;
        }
        List<String> list = dto.getId() == null ? List.of() : characters.getOrDefault(dto.getId(), List.of());
        dto.setCharactersString(list.isEmpty() ? null : String.join(" ", list));
        return dto;
    }

    /**
     * Các ý nghĩa đã đi kèm một cách đọc trong những thực thể đã lưu — dùng để
     * xếp chúng lên đầu ô chọn “Ý nghĩa” khi biểu mẫu đang chọn cách đọc đó.
     */
    @GetMapping("/pronunciations/{id}/meanings")
    public List<MeaningDto> pronunciationMeanings(@PathVariable("id") Long id) {
        Map<Long, List<String>> characters = meaningCharacters();
        return meaningService.findByPronunciationId(id).stream()
                .filter(Objects::nonNull)
                .map(meaning -> withMeaningCharacters(entityMapper.toMeaningDto(meaning), characters))
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping("/meanings")
    public MeaningDto createMeaning(@RequestBody MeaningDto dto) {
        dto.setId(null);
        return saveMeaning(dto);
    }

    @PutMapping("/meanings/{id}")
    public MeaningDto updateMeaning(@PathVariable("id") Long id, @RequestBody MeaningDto dto) {
        dto.setId(id);
        return saveMeaning(dto);
    }

    private MeaningDto saveMeaning(MeaningDto dto) {
        Meaning saved = meaningService.save(entityMapper.toMeaning(dto));
        return entityMapper.toMeaningDto(saved);
    }

    @DeleteMapping("/meanings/{id}")
    public void deleteMeaning(@PathVariable("id") Long id) {
        meaningService.deleteById(id);
    }

    /**
     * Đặt (hoặc bỏ) nhóm giải nghĩa nguồn gốc cho một ý nghĩa. Chỉ đổi đúng cột
     * {@code origin_id} nên không ảnh hưởng danh sách giải nghĩa của nhóm.
     */
    @PutMapping("/meanings/{id}/origin")
    public MeaningDto updateMeaningOrigin(@PathVariable("id") Long id,
                                           @RequestBody MeaningOriginRequest request) {
        Meaning meaning = meaningService.findById(id);
        if (meaning == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ý nghĩa " + id);
        }

        Long originId = request == null ? null : request.originId();
        if (originId == null) {
            meaning.setOrigin(null);
        } else {
            if (originId.equals(id)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Không thể đặt chính nhóm này làm nguồn gốc");
            }
            // Chặn vòng lặp: đi ngược chuỗi nguồn gốc không được gặp lại chính nó
            Meaning cursor = meaningService.findById(originId);
            int guard = 0;
            while (cursor != null && guard++ < 100) {
                if (id.equals(cursor.getId())) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Quan hệ gốc tạo thành vòng lặp");
                }
                cursor = cursor.getOrigin();
            }
            meaning.setOrigin(meaningService.findById(originId));
        }

        meaningService.save(meaning);
        return entityMapper.toMeaningDto(meaningService.findById(id));
    }

    // ------------------------------------------------------------------ thực thể

    @GetMapping("/entities")
    public List<EntityDto> entities(@RequestParam(name = "q", defaultValue = "") String q) {
        String query = q == null ? "" : q.trim();
        Long idQuery = parseLong(query);
        List<EntityX> rows;
        if (query.isEmpty()) {
            rows = entityService.findAll();
        } else if (idQuery != null) {
            // Gõ đúng số: tra theo khóa để ô chọn hiện được nhãn của giá trị đang lưu
            EntityX byId = entityService.findById(idQuery);
            rows = byId == null ? List.of() : List.of(byId);
        } else {
            rows = entityService.findByQuery(query);
        }
        return rows.stream()
                .filter(Objects::nonNull)
                // Thực thể chưa có xâu mô tả được xếp lên đầu; cùng nhóm thì ưu tiên
                // thực thể chưa có giải nghĩa.
                .sorted(Comparator.comparingInt((EntityX entity) ->
                                isBlank(entity.getDescription()) ? 0 : 1)
                        .thenComparingInt(entity -> isBlank(entity.getExplanationsString()) ? 0 : 1))
                .limit(MAX_ROWS)
                .map(entityMapper::toEntityDto)
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping("/entities")
    public EntityDto createEntity(@RequestBody EntityDto dto) {
        dto.setId(null);
        return saveEntity(dto);
    }

    @PutMapping("/entities/{id}")
    public EntityDto updateEntity(@PathVariable("id") Long id, @RequestBody EntityDto dto) {
        dto.setId(id);
        return saveEntity(dto);
    }

    private EntityDto saveEntity(EntityDto dto) {
        entityService.save(entityMapper.toEntityX(dto));
        EntityX saved = dto.getId() == null ? null : entityService.findById(dto.getId());
        if (saved == null) {
            // Bản ghi mới: tìm lại theo cấu tạo + cách đọc vừa lưu
            saved = entityService.findAll().stream()
                    .filter(Objects::nonNull)
                    .filter(entity -> Objects.equals(
                            entity.getStructure() == null ? null : entity.getStructure().getId(), dto.getStructureId()))
                    .filter(entity -> Objects.equals(
                            entity.getPronunciation() == null ? null : entity.getPronunciation().getId(),
                            dto.getPronunciationId()))
                    .reduce((first, second) -> second)
                    .orElse(null);
        }
        if (saved == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Không đọc lại được thực thể vừa lưu");
        }
        return entityMapper.toEntityDto(saved);
    }

    @DeleteMapping("/entities/{id}")
    public void deleteEntity(@PathVariable("id") Long id) {
        entityService.deleteById(id);
    }

    // ------------------------------------------------------------------ ví dụ

    /**
     * Tìm ví dụ theo id, nguồn hoặc **một phần** xâu Hán Nôm / Quốc ngữ của ví
     * dụ (không phân biệt dấu và hoa thường), khớp ở bất kỳ vị trí nào trong xâu.
     */
    @GetMapping("/examples")
    public List<ExampleDto> examples(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        Long idQuery = parseLong(q);
        return exampleService.findAll().stream()
                .filter(Objects::nonNull)
                .map(entityMapper::toExampleDto)
                .filter(Objects::nonNull)
                .filter(dto -> needle.isEmpty()
                        || (idQuery != null
                                ? idQuery.equals(dto.getId())
                                : String.valueOf(dto.getId()).contains(needle))
                        || matches(dto.getHnomString(), needle)
                        || matches(dto.getQnguString(), needle)
                        || matches(dto.getSourceNameQngu(), needle)
                        || matches(dto.getSourceNameHnom(), needle))
                .limit(MAX_ROWS)
                .toList();
    }

    @PostMapping("/examples")
    public ExampleDto createExample(@RequestBody ExampleDto dto) {
        dto.setId(null);
        return saveExample(dto);
    }

    @PutMapping("/examples/{id}")
    public ExampleDto updateExample(@PathVariable("id") Long id, @RequestBody ExampleDto dto) {
        dto.setId(id);
        return saveExample(dto);
    }

    private ExampleDto saveExample(ExampleDto dto) {
        exampleService.save(entityMapper.toExample(dto));
        Example saved = dto.getId() == null
                ? exampleService.findAll().stream()
                .filter(Objects::nonNull)
                .reduce((first, second) -> second)
                .orElse(null)
                : exampleService.findById(dto.getId());
        if (saved == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Không đọc lại được ví dụ vừa lưu");
        }
        return entityMapper.toExampleDto(saved);
    }

    @DeleteMapping("/examples/{id}")
    public void deleteExample(@PathVariable("id") Long id) {
        exampleService.deleteById(id);
    }

    // ------------------------------------------------------------------ từ trong ví dụ

    /**
     * Thay toàn bộ danh sách thực thể của một ví dụ: xoá các quan hệ cũ rồi lưu
     * lại theo đúng thứ tự gửi lên, vị trí đánh từ 1.
     */
    @PutMapping("/examples/{id}/words")
    public List<ExampleWordDto> replaceExampleWords(@PathVariable("id") Long id,
                                                    @RequestBody ExampleWordsRequest request) {
        Example example = exampleService.findById(id);
        if (example == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ví dụ " + id);
        }

        // Xoá hết quan hệ cũ của ví dụ này
        for (ExampleWord old : exampleWordService.findByExampleId(id)) {
            if (old != null && old.getExampleWordId() != null) {
                exampleWordService.deleteById(old.getExampleWordId());
            }
        }

        List<Long> entityIds = request == null || request.entityIds() == null
                ? List.of()
                : request.entityIds();
        long position = 1;
        List<ExampleWordDto> result = new ArrayList<>();
        for (Long entityId : entityIds) {
            // Cho phép một thực thể xuất hiện nhiều lần trong câu (mỗi lần một vị trí)
            if (entityId == null) {
                continue;
            }
            EntityX entity = entityService.findById(entityId);
            if (entity == null) {
                continue;
            }
            ExampleWord word = ExampleWord.builder()
                    .exampleWordId(ExampleWordId.builder()
                            .exampleId(id)
                            .entityId(entityId)
                            .position(position++)
                            .build())
                    .example(example)
                    .entity(entity)
                    .build();
            exampleWordService.save(word);
            ExampleWordDto dto = entityMapper.toExampleWordDto(word);
            if (dto != null) {
                result.add(dto);
            }
        }
        return result;
    }

    /** Dữ liệu gửi lên khi thay danh sách thực thể của một ví dụ. */
    public record ExampleWordsRequest(List<Long> entityIds) {
    }

    /**
     * Các thực thể xếp thành một câu ví dụ. Vị trí tăng dần từ 1; khi tạo mới mà
     * không nhập vị trí thì bản ghi được thêm vào cuối câu.
     */
    @GetMapping("/example-words")
    public List<ExampleWordDto> exampleWords(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return exampleWordService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(item -> item.getExampleWordId() != null)
                .filter(item -> needle.isEmpty()
                        || String.valueOf(item.getExampleWordId().getExampleId()).equals(needle)
                        || String.valueOf(item.getExampleWordId().getEntityId()).equals(needle)
                        || String.valueOf(item.getExampleWordId().getPosition()).equals(needle))
                .sorted(Comparator
                        .comparing((ExampleWord item) -> item.getExampleWordId().getExampleId(),
                                Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(item -> item.getExampleWordId().getPosition(),
                                Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(MAX_ROWS)
                .map(entityMapper::toExampleWordDto)
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping("/example-words")
    public ExampleWordDto createExampleWord(@RequestBody ExampleWordDto dto) {
        return saveExampleWord(dto);
    }

    @PutMapping("/example-words/{exampleId}/{entityId}/{position}")
    public ExampleWordDto updateExampleWord(@PathVariable("exampleId") Long exampleId,
                                            @PathVariable("entityId") Long entityId,
                                            @PathVariable("position") Long position,
                                            @RequestBody ExampleWordDto dto) {
        boolean changed = !Objects.equals(exampleId, dto.getExampleId())
                || !Objects.equals(entityId, dto.getEntityId())
                || !Objects.equals(position, dto.getPosition() == null ? null : dto.getPosition().longValue());
        if (changed) {
            deleteExampleWord(exampleId, entityId, position);
        }
        return saveExampleWord(dto);
    }

    @DeleteMapping("/example-words/{exampleId}/{entityId}/{position}")
    public void deleteExampleWord(@PathVariable("exampleId") Long exampleId,
                                  @PathVariable("entityId") Long entityId,
                                  @PathVariable("position") Long position) {
        exampleWordService.deleteById(ExampleWordId.builder()
                .exampleId(exampleId)
                .entityId(entityId)
                .position(position)
                .build());
    }

    private ExampleWordDto saveExampleWord(ExampleWordDto dto) {
        if (dto == null || dto.getExampleId() == null || dto.getEntityId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu ví dụ hoặc thực thể");
        }
        if (dto.getPosition() == null || dto.getPosition() <= 0) {
            dto.setPosition((int) nextExampleWordPosition(dto.getExampleId()));
        }

        ExampleWord saved = exampleWordService.save(entityMapper.toExampleWord(dto));
        if (saved != null && saved.getExampleWordId() != null) {
            ExampleWord reloaded = exampleWordService.findById(saved.getExampleWordId()).orElse(saved);
            ExampleWordDto result = entityMapper.toExampleWordDto(reloaded);
            if (result != null) {
                return result;
            }
        }
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "Không đọc lại được từ của ví dụ vừa lưu");
    }

    /** Vị trí kế tiếp trong một ví dụ: lớn nhất hiện có + 1, bắt đầu từ 1. */
    private long nextExampleWordPosition(Long exampleId) {
        return exampleWordService.findByExampleId(exampleId).stream()
                .filter(Objects::nonNull)
                .filter(item -> item.getExampleWordId() != null
                        && item.getExampleWordId().getPosition() != null)
                .mapToLong(item -> item.getExampleWordId().getPosition())
                .max()
                .orElse(0L) + 1;
    }

    // ------------------------------------------------------------------ cấu tạo thực thể

    /** Quan hệ cha – con giữa các thực thể (từ ghép). */
    @GetMapping("/entity-compositions")
    public List<EntityCompositionDto> entityCompositions(
            @RequestParam(name = "q", defaultValue = "") String q,
            @RequestParam(name = "parentEntityId", required = false) Long parentEntityId) {
        // Khi biết thực thể cha: trả về đúng các thực thể con, xếp theo vị trí
        if (parentEntityId != null) {
            return entityCompositionService.findByParentEntityId(parentEntityId).stream()
                    .filter(Objects::nonNull)
                    .filter(composition -> composition.getId() != null)
                    .sorted(Comparator.comparingLong(composition -> composition.getId().getPosition() == null
                            ? 0L
                            : composition.getId().getPosition()))
                    .map(entityMapper::toEntityCompositionDto)
                    .filter(Objects::nonNull)
                    .toList();
        }
        String needle = normalize(q);
        return entityCompositionService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(composition -> composition.getId() != null)
                .filter(composition -> needle.isEmpty()
                        || String.valueOf(composition.getId().getParentEntityId()).equals(needle)
                        || String.valueOf(composition.getId().getChildEntityId()).equals(needle)
                        || String.valueOf(composition.getId().getPosition()).equals(needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toEntityCompositionDto)
                .filter(Objects::nonNull)
                .toList();
    }

    /**
     * Các thực thể cha đang có cấu tạo con — mỗi thực thể một dòng, chỉ kèm xâu
     * hiển thị của chính thực thể cha. Tìm theo thực thể cha (id, chữ Hán Nôm,
     * chữ Quốc ngữ).
     */
    @GetMapping("/entity-compositions/parents")
    public List<EntityCompositionParentRow> entityCompositionParents(
            @RequestParam(name = "q", defaultValue = "") String q) {
        String raw = q == null ? "" : q.trim();
        String needle = fold(raw);
        List<EntityComposition> compositions = new ArrayList<>(entityCompositionService.findAll());
        compositions.sort(Comparator.comparingLong(composition -> {
            if (composition == null || composition.getId() == null
                    || composition.getId().getParentEntityId() == null) {
                return Long.MAX_VALUE;
            }
            return composition.getId().getParentEntityId();
        }));

        Map<Long, EntityCompositionParentRow> rows = new LinkedHashMap<>();
        for (EntityComposition composition : compositions) {
            if (composition == null || composition.getId() == null) {
                continue;
            }
            EntityX parent = composition.getParentEntity();
            if (parent == null || parent.getId() == null || rows.containsKey(parent.getId())) {
                continue;
            }
            EntityDto parentDto = entityMapper.toEntityDto(parent);
            String label = safe(parentDto == null ? null : parentDto.getHnomString());
            String qngu = safe(parentDto == null ? null : parentDto.getQnguString());
            if (!qngu.isEmpty()) {
                label = label.isEmpty() ? qngu : label + " " + qngu;
            }
            if (label.isEmpty()) {
                label = "#" + parent.getId();
            }
            if (!needle.isEmpty()
                    && !String.valueOf(parent.getId()).equals(raw)
                    && !fold(label).contains(needle)) {
                continue;
            }
            rows.put(parent.getId(), new EntityCompositionParentRow(parent.getId(), label));
            if (rows.size() >= MAX_ROWS) {
                break;
            }
        }
        return new ArrayList<>(rows.values());
    }

    /** Một dòng trong danh sách thực thể cha của tab “Cấu tạo thực thể”. */
    public record EntityCompositionParentRow(Long parentEntityId, String parentEntityString) {
    }

    /**
     * Thay toàn bộ thực thể con của một thực thể cha: xoá các quan hệ cũ rồi lưu
     * lại theo đúng thứ tự gửi lên, vị trí đánh từ 1.
     */
    @PutMapping("/entity-compositions/parents/{parentEntityId}/children")
    public List<EntityCompositionDto> replaceEntityCompositionChildren(
            @PathVariable("parentEntityId") Long parentEntityId,
            @RequestBody EntityCompositionChildrenRequest request) {
        EntityX parent = entityService.findById(parentEntityId);
        if (parent == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy thực thể cha " + parentEntityId);
        }

        // Xoá hết quan hệ cũ của thực thể cha này
        for (EntityComposition old : entityCompositionService.findByParentEntityId(parentEntityId)) {
            if (old != null && old.getId() != null) {
                entityCompositionService.deleteById(old.getId());
            }
        }

        List<Long> childIds = request == null || request.childEntityIds() == null
                ? List.of()
                : request.childEntityIds();
        long position = 1;
        List<EntityCompositionDto> result = new ArrayList<>();
        for (Long childId : childIds) {
            // Cho phép một thực thể con xuất hiện nhiều lần (mỗi lần một vị trí)
            if (childId == null) {
                continue;
            }
            EntityX child = entityService.findById(childId);
            if (child == null) {
                continue;
            }
            EntityComposition composition = EntityComposition.builder()
                    .id(EntityCompositionId.builder()
                            .parentEntityId(parentEntityId)
                            .childEntityId(childId)
                            .position(position++)
                            .build())
                    .parentEntity(parent)
                    .childEntity(child)
                    .build();
            entityCompositionService.save(composition);
            EntityCompositionDto dto = entityMapper.toEntityCompositionDto(composition);
            if (dto != null) {
                result.add(dto);
            }
        }
        return result;
    }

    /** Dữ liệu gửi lên khi thay danh sách thực thể con của một thực thể cha. */
    public record EntityCompositionChildrenRequest(List<Long> childEntityIds) {
    }

    @PostMapping("/entity-compositions")
    public EntityCompositionDto createEntityComposition(@RequestBody EntityCompositionDto dto) {
        return saveEntityComposition(dto);
    }

    @PutMapping("/entity-compositions/{parentEntityId}/{childEntityId}/{position}")
    public EntityCompositionDto updateEntityComposition(@PathVariable("parentEntityId") Long parentEntityId,
                                                        @PathVariable("childEntityId") Long childEntityId,
                                                        @PathVariable("position") Long position,
                                                        @RequestBody EntityCompositionDto dto) {
        deleteOldEntityComposition(parentEntityId, childEntityId, position, dto);
        return saveEntityComposition(dto);
    }

    @DeleteMapping("/entity-compositions/{parentEntityId}/{childEntityId}/{position}")
    public void deleteEntityComposition(@PathVariable("parentEntityId") Long parentEntityId,
                                        @PathVariable("childEntityId") Long childEntityId,
                                        @PathVariable("position") Long position) {
        entityCompositionService.deleteById(EntityCompositionId.builder()
                .parentEntityId(parentEntityId)
                .childEntityId(childEntityId)
                .position(position)
                .build());
    }

    private void deleteOldEntityComposition(Long parentEntityId, Long childEntityId, Long position,
                                            EntityCompositionDto dto) {
        boolean changed = !Objects.equals(parentEntityId, dto.getParentEntityId())
                || !Objects.equals(childEntityId, dto.getChildEntityId())
                || !Objects.equals(position, dto.getPosition() == null ? null : dto.getPosition().longValue());
        if (changed) {
            entityCompositionService.deleteById(EntityCompositionId.builder()
                    .parentEntityId(parentEntityId)
                    .childEntityId(childEntityId)
                    .position(position)
                    .build());
        }
    }

    private EntityCompositionDto saveEntityComposition(EntityCompositionDto dto) {
        EntityComposition composition = entityMapper.toEntityComposition(dto);
        if (composition == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu dữ liệu cấu tạo thực thể");
        }
        entityCompositionService.save(composition);
        if (dto.getParentEntityId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu thực thể cha");
        }
        EntityComposition saved = entityCompositionService.findByParentEntityId(dto.getParentEntityId()).stream()
                .filter(item -> item != null && item.getId() != null)
                .filter(item -> Objects.equals(item.getId().getChildEntityId(), dto.getChildEntityId()))
                .filter(item -> Objects.equals(item.getId().getPosition(),
                        dto.getPosition() == null ? null : dto.getPosition().longValue()))
                .findFirst()
                .orElse(null);
        if (saved == null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Không đọc lại được cấu tạo thực thể vừa lưu");
        }
        return entityMapper.toEntityCompositionDto(saved);
    }

    // ------------------------------------------------------------------ diễn biến thực thể

    /**
     * Quan hệ biến đổi giữa hai thực thể. Có thể lọc theo thực thể nguồn
     * ({@code fromEntityId}) và thực thể đích ({@code toEntityId}).
     */
    @GetMapping("/entity-evolutions")
    public List<EntityEvolutionDto> entityEvolutions(
            @RequestParam(name = "q", defaultValue = "") String q,
            @RequestParam(name = "fromEntityId", required = false) Long fromEntityId,
            @RequestParam(name = "toEntityId", required = false) Long toEntityId) {
        String needle = normalize(q);
        return entityEvolutionService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(evolution -> evolution.getId() != null)
                .filter(evolution -> needle.isEmpty()
                        || String.valueOf(evolution.getId().getFromEntityId()).equals(needle)
                        || String.valueOf(evolution.getId().getToEntityId()).equals(needle))
                .filter(evolution -> fromEntityId == null
                        || Objects.equals(evolution.getId().getFromEntityId(), fromEntityId))
                .filter(evolution -> toEntityId == null
                        || Objects.equals(evolution.getId().getToEntityId(), toEntityId))
                .limit(MAX_ROWS)
                .map(entityMapper::toEntityEvolutionDto)
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping("/entity-evolutions")
    public EntityEvolutionDto createEntityEvolution(@RequestBody EntityEvolutionDto dto) {
        return saveEntityEvolution(dto);
    }

    @PutMapping("/entity-evolutions/{fromEntityId}/{toEntityId}/{descriptionId}")
    public EntityEvolutionDto updateEntityEvolution(@PathVariable("fromEntityId") Long fromEntityId,
                                                    @PathVariable("toEntityId") Long toEntityId,
                                                    @PathVariable("descriptionId") Long descriptionId,
                                                    @RequestBody EntityEvolutionDto dto) {
        boolean changed = !Objects.equals(fromEntityId, dto.getFromEntityId())
                || !Objects.equals(toEntityId, dto.getToEntityId())
                || !Objects.equals(descriptionId, dto.getDescriptionId());
        if (changed) {
            deleteEntityEvolution(fromEntityId, toEntityId, descriptionId);
        }
        return saveEntityEvolution(dto);
    }

    @DeleteMapping("/entity-evolutions/{fromEntityId}/{toEntityId}/{descriptionId}")
    public void deleteEntityEvolution(@PathVariable("fromEntityId") Long fromEntityId,
                                      @PathVariable("toEntityId") Long toEntityId,
                                      @PathVariable("descriptionId") Long descriptionId) {
        entityEvolutionService.deleteById(EntityEvolutionId.builder()
                .fromEntityId(fromEntityId)
                .toEntityId(toEntityId)
                .descriptionId(descriptionId)
                .build());
    }

    private EntityEvolutionDto saveEntityEvolution(EntityEvolutionDto dto) {
        EntityEvolution evolution = entityMapper.toEntityEvolution(dto);
        if (evolution == null || evolution.getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu dữ liệu diễn biến");
        }
        EntityEvolution saved = entityEvolutionService.save(evolution);
        return entityMapper.toEntityEvolutionDto(saved != null ? saved : evolution);
    }

    // ------------------------------------------------------------------ diễn biến âm đọc

    /**
     * Quan hệ biến đổi giữa hai cách đọc (quốc ngữ). Có thể lọc theo cách đọc
     * nguồn ({@code fromPronunciationId}) và cách đọc đích ({@code toPronunciationId}).
     */
    @GetMapping("/pronunciation-evolutions")
    public List<PronunciationEvolutionDto> pronunciationEvolutions(
            @RequestParam(name = "q", defaultValue = "") String q,
            @RequestParam(name = "fromPronunciationId", required = false) Long fromPronunciationId,
            @RequestParam(name = "toPronunciationId", required = false) Long toPronunciationId) {
        String needle = normalize(q);
        return pronunciationEvolutionService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(evolution -> evolution.getId() != null)
                .filter(evolution -> needle.isEmpty()
                        || String.valueOf(evolution.getId().getFromPronunciationId()).equals(needle)
                        || String.valueOf(evolution.getId().getToPronunciationId()).equals(needle))
                .filter(evolution -> fromPronunciationId == null
                        || Objects.equals(evolution.getId().getFromPronunciationId(), fromPronunciationId))
                .filter(evolution -> toPronunciationId == null
                        || Objects.equals(evolution.getId().getToPronunciationId(), toPronunciationId))
                .limit(MAX_ROWS)
                .map(entityMapper::toPronunciationEvolutionDto)
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping("/pronunciation-evolutions")
    public PronunciationEvolutionDto createPronunciationEvolution(@RequestBody PronunciationEvolutionDto dto) {
        return savePronunciationEvolution(dto);
    }

    @PutMapping("/pronunciation-evolutions/{fromPronunciationId}/{toPronunciationId}")
    public PronunciationEvolutionDto updatePronunciationEvolution(
            @PathVariable("fromPronunciationId") Long fromPronunciationId,
            @PathVariable("toPronunciationId") Long toPronunciationId,
            @RequestBody PronunciationEvolutionDto dto) {
        boolean changed = !Objects.equals(fromPronunciationId, dto.getFromPronunciationId())
                || !Objects.equals(toPronunciationId, dto.getToPronunciationId());
        if (changed) {
            deletePronunciationEvolution(fromPronunciationId, toPronunciationId);
        }
        return savePronunciationEvolution(dto);
    }

    @DeleteMapping("/pronunciation-evolutions/{fromPronunciationId}/{toPronunciationId}")
    public void deletePronunciationEvolution(@PathVariable("fromPronunciationId") Long fromPronunciationId,
                                             @PathVariable("toPronunciationId") Long toPronunciationId) {
        pronunciationEvolutionService.deleteById(PronunciationEvolutionId.builder()
                .fromPronunciationId(fromPronunciationId)
                .toPronunciationId(toPronunciationId)
                .build());
    }

    private PronunciationEvolutionDto savePronunciationEvolution(PronunciationEvolutionDto dto) {
        PronunciationEvolution evolution = entityMapper.toPronunciationEvolution(dto);
        if (evolution == null || evolution.getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu dữ liệu diễn biến âm đọc");
        }
        pronunciationEvolutionService.save(evolution);
        PronunciationEvolution saved = pronunciationEvolutionService.findById(evolution.getId());
        return entityMapper.toPronunciationEvolutionDto(saved != null ? saved : evolution);
    }

    // ------------------------------------------------------------------ nhóm giải nghĩa

    /** Quan hệ giữa một ý nghĩa và các giải nghĩa của nó. */
    @GetMapping("/meaning-explanations")
    public List<MeaningExplanationDto> meaningExplanations(
            @RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return meaningExplanationService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(item -> item.getId() != null)
                .filter(item -> needle.isEmpty()
                        || String.valueOf(item.getId().getMeaningId()).equals(needle)
                        || String.valueOf(item.getId().getExplanationId()).equals(needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toMeaningExplanationDto)
                .filter(Objects::nonNull)
                .toList();
    }

    @PostMapping("/meaning-explanations")
    public MeaningExplanationDto createMeaningExplanation(@RequestBody MeaningExplanationDto dto) {
        return saveMeaningExplanation(dto);
    }

    @PutMapping("/meaning-explanations/{meaningId}/{explanationId}")
    public MeaningExplanationDto updateMeaningExplanation(@PathVariable("meaningId") Long meaningId,
                                                          @PathVariable("explanationId") Long explanationId,
                                                          @RequestBody MeaningExplanationDto dto) {
        boolean changed = !Objects.equals(meaningId, dto.getMeaningId())
                || !Objects.equals(explanationId, dto.getExplanationId());
        if (changed) {
            deleteMeaningExplanation(meaningId, explanationId);
        }
        return saveMeaningExplanation(dto);
    }

    @DeleteMapping("/meaning-explanations/{meaningId}/{explanationId}")
    public void deleteMeaningExplanation(@PathVariable("meaningId") Long meaningId,
                                         @PathVariable("explanationId") Long explanationId) {
        meaningExplanationService.deleteById(MeaningExplanationId.builder()
                .meaningId(meaningId)
                .explanationId(explanationId)
                .build());
    }

    private MeaningExplanationDto saveMeaningExplanation(MeaningExplanationDto dto) {
        MeaningExplanation item = entityMapper.toMeaningExplanation(dto);
        if (item == null || item.getId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu dữ liệu nhóm giải nghĩa");
        }
        meaningExplanationService.save(item);
        MeaningExplanation saved = meaningExplanationService.findById(item.getId());
        return entityMapper.toMeaningExplanationDto(saved != null ? saved : item);
    }

    /**
     * Thay toàn bộ giải nghĩa của một ý nghĩa: xoá các liên kết cũ rồi lưu lại
     * theo đúng danh sách gửi lên (dùng cho tab “Nhóm giải nghĩa”).
     */
    @PutMapping("/meaning-explanations/meanings/{meaningId}/explanations")
    public List<ExplanationDto> replaceMeaningExplanations(
            @PathVariable("meaningId") Long meaningId,
            @RequestBody MeaningExplanationRequest request) {
        Meaning meaning = meaningService.findById(meaningId);
        if (meaning == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy ý nghĩa " + meaningId);
        }

        // Xoá hết liên kết cũ của ý nghĩa này
        for (MeaningExplanation old : meaningExplanationService.findAll()) {
            if (old != null && old.getId() != null
                    && Objects.equals(old.getId().getMeaningId(), meaningId)) {
                meaningExplanationService.deleteById(old.getId());
            }
        }

        List<Long> explanationIds = request == null || request.explanationIds() == null
                ? List.of()
                : request.explanationIds();
        List<ExplanationDto> result = new ArrayList<>();
        for (Long explanationId : explanationIds) {
            if (explanationId == null) {
                continue;
            }
            Explanation explanation = explanationService.findById(explanationId);
            if (explanation == null) {
                continue;
            }
            MeaningExplanation item = MeaningExplanation.builder()
                    .id(MeaningExplanationId.builder()
                            .meaningId(meaningId)
                            .explanationId(explanationId)
                            .build())
                    .meaning(meaning)
                    .explanation(explanation)
                    .build();
            meaningExplanationService.save(item);
            result.add(entityMapper.toExplanationDto(explanation));
        }
        return result;
    }

    /** Dữ liệu gửi lên khi thay danh sách giải nghĩa của một ý nghĩa. */
    public record MeaningExplanationRequest(List<Long> explanationIds) {
    }

    // ------------------------------------------------------------------ tiện ích

    /**
     * Một lựa chọn trong ô chọn của biểu mẫu. {@code search} là xâu dùng để so
     * khớp khi gõ nếu khác nhãn hiển thị (ví dụ thực thể chỉ so khớp id và âm
     * đọc, không so khớp phần giải nghĩa).
     */
    public record Option(String id, String label, boolean empty, String search) {
        public Option(String id, String label) {
            this(id, label, false, null);
        }

        public Option(String id, String label, boolean empty) {
            this(id, label, empty, null);
        }
    }

    /** Dữ liệu gửi lên khi tạo/sửa một chữ. */
    public record CharacterSaveRequest(
            Integer unicode,
            String character,
            String ids,
            Integer additionalStrokeNumber,
            Integer totalStrokeNumber,
            String radicalId) {
    }

    /** Dữ liệu gửi lên khi đặt nhóm giải nghĩa nguồn gốc. */
    public record MeaningOriginRequest(Long originId) {
    }

    private <T> List<T> limited(List<T> source) {
        if (source == null) {
            return List.of();
        }
        return source.stream().filter(Objects::nonNull).limit(MAX_OPTIONS).toList();
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase();
    }

    /** Bỏ dấu tiếng Việt để tìm gần đúng: gõ "thay" vẫn khớp "thầy". */
    private static String fold(String value) {
        if (value == null) {
            return "";
        }
        String decomposed = java.text.Normalizer.normalize(value, java.text.Normalizer.Form.NFD);
        return decomposed.replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase();
    }

    private static boolean matches(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    /**
     * Nhãn một lựa chọn phát âm: "1044 · bông — 𱽐 葻" (kèm các chữ Hán Nôm đã
     * được xác định với cách đọc đó, mỗi chữ một lần).
     */
    private static String pronunciationOptionLabel(PronunciationDto dto) {
        if (dto == null) {
            return "";
        }
        String reading = safe(dto.getPronunciationString()).trim();
        String characters = safe(dto.getCharacterWithPronunciationsString()).trim();
        if (!reading.isEmpty() && characters.startsWith(reading)) {
            characters = characters.substring(reading.length()).trim();
        }
        characters = java.util.Arrays.stream(characters.split("\\s+"))
                .filter(token -> !token.isEmpty())
                .distinct()
                .reduce((left, right) -> left + " " + right)
                .orElse("");
        String head = (dto.getId() + " · " + reading).trim();
        return characters.isEmpty() ? head : head + " — " + characters;
    }

    /**
     * Xâu so khớp của một lựa chọn thực thể: id, chữ Hán Nôm và âm đọc — không
     * gồm giải nghĩa.
     */
    private static String entitySearchText(EntityDto dto) {
        if (dto == null) {
            return "";
        }
        return (dto.getId() + " · " + safe(dto.getHnomString()) + " " + safe(dto.getQnguString())).trim();
    }

    /**
     * Nhãn một lựa chọn thực thể kèm giải nghĩa ngắn: "12 · 冊 sách — Văn bản…".
     * Giải nghĩa bị cắt ngắn để dòng chọn không quá dài.
     */
    private static String entityOptionLabel(EntityDto dto) {
        if (dto == null) {
            return "";
        }
        String head = (dto.getId() + " · " + safe(dto.getHnomString()) + " " + safe(dto.getQnguString())).trim();
        String explanation = safe(dto.getExplanationsString())
                .replaceAll("\\s+", " ")
                // Bỏ dấu " ..." mà mapper thêm khi có nhiều giải nghĩa
                .replaceAll("\\s*\\.\\.\\.$", "")
                .trim();
        if (explanation.length() > 60) {
            explanation = explanation.substring(0, 60) + "…";
        }
        return explanation.isEmpty() ? head : head + " — " + explanation;
    }

    /**
     * Nhãn một lựa chọn ý nghĩa: "1026 - 𱽐 葻 - Chất sợi trong quả…".
     * Phần nào trống thì bỏ qua (các ý nghĩa chưa có giải nghĩa được xếp lên đầu
     * danh sách thay vì hiện chữ “trống”).
     */
    private static String meaningOptionLabel(Meaning meaning, List<String> characters) {
        List<String> parts = new ArrayList<>();
        parts.add(meaning == null ? "" : String.valueOf(meaning.getId()));
        String hnom = characters == null ? "" : String.join(" ", characters).trim();
        if (!hnom.isEmpty()) {
            parts.add(hnom);
        }
        String description = meaning == null
                ? ""
                : safe(meaning.getExplanationsString()).replaceAll("\\s+", " ").trim();
        if (!description.isEmpty()) {
            parts.add(description);
        }
        return String.join(" - ", parts);
    }

    private static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private static String safe(String value) {
        return value == null ? "" : value;
    }

    /** Đọc "12345" thành số nguyên dương (dùng khi ô chọn cần tra theo khóa). */
    private static Long parseLong(String query) {
        String value = query == null ? "" : query.trim();
        if (value.isEmpty() || !value.chars().allMatch(Character::isDigit)) {
            return null;
        }
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    /** Đọc "𡗶", "12345" hoặc "U+3126" thành mã Unicode. */
    private static Integer parseUnicode(String query) {
        String value = query.trim();
        if (value.isEmpty()) {
            return null;
        }
        String upper = value.toUpperCase();
        if (upper.startsWith("U+")) {
            try {
                return Integer.parseInt(upper.substring(2), 16);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        if (value.chars().allMatch(Character::isDigit)) {
            try {
                return Integer.parseInt(value);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }
}
