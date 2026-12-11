package com.liu.trachunom.service.structure;

import com.liu.trachunom.endpoint.admin.StructureClassificationEndpoint;
import java.util.ArrayList;
import java.util.LinkedList;
import java.util.List;
import java.util.Queue;

import com.liu.trachunom.entity.structure.StructureComponent;
import com.liu.trachunom.repository.StructureComponentRepository;
// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
// Hilla (đã tắt): import com.vaadin.hilla.crud.ListRepositoryService;
import org.springframework.stereotype.Service;

import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.repository.StructureRepository;

import lombok.RequiredArgsConstructor;

@Service
// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@RequiredArgsConstructor
// Hilla (đã tắt): public class StructureService extends ListRepositoryService<Structure, Long, StructureRepository> {
public class StructureService {

    private final StructureClassificationService structureClassificationService;
    private final StructureRepository structureRepository;
    private final StructureComponentService structureComponentService;
    private final StructureComponentRepository structureComponentRepository;

    public Structure findById(Long id) {
        if (id == null) {
            return null;
        }
        return structureRepository.findById(id).orElse(null);
    }

    public Structure save(Structure structure) {
        return structureRepository.save(structure);
    }

    public String getCharacterStringById(Long id) {
        Structure structure = findById(id);
        if (structure == null) {
            return null;
        }
        if (structure.getCharacter() != null) {
            return structure.getCharacter().getString();
        } else {
            List<StructureComponent> components = structureComponentService.findByStructureId(structure.getId());
            StringBuilder characterString = new StringBuilder();
            for (StructureComponent component : components) {
                if (component.getStructureComponent().getCharacter() != null) {
                    characterString.append(component.getStructureComponent().getCharacter().getString());
                } else {
                    characterString.append(getCharacterStringById(component.getStructureComponent().getId()));
                }
            }
            return "[" + characterString + "]";
        }
    }

    public boolean existsById(Long structureId) {
        return structureRepository.existsById(structureId);
    }

    public List<Structure> findAll() {
        return structureRepository.findAll();
    }

    public void deleteById(Long id) {
        structureRepository.deleteById(id);
    }

    public String getStructureSequence(Long id) {
        try {
            StringBuilder output = new StringBuilder();
            Structure structure = findById(id);
            if (structure.getStructureType() != null) {
                output.append(structure.getStructureType().getDescription());
            }
            List<StructureComponent> components = structureComponentService.findByStructureId(structure.getId())
            .stream().sorted((o1, o2) -> Integer.compare(o1.getId().getPosition(), o2.getId().getPosition())).toList();
            for (StructureComponent component : components) {
                if (component.getStructureComponent() != null) {
                    output.append(component.getStructureComponent().getCharacter().getString());
                }
            }
            return output.toString();
        } catch (Exception ignored) {
        }
        return "";
    }

    /**
     * Xâu mô tả tự hình (IDS) của chữ thuộc cấu tạo này.
     * <p>
     * Ưu tiên {@code character.ids} của chính chữ; nếu chữ chưa có ids thì dựng từ
     * quan hệ cấu tạo, nhưng <b>không</b> phân tích sớm chữ của bộ con thành các bộ
     * nhỏ hơn (chỉ dựng tiếp khi bộ con chưa có chữ thật). Frontend dùng xâu này để
     * vẽ, và tự tra IDS chi tiết khi cần tái cấu trúc cấu tạo bao.
     */
    public String getIds(Long id) {
        Structure structure = findById(id);
        if (structure == null) {
            return "";
        }
        String known = knownIds(structure.getCharacter());
        if (known != null) {
            return known;
        }
        return originalIds(structure, 0);
    }

    /** {@code character.ids} đã chuẩn hoá, hoặc {@code null} nếu chữ chưa có ids. */
    private String knownIds(CharacterX character) {
        if (character == null || character.getIds() == null) {
            return null;
        }
        String ids = character.getIds().trim();
        return ids.isEmpty() ? null : ids;
    }

    /** Dựng IDS gốc: ký tự bao + chữ của từng bộ con (đệ quy chỉ khi bộ con chưa có chữ). */
    private String originalIds(Structure structure, int depth) {
        if (structure == null || depth > MAX_IDS_DEPTH) {
            return "";
        }
        if (structure.getStructureType() == null) {
            return structure.getCharacter() != null ? structure.getCharacter().getString() : "";
        }
        StringBuilder output = new StringBuilder(structure.getStructureType().getDescription());
        List<StructureComponent> components = structureComponentService.findByStructureId(structure.getId())
                .stream()
                .sorted((o1, o2) -> Integer.compare(
                        o1.getId() != null && o1.getId().getPosition() != null ? o1.getId().getPosition() : 0,
                        o2.getId() != null && o2.getId().getPosition() != null ? o2.getId().getPosition() : 0))
                .toList();
        for (StructureComponent component : components) {
            output.append(originalIdToken(component.getStructureComponent(), depth + 1));
        }
        return output.toString();
    }

    /** Một bộ con trong IDS gốc: giữ chữ thật, chỉ dựng tiếp khi cấu tạo chưa có chữ. */
    private String originalIdToken(Structure child, int depth) {
        if (child == null || depth > MAX_IDS_DEPTH) {
            return "";
        }
        if (child.getCharacter() != null) {
            String character = child.getCharacter().getString();
            if (character != null && !character.isBlank()) {
                return character;
            }
        }
        return originalIds(child, depth);
    }

    /**
     * Tính lại IDS từ dữ liệu cấu tạo (đệ quy theo các bộ con), không đọc {@code character.ids}.
     * Dùng để backfill cột ids và để đối chiếu dữ liệu.
     */
    public String computeIds(Long id) {
        return computeIds(findById(id), 0);
    }

    private static final int MAX_IDS_DEPTH = 32;

    private String computeIds(Structure structure, int depth) {
        if (structure == null || depth > MAX_IDS_DEPTH) {
            return "";
        }
        // Cấu tạo không có structureType là chữ đơn (hoặc chữ tượng hình)
        if (structure.getStructureType() == null) {
            return structure.getCharacter() != null ? structure.getCharacter().getString() : "";
        }

        StringBuilder output = new StringBuilder(structure.getStructureType().getDescription());
        List<StructureComponent> components = structureComponentService.findByStructureId(structure.getId())
                .stream()
                .sorted((o1, o2) -> Integer.compare(
                        o1.getId() != null && o1.getId().getPosition() != null ? o1.getId().getPosition() : 0,
                        o2.getId() != null && o2.getId().getPosition() != null ? o2.getId().getPosition() : 0))
                .toList();
        for (StructureComponent component : components) {
            output.append(computeIds(component.getStructureComponent(), depth + 1));
        }
        return output.toString();
    }

    /** Cấu tạo gắn với một chữ (nếu chữ đó đã có cấu tạo). */
    public Structure findByCharacter(CharacterX character) {
        if (character == null || character.getUnicode() == null) {
            return null;
        }
        List<Structure> structures = structureRepository.findByCharacter(character);
        return structures.isEmpty() ? null : structures.get(0);
    }

    /**
     * Tìm các cấu tạo khớp với xâu IDS người dùng đang soạn.
     * <p>
     * Thứ tự ưu tiên:
     * <ol>
     *   <li>{@code character.ids} khớp chính xác,</li>
     *   <li>{@code character.ids} chứa chuỗi truy vấn (xâu ngắn nhất trước),</li>
     *   <li>chuỗi ghép từ các bộ của Structure ({@link #getStructureSequence(Long)}) khớp chính xác — dùng cho
     *       những chữ chưa có {@code character.ids}.</li>
     * </ol>
     */
    public List<Structure> findByComposition(String ids, int limit) {
        String query = ids == null ? "" : ids.trim();
        if (query.isEmpty()) {
            return List.of();
        }
        int max = Math.max(1, limit);

        List<Structure> exactMatches = structureRepository.findByCharacterIdsExactly(query);
        if (!exactMatches.isEmpty()) {
            return exactMatches.stream().limit(max).toList();
        }

        List<Structure> containingMatches = structureRepository.findByCharacterIdsContaining(query);
        if (!containingMatches.isEmpty()) {
            return containingMatches.stream().limit(max).toList();
        }

        // Dự phòng: dựng chuỗi từ chính các bộ của Structure (giới hạn số cấu tạo quét để giữ tốc độ)
        List<Structure> fallback = new ArrayList<>();
        for (Structure structure : structureRepository.findAll()) {
            if (fallback.size() >= max) {
                break;
            }
            if (structure.getCharacter() == null || structure.getStructureType() == null) {
                continue;
            }
            if (query.equals(getStructureSequence(structure.getId()))) {
                fallback.add(structure);
            }
        }
        return fallback;
    }

    public List<Structure> getAllVariantStructuresByStructureId(Long structureId) {
        if (structureId == null) {
            return List.of();
        }

        Structure structure = findById(structureId);
        List<Structure> foundStructures = new ArrayList<>();
        foundStructures.add(structure);
        Queue<Structure> queue = new LinkedList<>();
        queue.add(structure);
        while (!queue.isEmpty()) {
            Structure current = queue.poll();

            // find structure-component relationships where current is the structure / component respectively
            List<StructureComponent> structureSide = structureComponentRepository.findByStructureId(current.getId());
            // notice here ----------------------------------------------------------------------
            if (structureSide.size() != 1) {
                break;
            }

//            System.out.println("number of structure-side: " + structureSide.size());

            // assure that the relationships are neither semantic nor phonetic
            structureSide = structureSide.stream().filter(o -> o.getStructureClassification().getId() == 0).toList();

            // fetch components and structures from structure-side and component-side data
            List<Structure> components = structureSide.stream().map(StructureComponent::getStructureComponent).toList();

            queue.addAll(components);

            foundStructures.addAll(components);
        }

        queue.add(structure);
        while (!queue.isEmpty()) {
            Structure current = queue.poll();

            // find structure-component relationships where current is the structure / component respectively
            List<StructureComponent> componentSide = structureComponentRepository.findByStructureComponentId(current.getId());

//            System.out.println("number of component-side: " + componentSide.size());

            // assure that the relationships are neither semantic nor phonetic
            componentSide = componentSide.stream().filter(o -> o.getStructureClassification().getId() == 0).toList();

            // fetch components and structures from structure-side and component-side data
            List<Structure> structures = componentSide.stream().map(StructureComponent::getStructure).toList();

            // notice here ----------------------------------------------------------------------
            structures = structures.stream().filter(o -> structureComponentRepository
                    .findByStructureId(o.getId()).size() == 1)
                    .toList();

            queue.addAll(structures);

            foundStructures.addAll(structures);
        }
//        for (int i = 0; i < foundStructures.size(); i++) {
//            System.out.print(foundStructures.get(i).getCharacterString() + " ");
//        }
//        System.out.println();
        return foundStructures;
    }

    public String getOverallClassificationById(Long structureId) {
        if (structureId == null) {
            return "";
        }
        Structure structure = findById(structureId);
        List<StructureComponent> structureComponents = structureComponentService.findByStructureId(structure.getId());
        if (structureComponents.isEmpty()) {
            return "";
        }
        
        int phoneticCount = 0;
        int semanticCount = 0;
        int noneCount = 0;
        for (StructureComponent structureComponent : structureComponents) {
            if (structureClassificationService.isPhoneticClassification(structureComponent.getStructureClassification())) {
                phoneticCount++;
            } else if (structureClassificationService.isSemanticClassification(structureComponent.getStructureClassification())) {
                semanticCount++;
            } else if (structureClassificationService.isNoneClassification(structureComponent.getStructureClassification())) {
                noneCount++;
            }
        }
        if (phoneticCount == 0 && semanticCount == 0 && noneCount == 0) {
            return "Tượng hình / Chưa xác định";
        }
        if (phoneticCount == 0 && semanticCount == 0 && noneCount == 1) {
            return "Sai khác";
        }
        if (phoneticCount > 1 && semanticCount == 0 && noneCount == 0) {
            return "Biểu âm";
        }
        if (phoneticCount == 0 && semanticCount > 1 && noneCount == 0) {
            return "Hội ý";
        }
        if (phoneticCount > 0 && semanticCount > 0 && noneCount == 0) {
            return "Hình thanh";
        }
        if (phoneticCount == 0 && semanticCount == 1 && noneCount == 1) {
            return "Chỉ sự";
        }
        if (phoneticCount == 1 && semanticCount == 0 && noneCount == 1) {
            return "Biểu âm (cá nháy)";
        }
        return "Không xác định";
    }
}
