package com.liu.trachunom.service.structure;

import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.entity.structure.StructureComponent;
import com.liu.trachunom.repository.CharacterRepository;
import com.liu.trachunom.repository.StructureComponentRepository;
import com.liu.trachunom.repository.StructureRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Chỉ mục IDS mở rộng.
 * <p>
 * Mỗi chữ được mở rộng đệ quy xuống các bộ lá: ưu tiên quan hệ cấu tạo
 * ({@code StructureComponent}, nơi ghi đúng bộ phận hiển thị như 殳 = 几 + 又),
 * nếu chữ không có cấu tạo thì dùng {@code character.ids}. Nhờ vậy một câu truy
 * vấn viết đầy đủ như {@code ⿱⿰⿷匚矢⿱几又⿱幺小} vẫn khớp được với chữ đã có
 * (繄, dữ liệu chỉ lưu {@code ⿱殹糸}).
 */
@Service
@RequiredArgsConstructor
public class ExpandedIdsIndexService {

    /** Số cấp mở rộng tối đa (tránh đệ quy sâu hoặc dữ liệu vòng). */
    private static final int MAX_DEPTH = 16;
    /** Độ dài xâu mở rộng tối đa được đưa vào chỉ mục. */
    private static final int MAX_EXPANDED_LENGTH = 512;
    /** Số chữ cùng một xâu mở rộng được giữ lại trong chỉ mục. */
    private static final int MAX_CHARACTERS_PER_IDS = 8;

    /** Ký tự bao của IDS: giữ nguyên khi mở rộng. */
    private static final Set<String> IDS_OPERATORS = Set.of(
            "⿰", "⿱", "⿲", "⿳", "⿸", "⿺", "⿹", "⿽",
            "⿵", "⿷", "⿶", "⿼", "⿴", "⿻");

    private final CharacterRepository characterRepository;
    private final StructureRepository structureRepository;
    private final StructureComponentRepository structureComponentRepository;

    /** Toàn bộ dữ liệu cần cho việc mở rộng, dựng một lần rồi dùng lại. */
    private record IndexData(
            Map<Integer, String> idsByUnicode,
            Map<Integer, Long> structureByUnicode,
            Map<Long, Integer> unicodeByStructure,
            Map<Long, List<Long>> componentIds,
            Map<Long, String> operators,
            Map<String, List<Integer>> byExpandedIds) {
    }

    private volatile IndexData index;

    /** Xóa chỉ mục để lần tra sau dựng lại (sau khi sửa chữ hoặc cấu tạo). */
    public void invalidate() {
        index = null;
    }

    /**
     * Các chữ có cấu tạo (đã mở rộng hoàn toàn) trùng với xâu IDS truyền vào,
     * sắp theo unicode và giới hạn {@code limit} chữ.
     */
    public List<Integer> findByExpandedIds(String ids, int limit) {
        if (ids == null || ids.isBlank()) {
            return List.of();
        }
        IndexData data = index();
        Map<Integer, String> memo = new HashMap<>();
        Map<Long, String> structureMemo = new HashMap<>();
        String expandedQuery = expandSequence(ids.trim(), data, memo, structureMemo, new HashSet<>(), 0);
        if (expandedQuery == null || expandedQuery.isEmpty()) {
            return List.of();
        }
        List<Integer> unicodes = data.byExpandedIds().get(expandedQuery);
        if (unicodes == null || unicodes.isEmpty()) {
            return List.of();
        }
        return unicodes.stream().limit(Math.max(1, limit)).toList();
    }

    private IndexData index() {
        IndexData current = index;
        if (current != null) {
            return current;
        }
        synchronized (this) {
            if (index != null) {
                return index;
            }

            // 1) Xâu IDS của toàn bộ chữ
            Map<Integer, String> idsByUnicode = new HashMap<>();
            for (Object[] row : characterRepository.findAllIdsOnly()) {
                if (row == null || row.length < 2) {
                    continue;
                }
                Integer unicode = row[0] instanceof Number number ? number.intValue() : null;
                String ids = row[1] instanceof String value ? value.trim() : null;
                if (unicode != null && ids != null && !ids.isEmpty()) {
                    idsByUnicode.put(unicode, ids);
                }
            }

            // 2) Quan hệ cấu tạo: structure → các bộ con theo vị trí
            List<Structure> structures = structureRepository.findAll();
            Map<Long, List<StructureComponent>> componentsByStructure = new HashMap<>();
            for (StructureComponent component : structureComponentRepository.findAll()) {
                if (component == null || component.getId() == null || component.getId().getStructureId() == null) {
                    continue;
                }
                componentsByStructure
                        .computeIfAbsent(component.getId().getStructureId(), key -> new ArrayList<>())
                        .add(component);
            }

            Map<Integer, Long> structureByUnicode = new HashMap<>();
            Map<Long, Integer> unicodeByStructure = new HashMap<>();
            Map<Long, List<Long>> componentIds = new HashMap<>();
            Map<Long, String> operators = new HashMap<>();
            for (Structure structure : structures) {
                if (structure == null || structure.getId() == null) {
                    continue;
                }
                Long structureId = structure.getId();
                operators.put(structureId, structure.getStructureType() == null
                        ? null
                        : structure.getStructureType().getDescription());

                List<Long> children = componentsByStructure.getOrDefault(structureId, List.of()).stream()
                        .filter(component -> component.getStructureComponent() != null
                                && component.getStructureComponent().getId() != null)
                        .sorted(Comparator.comparingLong(component -> component.getId().getPosition() == null
                                ? 0L
                                : component.getId().getPosition()))
                        .map(component -> component.getStructureComponent().getId())
                        .toList();
                componentIds.put(structureId, children);

                Integer unicode = structure.getCharacter() == null ? null : structure.getCharacter().getUnicode();
                if (unicode != null) {
                    structureByUnicode.putIfAbsent(unicode, structureId);
                    unicodeByStructure.putIfAbsent(structureId, unicode);
                }
            }

            // 3) Mở rộng từng chữ và dựng chỉ mục
            Map<String, List<Integer>> byExpandedIds = new HashMap<>(idsByUnicode.size() * 2);
            Map<Integer, String> memo = new HashMap<>(idsByUnicode.size() * 2);
            Map<Long, String> structureMemo = new HashMap<>(structures.size() * 2);
            Set<Integer> candidates = new HashSet<>(idsByUnicode.keySet());
            candidates.addAll(structureByUnicode.keySet());

            for (Integer unicode : candidates) {
                String expanded = expandCharacter(unicode, idsByUnicode, structureByUnicode, unicodeByStructure,
                        componentIds, operators, memo, structureMemo, new HashSet<>(), 0);
                if (expanded == null || expanded.isEmpty() || expanded.length() > MAX_EXPANDED_LENGTH) {
                    continue;
                }
                List<Integer> list = byExpandedIds.computeIfAbsent(expanded, key -> new ArrayList<>());
                if (list.size() < MAX_CHARACTERS_PER_IDS) {
                    list.add(unicode);
                }
            }
            byExpandedIds.values().forEach(list -> list.sort(Comparator.naturalOrder()));

            index = new IndexData(idsByUnicode, structureByUnicode, unicodeByStructure,
                    componentIds, operators, byExpandedIds);
            return index;
        }
    }

    /** Xâu IDS mở rộng hoàn toàn của một chữ (null nếu không mở rộng được). */
    private String expandCharacter(Integer unicode,
                                   Map<Integer, String> idsByUnicode,
                                   Map<Integer, Long> structureByUnicode,
                                   Map<Long, Integer> unicodeByStructure,
                                   Map<Long, List<Long>> componentIds,
                                   Map<Long, String> operators,
                                   Map<Integer, String> memo,
                                   Map<Long, String> structureMemo,
                                   Set<Integer> path,
                                   int depth) {
        if (unicode == null || depth > MAX_DEPTH) {
            return null;
        }
        if (memo.containsKey(unicode)) {
            return memo.get(unicode);
        }
        if (!path.add(unicode)) {
            return null;
        }

        String expanded = null;
        Long structureId = structureByUnicode.get(unicode);
        if (structureId != null) {
            expanded = expandStructure(structureId, idsByUnicode, structureByUnicode, unicodeByStructure,
                    componentIds, operators, memo, structureMemo, path, depth + 1);
        }
        if (expanded == null) {
            String ids = idsByUnicode.get(unicode);
            if (ids != null && !ids.isEmpty()) {
                expanded = expandSequence(ids,
                        new IndexData(idsByUnicode, structureByUnicode, unicodeByStructure,
                                componentIds, operators, Map.of()),
                        memo, structureMemo, path, depth + 1);
            }
        }

        path.remove(unicode);
        if (expanded != null && !expanded.isEmpty() && expanded.length() <= MAX_EXPANDED_LENGTH) {
            memo.put(unicode, expanded);
            return expanded;
        }
        return null;
    }

    /** Xâu IDS mở rộng của một cấu tạo: ký tự bao + các bộ con đã mở rộng. */
    private String expandStructure(Long structureId,
                                   Map<Integer, String> idsByUnicode,
                                   Map<Integer, Long> structureByUnicode,
                                   Map<Long, Integer> unicodeByStructure,
                                   Map<Long, List<Long>> componentIds,
                                   Map<Long, String> operators,
                                   Map<Integer, String> memo,
                                   Map<Long, String> structureMemo,
                                   Set<Integer> path,
                                   int depth) {
        if (structureId == null || depth > MAX_DEPTH) {
            return null;
        }
        if (structureMemo.containsKey(structureId)) {
            return structureMemo.get(structureId);
        }

        List<Long> children = componentIds.get(structureId);
        String operator = operators.get(structureId);
        if (children == null || children.isEmpty() || operator == null) {
            return null;
        }

        StringBuilder builder = new StringBuilder(operator);
        for (Long childStructureId : children) {
            Integer childUnicode = unicodeByStructure.get(childStructureId);
            if (childUnicode == null) {
                return null;
            }
            String childIds = expandCharacter(childUnicode, idsByUnicode, structureByUnicode, unicodeByStructure,
                    componentIds, operators, memo, structureMemo, path, depth + 1);
            if (childIds == null) {
                return null;
            }
            builder.append(childIds);
            if (builder.length() > MAX_EXPANDED_LENGTH) {
                return null;
            }
        }
        String expanded = builder.toString();
        structureMemo.put(structureId, expanded);
        return expanded;
    }

    /** Mở rộng từng bộ lá trong một xâu IDS; ký tự bao giữ nguyên. */
    private String expandSequence(String sequence,
                                  IndexData data,
                                  Map<Integer, String> memo,
                                  Map<Long, String> structureMemo,
                                  Set<Integer> path,
                                  int depth) {
        StringBuilder builder = new StringBuilder(sequence.length() * 2);
        int position = 0;
        while (position < sequence.length()) {
            int codePoint = sequence.codePointAt(position);
            position += Character.charCount(codePoint);
            String token = new String(Character.toChars(codePoint));
            if (IDS_OPERATORS.contains(token)) {
                builder.append(token);
                continue;
            }
            String expanded = expandCharacter(codePoint, data.idsByUnicode(), data.structureByUnicode(),
                    data.unicodeByStructure(), data.componentIds(), data.operators(),
                    memo, structureMemo, path, depth + 1);
            builder.append(expanded != null ? expanded : token);
            if (builder.length() > MAX_EXPANDED_LENGTH) {
                return null;
            }
        }
        return builder.toString();
    }
}
