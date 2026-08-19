package com.liu.trachunom.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.liu.trachunom.service.structure.StructureService;

@SpringBootTest
public class StructureComponentTest {
    @Autowired
    private StructureService structureService;

    @Test
    public void testStructureSequence() {
        String characterString = structureService.getStructureSequence(812L);
        System.out.println(characterString);
    }
}
