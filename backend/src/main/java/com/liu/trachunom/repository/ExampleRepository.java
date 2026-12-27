package com.liu.trachunom.repository;

import com.liu.trachunom.entity.example.Example;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface ExampleRepository extends JpaRepository<Example, Long>, JpaSpecificationExecutor<Example> {
    @Query(value = """
            SELECT e.*
            FROM example e
            WHERE EXISTS (
                SELECT 1
                FROM example_word ew
                WHERE ew.example_id = e.id
            )
            ORDER BY RANDOM()
            LIMIT 1
            """, nativeQuery = true)
    Optional<Example> findRandomWithWords();

//    @EntityGraph(attributePaths = {"source"})
//    @Override
//    List<Example> findAll();
}
