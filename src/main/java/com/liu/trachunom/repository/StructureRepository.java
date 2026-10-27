package com.liu.trachunom.repository;

import com.liu.trachunom.entity.character.CharacterX;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.liu.trachunom.entity.structure.Structure;

import java.util.List;

@Repository
public interface StructureRepository extends JpaRepository<Structure, Long>, JpaSpecificationExecutor<Structure> {
    List<Structure> findByCharacter(CharacterX character);

    Structure findById(long id);

    /** Cấu tạo có xâu IDS khớp chính xác. */
    @Query("select s from Structure s "
            + "where s.character is not null and s.character.ids = ?1 "
            + "order by s.id")
    List<Structure> findByCharacterIdsExactly(String ids);

    /** Cấu tạo có xâu IDS chứa chuỗi truy vấn (ưu tiên xâu ngắn nhất). */
    @Query("select s from Structure s "
            + "where s.character is not null and s.character.ids like concat('%', ?1, '%') "
            + "order by length(s.character.ids), s.id")
    List<Structure> findByCharacterIdsContaining(String ids);
}
