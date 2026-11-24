package com.liu.trachunom.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.liu.trachunom.entity.evidence.Style;

public interface StyleRepository extends JpaRepository<Style, Long>, JpaSpecificationExecutor<Style> {
    boolean existsByDescription(String description);
}
