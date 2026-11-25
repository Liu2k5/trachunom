package com.liu.trachunom.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import com.liu.trachunom.entity.character.CharacterX;

import java.util.List;
import java.util.Optional;

public interface CharacterRepository extends JpaRepository<CharacterX, Integer>, JpaSpecificationExecutor<CharacterX> {
    Optional<CharacterX> findByUnicode(Integer unicode);

    /** Các chữ có xâu IDS trùng khớp hoàn toàn. */
    List<CharacterX> findByIds(String ids);

    /** Các chữ có xâu IDS chứa chuỗi đã cho. */
    List<CharacterX> findByIdsContaining(String ids);

    /** Chỉ đọc cặp (unicode, ids) của toàn bộ chữ, dùng để dựng chỉ mục IDS mở rộng. */
    @Query("select c.unicode, c.ids from CharacterX c where c.ids is not null and c.ids <> ''")
    List<Object[]> findAllIdsOnly();
}
