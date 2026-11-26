package com.liu.trachunom.endpoint.admin;

import com.liu.trachunom.entity.structure.StructureClassification;
import com.liu.trachunom.service.structure.StructureClassificationService;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
import jakarta.annotation.security.RolesAllowed;
import lombok.RequiredArgsConstructor;

import java.util.List;

// Hilla (đã tắt): @BrowserCallable
@RolesAllowed("ADMIN")
@RequiredArgsConstructor
public class StructureClassificationEndpoint {
    private final StructureClassificationService structureClassificationService;

    public List<StructureClassification> findAll() {
        return structureClassificationService.findAll();
    }
}
