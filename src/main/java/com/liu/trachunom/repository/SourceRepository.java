package com.liu.trachunom.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.liu.trachunom.entity.evidence.Source;

public interface SourceRepository extends JpaRepository<Source, Long>, JpaSpecificationExecutor<Source> {
    boolean existsByNameQngu(String string);
}
