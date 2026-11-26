package com.liu.trachunom.endpoint.api;

import com.liu.trachunom.dto.CharacterDto;
import com.liu.trachunom.dto.EntityDto;
import com.liu.trachunom.dto.ExampleDto;
import com.liu.trachunom.dto.ExplanationDto;
import com.liu.trachunom.dto.LanguageDto;
import com.liu.trachunom.dto.MeaningDto;
import com.liu.trachunom.dto.PronunciationDto;
import com.liu.trachunom.dto.QuocNguDto;
import com.liu.trachunom.dto.RadicalDto;
import com.liu.trachunom.dto.SourceDto;
import com.liu.trachunom.dto.StructureDto;
import com.liu.trachunom.dto.StyleDto;
import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.character.Radical;
import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.entity.evidence.Source;
import com.liu.trachunom.entity.example.Example;
import com.liu.trachunom.entity.meaning.Explanation;
import com.liu.trachunom.entity.meaning.Meaning;
import com.liu.trachunom.entity.pronunciation.Pronunciation;
import com.liu.trachunom.entity.pronunciation.QuocNgu;
import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.entity.structure.StructureType;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.repository.CharacterRepository;
import com.liu.trachunom.service.character.CharacterService;
import com.liu.trachunom.service.character.RadicalService;
import com.liu.trachunom.service.entity.EntityService;
import com.liu.trachunom.service.entity.LanguageService;
import com.liu.trachunom.service.evidence.SourceService;
import com.liu.trachunom.service.evidence.StyleService;
import com.liu.trachunom.service.example.ExampleService;
import com.liu.trachunom.service.meaning.ExplanationService;
import com.liu.trachunom.service.meaning.MeaningService;
import com.liu.trachunom.service.pronunciation.PronunciationService;
import com.liu.trachunom.service.pronunciation.QuocNguService;
import com.liu.trachunom.service.structure.StructureService;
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
    private static final int MAX_ROWS = 200;
    /** Số lựa chọn tối đa trong các ô chọn của biểu mẫu. */
    private static final int MAX_OPTIONS = 1000;

    private final CharacterService characterService;
    private final CharacterRepository characterRepository;
    private final RadicalService radicalService;
    private final EntityService entityService;
    private final LanguageService languageService;
    private final StyleService styleService;
    private final SourceService sourceService;
    private final ExampleService exampleService;
    private final ExplanationService explanationService;
    private final MeaningService meaningService;
    private final PronunciationService pronunciationService;
    private final QuocNguService quocNguService;
    private final StructureService structureService;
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
        result.put("structures", limited(structureService.findAll()).stream()
                .map(structure -> new Option(String.valueOf(structure.getId()),
                        structure.getId() + " · " + structure.getCharacterString()))
                .toList());
        result.put("quocNgus", limited(quocNguService.findAll()).stream()
                .map(quocNgu -> new Option(String.valueOf(quocNgu.getId()), quocNgu.getDescription()))
                .toList());
        result.put("pronunciations", limited(pronunciationService.findAll()).stream()
                .map(pronunciation -> new Option(String.valueOf(pronunciation.getId()),
                        pronunciation.getId() + " · " + safe(pronunciation.getString())))
                .toList());
        result.put("meanings", limited(meaningService.findAll()).stream()
                .map(meaning -> new Option(String.valueOf(meaning.getId()),
                        meaning.getId() + " · " + safe(meaning.getExplanationsString())))
                .toList());
        result.put("explanations", limited(explanationService.findAll()).stream()
                .map(explanation -> new Option(String.valueOf(explanation.getId()), explanation.getDescription()))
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

    // ------------------------------------------------------------------ ngôn ngữ

    @GetMapping("/languages")
    public List<LanguageDto> languages(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return languageService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(language -> needle.isEmpty() || matches(language.getAbbreviation(), needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toLanguageDto)
                .toList();
    }

    @PostMapping("/languages")
    public LanguageDto createLanguage(@RequestBody LanguageDto dto) {
        dto.setId(null);
        return saveLanguage(dto);
    }

    @PutMapping("/languages/{id}")
    public LanguageDto updateLanguage(@PathVariable("id") Long id, @RequestBody LanguageDto dto) {
        dto.setId(id);
        return saveLanguage(dto);
    }

    private LanguageDto saveLanguage(LanguageDto dto) {
        return entityMapper.toLanguageDto(languageService.save(entityMapper.toLanguage(dto)));
    }

    @DeleteMapping("/languages/{id}")
    public void deleteLanguage(@PathVariable("id") Long id) {
        languageService.deleteById(id);
    }

    // ------------------------------------------------------------------ phong cách

    @GetMapping("/styles")
    public List<StyleDto> styles(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return styleService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(style -> needle.isEmpty() || matches(style.getDescription(), needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toStyleDto)
                .toList();
    }

    @PostMapping("/styles")
    public StyleDto createStyle(@RequestBody StyleDto dto) {
        dto.setId(null);
        return saveStyle(dto);
    }

    @PutMapping("/styles/{id}")
    public StyleDto updateStyle(@PathVariable("id") Long id, @RequestBody StyleDto dto) {
        dto.setId(id);
        return saveStyle(dto);
    }

    private StyleDto saveStyle(StyleDto dto) {
        return entityMapper.toStyleDto(styleService.save(entityMapper.toStyle(dto)));
    }

    @DeleteMapping("/styles/{id}")
    public void deleteStyle(@PathVariable("id") Long id) {
        styleService.deleteById(id);
    }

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

    @GetMapping("/structures")
    public List<StructureDto> structures(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return structureService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(structure -> needle.isEmpty()
                        || matches(structure.getCharacterString(), needle)
                        || String.valueOf(structure.getId()).equals(needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toStructureDto)
                .toList();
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

    // ------------------------------------------------------------------ quốc ngữ

    @GetMapping("/quoc-ngus")
    public List<QuocNguDto> quocNgus(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return quocNguService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(quocNgu -> needle.isEmpty() || matches(quocNgu.getDescription(), needle))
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
        return pronunciationService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(pronunciation -> needle.isEmpty() || matches(pronunciation.getString(), needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toPronunciationDto)
                .toList();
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
        return explanationService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(explanation -> needle.isEmpty() || matches(explanation.getDescription(), needle))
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
        return meaningService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(meaning -> needle.isEmpty() || matches(meaning.getExplanationsString(), needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toMeaningDto)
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

    // ------------------------------------------------------------------ thực thể

    @GetMapping("/entities")
    public List<EntityDto> entities(@RequestParam(name = "q", defaultValue = "") String q) {
        String query = q == null ? "" : q.trim();
        List<EntityX> rows = query.isEmpty()
                ? entityService.findAll()
                : entityService.findByQuery(query);
        return rows.stream()
                .filter(Objects::nonNull)
                .limit(MAX_ROWS)
                .map(entityMapper::toEntityDto)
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

    @GetMapping("/examples")
    public List<ExampleDto> examples(@RequestParam(name = "q", defaultValue = "") String q) {
        String needle = normalize(q);
        return exampleService.findAll().stream()
                .filter(Objects::nonNull)
                .filter(example -> needle.isEmpty()
                        || String.valueOf(example.getId()).contains(needle)
                        || matches(example.getSource() == null ? null : example.getSource().getNameQngu(), needle))
                .limit(MAX_ROWS)
                .map(entityMapper::toExampleDto)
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

    // ------------------------------------------------------------------ tiện ích

    /** Một lựa chọn trong ô chọn của biểu mẫu. */
    public record Option(String id, String label) {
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

    private <T> List<T> limited(List<T> source) {
        if (source == null) {
            return List.of();
        }
        return source.stream().filter(Objects::nonNull).limit(MAX_OPTIONS).toList();
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase();
    }

    private static boolean matches(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    private static String safe(String value) {
        return value == null ? "" : value;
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
