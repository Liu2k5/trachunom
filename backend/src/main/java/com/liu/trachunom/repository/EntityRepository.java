package com.liu.trachunom.repository;

import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.entity.entity.Language;
import com.liu.trachunom.entity.meaning.Meaning;
import com.liu.trachunom.entity.pronunciation.Pronunciation;
import com.liu.trachunom.entity.structure.Structure;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface EntityRepository extends JpaRepository<EntityX, Long>, JpaSpecificationExecutor<EntityX> {
    List<EntityX> findByStructure_Character(CharacterX structureCharacter);
    List<EntityX> findByCompound(boolean compound);
    EntityX findFirstByLanguageAndPronunciationAndMeaningAndStandardised(
            Language language, Pronunciation pronunciation, Meaning meaning, boolean standardised);
    List<EntityX> findByStandardised(boolean b);

    List<EntityX> findByPronunciation(Pronunciation pronunciation);

    List<EntityX> findByStructure(Structure structure);

    List<EntityX> findByPronunciation_Id(Long pronunciationId);

    /**
     * Cặp (mã cấu tạo, cách đọc) của mọi thực thể có phát âm, dùng để tìm cấu tạo
     * theo âm đọc (ví dụ gõ "bông" ra cấu tạo 𱽐).
     */
    @Query("select e.structure.id, p.quocNgu.description from EntityX e join e.pronunciation p "
            + "where p.quocNgu is not null")
    List<Object[]> findStructureReadings();

    /**
     * Cặp (mã phát âm, chữ Hán Nôm) của các thực thể, dùng để hiển thị/tìm cách
     * đọc kèm chữ đã được xác định với cách đọc đó.
     */
    @Query("select p.id, s.character.unicode from EntityX e join e.pronunciation p join e.structure s "
            + "where s.character is not null")
    List<Object[]> findPronunciationCharacters();

    /**
     * Cặp (mã ý nghĩa, mã Unicode của chữ) của các thực thể, dùng để hiển thị
     * chữ Hán Nôm đi kèm mỗi ý nghĩa trong ô chọn.
     */
    @Query("select e.meaning.id, s.character.unicode from EntityX e join e.structure s "
            + "where e.meaning is not null and s.character is not null")
    List<Object[]> findMeaningCharacters();

//    @Override
//    @Query("SELECT e FROM EntityX e " +
//            "JOIN FETCH e.structure s " +
//            "JOIN FETCH e.pronunciation p " +
//            "JOIN FETCH e.meaning m " +
//            "JOIN FETCH m.explanations me")
//    List<EntityX> findAll();

    // EntityRepository.java
//    @Override
//    @Query("SELECT COUNT(e.id) FROM EntityX e")
//    long count();

}
