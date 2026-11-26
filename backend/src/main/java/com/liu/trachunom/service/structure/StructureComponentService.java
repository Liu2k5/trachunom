package com.liu.trachunom.service.structure;

import java.util.List;
import java.util.stream.Collectors;

import com.liu.trachunom.entity.structure.StructureComponentId;
// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
// Hilla (đã tắt): import com.vaadin.hilla.crud.ListRepositoryService;
import org.springframework.stereotype.Service;

import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.entity.structure.StructureComponent;
import com.liu.trachunom.repository.StructureComponentRepository;
import com.liu.trachunom.repository.StructureRepository;

import lombok.RequiredArgsConstructor;

@Service
// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@RequiredArgsConstructor
// Hilla (đã tắt): public class StructureComponentService extends ListRepositoryService<StructureComponent, StructureComponentId, StructureComponentRepository> {
public class StructureComponentService {
    private final StructureComponentRepository structureComponentRepository;

    public List<StructureComponent> findByStructureId(Long structureId) {
        return structureComponentRepository.findByStructureId(structureId);
    }

    public List<StructureComponent> getStructureComponents(Structure structure) {
        if (structure == null || structure.getId() == null) {
            return List.of();
        }

        List<StructureComponent> components = structureComponentRepository.findByStructureId(structure.getId());

        return components.stream()
                .sorted((o1, o2) -> {
                    long classificationId1 = o1.getStructureClassification().getId();
                    long classificationId2 = o2.getStructureClassification().getId();
                    if (classificationId1 == classificationId2) {
                        return 0;
                    }
                    if (classificationId1 == 1 || classificationId2 == 1) {
                        if (classificationId1 == 1) return -1;
                        else return 1;
                    }
                    if (classificationId1 == -1 || classificationId2 == -1) {
                        if (classificationId1 == -1) return -1;
                        else return 1;
                    }
                    return 0;
                })
                .collect(Collectors.toList());
    }

    /**
     * Lưu danh sách bộ của một cấu tạo. Mỗi bộ là một dòng riêng (cột {@code quantity} đã bị bỏ),
     * nên bộ nào chưa có vị trí sẽ được gán vị trí kế tiếp để không trùng khoá chính.
     */
    public void save(List<StructureComponent> structureComponents) {
        for (StructureComponent structureComponent : structureComponents) {
            if (structureComponent == null) {
                continue;
            }
            StructureComponentId id = structureComponent.getId();
            if (id != null && id.getPosition() == null) {
                id.setPosition(nextFreePosition(structureComponent.getStructure()));
            }
            structureComponentRepository.save(structureComponent);
        }
    }

    /** Vị trí trống kế tiếp trong một cấu tạo. */
    public int nextFreePosition(Structure structure) {
        if (structure == null || structure.getId() == null) {
            return 0;
        }
        return structureComponentRepository.findByStructureId(structure.getId()).stream()
                .filter(o -> o.getId() != null && o.getId().getPosition() != null)
                .mapToInt(o -> o.getId().getPosition())
                .max()
                .orElse(-1) + 1;
    }

    public void save(StructureComponent structureComponent) {
        structureComponentRepository.save(structureComponent);
    }

    public void deleteById(StructureComponentId id) {
        structureComponentRepository.deleteById(id);
    }

    public void deleteByStructure(Structure structure) {
        structureComponentRepository.deleteByStructure(structure);
    }

    public StructureComponent findById(StructureComponentId id) {
        return structureComponentRepository.findById(id).orElse(null);
    }

    public List<StructureComponent> findAll() {
        return structureComponentRepository.findAll();
    }
}
