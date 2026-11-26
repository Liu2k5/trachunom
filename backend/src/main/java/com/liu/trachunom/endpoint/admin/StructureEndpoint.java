package com.liu.trachunom.endpoint.admin;

import com.liu.trachunom.dto.StructureComponentDto;
import com.liu.trachunom.dto.StructureDto;
import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.service.structure.StructureService;
import com.liu.trachunom.service.structure.StructureComponentService;
// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
import lombok.RequiredArgsConstructor;

import java.util.List;
import java.util.stream.Collectors;

// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@RequiredArgsConstructor
public class StructureEndpoint {
    private final StructureService structureService;
    private final StructureComponentService structureComponentService;
    private final EntityMapper entityMapper;

    public StructureDto save(StructureDto structureDto) {
        Structure structure = entityMapper.toStructure(structureDto);
        Structure savedStructure = structureService.save(structure);
        return entityMapper.toStructureDto(savedStructure);
    }

    public void delete(Long id) {
        structureService.deleteById(id);
    }

    public List<StructureComponentDto> findStructureComponentsByStructureId(Long structureId) {
        if (structureId == null) {
            return List.of();
        }
        Structure structure = structureService.findById(structureId);
        return structureComponentService.getStructureComponents(structure).stream()
                .map(entityMapper::toStructureComponentDto)
                .collect(Collectors.toList());
    }

    public StructureDto findStructureById(Long structureId) {
        Structure structure = structureService.findById(structureId);
        return entityMapper.toStructureDto(structure);
    }

    public List<StructureDto> findAll() {
        return structureService.findAll().stream()
                .map(entityMapper::toStructureDto)
                .collect(Collectors.toList());
    }

    public String getOverallClassificationById(Long structureId) {
        return structureService.getOverallClassificationById(structureId);
    }
}
