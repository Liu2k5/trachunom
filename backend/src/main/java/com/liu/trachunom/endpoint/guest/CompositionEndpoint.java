package com.liu.trachunom.endpoint.guest;

import com.liu.trachunom.dto.CompositionMatchDto;
import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.service.character.CharacterService;
import com.liu.trachunom.service.structure.StructureService;
import com.vaadin.flow.server.auth.AnonymousAllowed;
import com.vaadin.hilla.BrowserCallable;
import lombok.RequiredArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * Tra cứu chữ đã có trong cơ sở dữ liệu từ xâu mô tả cấu tạo (IDS) mà người dùng đang soạn,
 * phục vụ việc hiển thị thay thế hình chữ đã định nghĩa sẵn.
 * <p>
 * Tìm trên bảng {@code character} (nơi lưu {@code ids}) để không bỏ sót những chữ chưa có
 * {@code Structure}; khi có cấu tạo thì trả kèm {@code structureId} để vẽ đúng như phần còn lại
 * của ứng dụng.
 */
@BrowserCallable
@AnonymousAllowed
@RequiredArgsConstructor
public class CompositionEndpoint {

    private static final int DEFAULT_LIMIT = 8;

    private final CharacterService characterService;
    private final StructureService structureService;

    public List<CompositionMatchDto> findCompositionMatches(String ids, Integer limit) {
        String query = ids == null ? "" : ids.trim();
        int max = limit == null ? DEFAULT_LIMIT : limit;
        List<CompositionMatchDto> matches = new ArrayList<>();

        for (CharacterX character : characterService.findByComposition(query, max)) {
            if (character == null || character.getUnicode() == null) {
                continue;
            }
            Structure structure = structureService.findByCharacter(character);
            String characterIds = character.getIds();
            matches.add(CompositionMatchDto.builder()
                    .structureId(structure != null ? structure.getId() : null)
                    .character(character.getString())
                    .unicode(character.getUnicode())
                    .ids(characterIds)
                    .exact(characterIds != null && characterIds.trim().equals(query))
                    .build());
        }

        if (matches.isEmpty()) {
            // Cấu tạo cũ chưa được nạp ids cho chữ: dựng xâu từ Structure để vẫn tra được
            for (Structure structure : structureService.findByComposition(query, max)) {
                if (structure == null || structure.getId() == null || structure.getCharacter() == null) {
                    continue;
                }
                String characterIds = structure.getCharacter().getIds();
                matches.add(CompositionMatchDto.builder()
                        .structureId(structure.getId())
                        .character(structure.getCharacter().getString())
                        .unicode(structure.getCharacter().getUnicode())
                        .ids(characterIds)
                        .exact(characterIds != null && characterIds.trim().equals(query))
                        .build());
            }
        }

        return matches;
    }
}
