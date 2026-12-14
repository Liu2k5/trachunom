package com.liu.trachunom.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import com.liu.trachunom.entity.evidence.Mark;

import java.util.List;

public interface MarkRepository extends JpaRepository<Mark, Long>, JpaSpecificationExecutor<Mark> {
    List<Mark> findByImage_Id(Long imageId);

    List<Mark> findByEntity_Id(Long entityId);

    List<Mark> findByImage_IdAndEntity_Id(Long imageId, Long entityId);
}
