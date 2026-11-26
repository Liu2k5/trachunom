package com.liu.trachunom.endpoint.guest;

import com.liu.trachunom.dto.CompositionMatchDto;
import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.service.character.CharacterService;
import com.liu.trachunom.service.entity.EntityService;
import com.liu.trachunom.service.structure.ExpandedIdsIndexService;
import com.liu.trachunom.service.structure.StructureService;
// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * Tra cứu chữ đã có trong cơ sở dữ liệu từ xâu mô tả cấu tạo (IDS) mà người dùng đang soạn,
 * phục vụ việc hiển thị thay thế hình chữ đã định nghĩa sẵn.
 * <p>
 * Tìm trên bảng {@code character} (nơi lưu {@code ids}) để không bỏ sót những chữ chưa có
 * {@code Structure}; khi có cấu tạo thì trả kèm {@code structureId} để vẽ đúng như phần còn lại
 * của ứng dụng.
 */
// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@Service
@RequiredArgsConstructor
public class CompositionEndpoint {

    private static final int DEFAULT_LIMIT = 8;

    private final CharacterService characterService;
    private final StructureService structureService;
    private final EntityService entityService;
    private final ExpandedIdsIndexService expandedIdsIndexService;

    public List<CompositionMatchDto> findCompositionMatches(String ids, Integer limit) {
        String query = ids == null ? "" : ids.trim();
        int max = limit == null ? DEFAULT_LIMIT : limit;
        List<CompositionMatchDto> matches = new ArrayList<>();

        List<CharacterX> candidates = new ArrayList<>();
        for (CharacterX character : characterService.findByComposition(query, max)) {
            if (character != null && character.getUnicode() != null) {
                candidates.add(character);
            }
        }

        // Chưa có chữ nào trùng khít xâu: tra tiếp theo dạng IDS đã mở rộng hoàn toàn
        // (ví dụ ⿱⿰⿷匚矢⿱几又⿱幺小 khớp với 繄 dù dữ liệu chỉ lưu ⿱殹糸).
        Set<Integer> expandedMatches = new HashSet<>();
        boolean hasExact = candidates.stream()
                .anyMatch(character -> character.getIds() != null && character.getIds().trim().equals(query));
        if (!hasExact && !query.isEmpty()) {
            List<CharacterX> expanded = new ArrayList<>();
            for (Integer unicode : expandedIdsIndexService.findByExpandedIds(query, max)) {
                CharacterX character = characterService.findByUnicode(unicode);
                if (character == null || character.getUnicode() == null) {
                    continue;
                }
                expandedMatches.add(character.getUnicode());
                expanded.add(character);
            }
            if (!expanded.isEmpty()) {
                List<CharacterX> merged = new ArrayList<>(expanded);
                for (CharacterX character : candidates) {
                    boolean duplicated = merged.stream()
                            .anyMatch(item -> Objects.equals(item.getUnicode(), character.getUnicode()));
                    if (!duplicated) {
                        merged.add(character);
                    }
                }
                candidates = merged;
            }
        }

        for (CharacterX character : candidates) {
            if (character == null || character.getUnicode() == null) {
                continue;
            }
            Structure structure = structureService.findByCharacter(character);
            String characterIds = character.getIds();
            matches.add(CompositionMatchDto.builder()
                    .structureId(structure != null ? structure.getId() : null)
                    .character(character.getString())
                    .unicode(character.getUnicode())
                    .entityId(findEntityId(character))
                    .ids(characterIds)
                    .exact(expandedMatches.contains(character.getUnicode())
                            || (characterIds != null && characterIds.trim().equals(query)))
                    .build());
        }

        if (matches.isEmpty()) {
            // Cấu tạo cũ chưa được nạp ids cho chữ: dựng xâu từ Structure để vẫn tra được
            for (Structure structure : structureService.findByComposition(query, max)) {
                if (structure == null || structure.getId() == null || structure.getCharacter() == null) {
                    continue;
                }
                CharacterX character = structure.getCharacter();
                String characterIds = character.getIds();
                matches.add(CompositionMatchDto.builder()
                        .structureId(structure.getId())
                        .character(character.getString())
                        .unicode(character.getUnicode())
                        .entityId(findEntityId(character))
                        .ids(characterIds)
                        .exact(characterIds != null && characterIds.trim().equals(query))
                        .build());
            }
        }

        return matches;
    }

    /** Mục từ đầu tiên chứa chữ này (một chữ có thể nằm trong nhiều mục từ). */
    private Long findEntityId(CharacterX character) {
        if (character == null) {
            return null;
        }
        List<EntityX> entities = entityService.findByCharacter(character);
        if (entities == null || entities.isEmpty()) {
            return null;
        }
        EntityX entity = entities.get(0);
        return entity == null ? null : entity.getId();
    }
}
