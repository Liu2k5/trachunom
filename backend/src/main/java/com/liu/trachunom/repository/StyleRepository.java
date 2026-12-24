package com.liu.trachunom.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.liu.trachunom.entity.evidence.SourceStyle;

public interface StyleRepository extends JpaRepository<SourceStyle, Long>, JpaSpecificationExecutor<SourceStyle> {
    boolean existsByDescription(String description);
}
