package com.liu.trachunom.service.character;

import com.liu.trachunom.repository.EntityRepository;
// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
// Hilla (đã tắt): import com.vaadin.hilla.crud.ListRepositoryService;
import org.springframework.stereotype.Service;

import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.repository.CharacterRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@RequiredArgsConstructor
// Hilla (đã tắt): public class CharacterService extends ListRepositoryService<CharacterX, Integer, CharacterRepository> {
public class CharacterService {
    private final CharacterRepository characterRepository;
    private final RadicalService radicalService;
    private final EntityRepository entityRepository;

    public CharacterX findByUnicode(Integer unicode) {
        return characterRepository.findByUnicode(unicode).orElse(null);
    }

    public List<CharacterX> findAll() {
        return characterRepository.findAll();
    }

    public void save(CharacterX character) {
        characterRepository.save(character);
    }

    @Transactional
    public void delete(Integer unicode) {
        characterRepository.deleteById(unicode);
    }

    public boolean existsByUnicode(Integer unicode) {
        return characterRepository.existsById(unicode);
    }

    /**
     * Tìm các chữ có xâu IDS khớp với cấu tạo đang soạn: ưu tiên khớp chính xác,
     * sau đó mới tới khớp một phần (xâu ngắn nhất, rồi unicode nhỏ trước).
     */
    public List<CharacterX> findByComposition(String ids, int limit) {
        String query = ids == null ? "" : ids.trim();
        if (query.isEmpty()) {
            return List.of();
        }
        int max = Math.max(1, limit);

        List<CharacterX> exact = characterRepository.findByIds(query).stream()
                .filter(o -> o != null && o.getUnicode() != null)
                .sorted(Comparator.comparing(CharacterX::getUnicode))
                .toList();
        if (!exact.isEmpty()) {
            return exact.stream().limit(max).toList();
        }

        return characterRepository.findByIdsContaining(query).stream()
                .filter(o -> o != null && o.getUnicode() != null)
                .sorted(Comparator
                        .comparingInt((CharacterX o) -> o.getIds() == null ? 0 : o.getIds().length())
                        .thenComparing(CharacterX::getUnicode))
                .limit(max)
                .toList();
    }

    /** Các chữ có xâu IDS trùng khớp hoàn toàn. */
    public List<CharacterX> findByIds(String ids) {
        if (ids == null || ids.isBlank()) {
            return List.of();
        }
        return characterRepository.findByIds(ids);
    }

    /** Các chữ có xâu IDS chứa chuỗi đã cho (ưu tiên xâu ngắn nhất). */
    public List<CharacterX> findByIdsContaining(String ids) {
        if (ids == null || ids.isBlank()) {
            return List.of();
        }
        return characterRepository.findByIdsContaining(ids).stream()
                .sorted((left, right) -> Integer.compare(
                        left.getIds() == null ? Integer.MAX_VALUE : left.getIds().length(),
                        right.getIds() == null ? Integer.MAX_VALUE : right.getIds().length()))
                .toList();
    }

    public void deleteById(Integer unicode) {
        characterRepository.deleteById(unicode);
    }

    public void deleteByUnicode(Integer unicode) {
        characterRepository.deleteById(unicode);
    }
}
