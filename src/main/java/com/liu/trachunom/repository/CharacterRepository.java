package com.liu.trachunom.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import com.liu.trachunom.entity.character.CharacterX;

import java.util.List;
import java.util.Optional;

@Repository
public interface CharacterRepository extends JpaRepository<CharacterX, Integer>, JpaSpecificationExecutor<CharacterX> {
    Optional<CharacterX> findByUnicode(Integer unicode);

    /** Các chữ có xâu IDS trùng khớp hoàn toàn. */
    List<CharacterX> findByIds(String ids);

    /** Các chữ có xâu IDS chứa chuỗi đã cho. */
    List<CharacterX> findByIdsContaining(String ids);
}
