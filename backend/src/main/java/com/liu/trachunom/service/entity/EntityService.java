package com.liu.trachunom.service.entity;

import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.entity.EntityComposition;
import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.entity.meaning.Explanation;
import com.liu.trachunom.entity.meaning.Meaning;
import com.liu.trachunom.entity.pronunciation.Pronunciation;
import com.liu.trachunom.entity.pronunciation.QuocNgu;
import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.entity.structure.StructureComponent;
import com.liu.trachunom.repository.StructureComponentRepository;
import com.liu.trachunom.service.character.CharacterService;
import com.liu.trachunom.service.meaning.MeaningService;
import com.liu.trachunom.service.pronunciation.PronunciationService;
import com.liu.trachunom.service.pronunciation.QuocNguService;
import com.liu.trachunom.service.structure.StructureClassificationService;
import com.liu.trachunom.service.structure.StructureService;
// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
// Hilla (đã tắt): import com.vaadin.hilla.crud.ListRepositoryService;
import org.springframework.stereotype.Service;

import com.liu.trachunom.repository.EntityRepository;

import lombok.RequiredArgsConstructor;

import java.util.*;
import java.util.stream.Collectors;

@Service
// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@RequiredArgsConstructor
// Hilla (đã tắt): public class EntityService extends ListRepositoryService<EntityX, Long, EntityRepository> {
public class EntityService {
    private final CharacterService characterService;
    private final EntityRepository entityRepository;
    private final EntityCompositionService entityCompositionService;
    private final MeaningService meaningService;
    private final StructureService structureService;
    private final StructureComponentRepository structureComponentRepository;
    private final StructureClassificationService structureClassificationService;
    private final PronunciationService pronunciationService;
    private final QuocNguService quocNguService;

    public EntityX findById(Long id) {
        return entityRepository.findById(id).orElse(null);
    }

    public void save(EntityX entity) {
        entityRepository.save(entity);
        if (entity.isStandardised()) {
            List<EntityX> variances = findVariants(entity);
            for (EntityX variance : variances) {
                if (!variance.getId().equals(entity.getId())) {
                    variance.setStandardised(false);
                    entityRepository.save(variance);
                }
            }
        }
    }

    public List<EntityX> findByCharacter(CharacterX character) {
        return entityRepository.findByStructure_Character(character);
    }

    public boolean existsById(Long entityId) {
        return entityRepository.existsById(entityId);
    }

    public List<EntityX> findAll() {
        return entityRepository.findAll().stream()
                .sorted((o1, o2) -> o1.getPronunciationString().compareTo(o2.getPronunciationString()))
                .toList();
    }

    public void deleteById(Long id) {
        entityRepository.deleteById(id);
    }

    public List<EntityX> findByCompound(boolean b) {
        return entityRepository.findByCompound(b);
    }

    public String getHnomStringById(Long entityId) {
        EntityX entity = findById(entityId);
        if (entity == null) return " ";

        List<EntityComposition> entityCompositions = entityCompositionService.findByParentEntityId(entity.getId());
        if (entityCompositions.isEmpty()) {
            try {
                return structureService.getCharacterStringById(entity.getStructure().getId());
            } catch (Exception e) {
                return " ";
            }
        } else {
            StringBuilder hnomString = new StringBuilder();
            for (EntityComposition ec : entityCompositions) {
                try {
                    hnomString.append(ec.getChildEntity().getStructure().getCharacter().getString());
                } catch (Exception ignored) {
                }
            }
            if (!entity.isCompound()) {
                return "[" + hnomString + "]";
            }
            return hnomString.toString().isEmpty() ? " ": hnomString.toString();
        }
    }

    public String getQnguStringById(Long entityId) {
        EntityX entity = findById(entityId);
        if (entity == null) return "";

        try {
            return entity.getPronunciation().getString();
        } catch (Exception e) {
            if (entity.isCompound()) {
                List<EntityComposition> entityCompositions = entityCompositionService.findByParentEntityId(entity.getId());
                StringBuilder qnguString = new StringBuilder();
                for (EntityComposition ec : entityCompositions) {
                    qnguString.append(ec.getChildEntity().getPronunciation().getString());
                    qnguString.append(" ");
                }
                return qnguString.toString().trim().isEmpty() ? "" : qnguString.toString().trim();
            }
            return "";
        }
    }

    public List<EntityX> findByQuery(String q) {
        String query = q.trim();
        if (query.isEmpty()) {
            return List.of();
        }
        List<EntityX> results = new ArrayList<>();
        List<EntityX> allEntities = findAll();

        CharacterX character = characterService.findByUnicode(query.codePointAt(0));
        if (character != null) {
            results.addAll(findByCharacter(character));
        }
        results.addAll(
            allEntities.stream()
            .filter(entity ->
                entity.getStructure() != null &&
                query.length() >= 2 &&
                (structureService.getStructureSequence(entity.getStructure().getId()).equals(query) ||
                structureService.getIds(entity.getStructure().getId()).equals(query)))
            .toList()
        );

        // Từ ghép: so khớp với cách đọc đầy đủ ("thầy lang") hoặc chữ ghép đầy đủ ("偨良")
        String normalizedQuery = normalizeText(query);
        results.addAll(allEntities.stream()
                .filter(entity -> matchesCompoundWord(entity, normalizedQuery))
                .toList());

        QuocNgu quocNgu = quocNguService.findByDescription(query);
        List<Pronunciation> pronunciations = pronunciationService.findByQuocNgu(quocNgu);
        List<EntityX> entitiesByPronunciation = pronunciations.stream()
                .map(pronunciation -> entityRepository.findByPronunciation(pronunciation))
                .flatMap(List::stream)
                .toList();
        results.addAll(entitiesByPronunciation);
//        results
//        .addAll(
//        findAll().stream()
//                .filter(entity -> entity.getMeaning() != null)
//                .filter(entity ->
//                        entity.getMeaning().getExplanations().stream()
//                        .anyMatch(explanation -> explanation.getDescription().toLowerCase().contains(query.toLowerCase())))
//                .toList()
//        );
        List<EntityX> distinctResults = results.stream().distinct().limit(50).collect(Collectors.toList());
        return distinctResults;
    }

    /**
     * Từ ghép được tính là khớp khi cách đọc đầy đủ trùng với chuỗi tìm (không phân biệt
     * hoa thường, gộp khoảng trắng), khi người dùng mới gõ những âm đầu, hoặc khi chuỗi
     * tìm đúng bằng chữ Hán Nôm ghép của từ.
     */
    private boolean matchesCompoundWord(EntityX entity, String normalizedQuery) {
        if (entity == null || entity.getId() == null || !entity.isCompound() || normalizedQuery.isEmpty()) {
            return false;
        }

        String qnguString = normalizeText(getQnguStringById(entity.getId()));
        if (!qnguString.isEmpty()
                && (qnguString.equals(normalizedQuery) || qnguString.startsWith(normalizedQuery + " "))) {
            return true;
        }

        String hnomString = normalizeText(getHnomStringById(entity.getId()));
        return !hnomString.isEmpty() && hnomString.equals(normalizedQuery);
    }

    /** Chuẩn hoá chuỗi để so khớp: bỏ khoảng trắng thừa, không phân biệt hoa thường. */
    private String normalizeText(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ").toLowerCase();
    }

    public List<EntityX> findSynonyms(EntityX entity) {        if (entity.getMeaning() == null) {
            return List.of();
        }
        List<Explanation> explanations = entity.getMeaning().getExplanations();
        List<Meaning> meanings = meaningService.findAll()
                .stream()
                .filter(meaning -> meaning.getExplanations().stream().anyMatch(explanations::contains))
                .toList();
        return findByStandardised().stream()
                .filter(entityX -> meanings.contains(entityX.getMeaning())
                        && !entityX.getId().equals(entity.getId())
                        && !entityX.getPronunciationString().equals(entity.getPronunciationString())
                        && entityX.isAttested())
                .toList();
    }

    private List<EntityX> findByStandardised() {
        return entityRepository.findByStandardised(true);
    }

    public EntityX findStandardByEntity(EntityX entity) {
        EntityX foundEntity = entityRepository.findFirstByLanguageAndPronunciationAndMeaningAndStandardised(
                entity.getLanguage(),
                entity.getPronunciation(),
                entity.getMeaning(),
                true
        );
        if (foundEntity == null)  return null;
        if (!foundEntity.getId().equals(entity.getId())) return foundEntity;
        return null;
    }

    public List<EntityX> findVariants(EntityX entity) {
        if (entity == null || entity.isCompound()) {
            return List.of();
        }
        return findAll().stream()
                .filter((EntityX entityX) -> !entityX.isCompound() // di the khong phai tu ghep
                && !entityX.getId().equals(entity.getId())
                && entity.getPronunciation() != null
                && entityX.getPronunciation() != null
                && entityX.getPronunciation().getId().equals(entity.getPronunciation().getId())
                && entityX.getMeaning().getId().equals(entity.getMeaning().getId()))
                .toList();
    }

    public List<EntityX> findByPronunciation(Pronunciation entity) {
        return entityRepository.findByPronunciation(entity);
    }

    public List<EntityX> findByStructure(Structure structure) {
        return entityRepository.findByStructure(structure);
    }

    public List<EntityX> findByPronunciationId(Long pronunciationId) {
        return entityRepository.findByPronunciation_Id(pronunciationId);
    }

    public List<EntityX> findBeingSematicOrPhoneticComponentByEntityId(Long entityId, boolean isSemantic) {
        EntityX entity = findById(entityId);
        if (
                entity == null ||
                entity.isCompound() ||
                entity.getStructure() == null ||
                entity.getStructure().getCharacter() == null
        ) return List.of();

        List<StructureComponent> structureComponents =
                structureComponentRepository.findByStructureComponent(entity.getStructure()).stream()
                        .filter(sc -> isSemantic ?
                            structureClassificationService.isSemanticClassification(sc.getStructureClassification()) :
                            structureClassificationService.isPhoneticClassification(sc.getStructureClassification()))
                        .toList();
        return structureComponents.stream()
                .map(StructureComponent::getStructure)
                .map(entityRepository::findByStructure)
                .filter(entities -> !entities.isEmpty())
//                .flatMap(Collection::stream)
                .map(List::getFirst) // Assuming one entity per structure, adjust if necessary
                .filter(e -> !e.getId().equals(entityId))
                .distinct()
                .toList();
    }

    public Map<String, List<EntityX>> findHavingSameSemanticOrPhoneticComponentByEntityId(Long entityId, boolean isSemantic) {
        EntityX entity = findById(entityId);
        if (
                entity == null ||
                entity.isCompound() ||
                entity.getStructure() == null ||
                entity.getStructure().getCharacter() == null
        ) return Map.of();

        // get structure components belonging to the structure of the entity, filter by semantic or phonetic classification
        List<Structure> variantStructures = structureService.getAllVariantStructuresByStructureId(entity.getStructure().getId());
        List<StructureComponent> structureComponents = variantStructures.stream().map(v -> structureComponentRepository.findByStructure(v))
                .flatMap(Collection::stream)
                .filter(sc -> isSemantic ?
                        structureClassificationService.isSemanticClassification(sc.getStructureClassification()) :
                        structureClassificationService.isPhoneticClassification(sc.getStructureClassification()))
                .collect(Collectors.toList());

        // allow to find entities having the same phonetic component recursively
        if (!isSemantic) {
            List<StructureComponent> temp = new ArrayList<>(structureComponents);
            Queue<StructureComponent> queue = new LinkedList<>(temp);
            queue.addAll(structureComponents);
            while (!queue.isEmpty()) {
                StructureComponent sc = queue.poll();
                List<Structure> variantStructures2 = structureService.getAllVariantStructuresByStructureId(sc.getStructureComponent().getId());
                List<StructureComponent> relatedComponents = variantStructures2.stream().map(v -> structureComponentRepository.findByStructure(v))
                        .flatMap(Collection::stream)
                        .filter(s -> structureClassificationService.isPhoneticClassification(s.getStructureClassification()))
                        .toList();
                for (StructureComponent related : relatedComponents) {
                    if (!temp.contains(related)) {
                        temp.add(related);
                        queue.add(related);
                    }
                }
            }
            structureComponents = temp;
        }
        structureComponents = structureComponents.stream().distinct().toList();

        // fetch entities having the same semantic or phonetic component, group by the component structure
        Map<String, List<EntityX>> result = new HashMap<>();
        for (StructureComponent sc : structureComponents) {
            List<Structure> variantStructures2 = structureService.getAllVariantStructuresByStructureId(sc.getStructureComponent().getId());
            List<StructureComponent> relatedComponents = variantStructures2.stream()
                    .map(v -> structureComponentRepository.findByStructureComponent(v))
                    .flatMap(Collection::stream)
                    .toList();
            List<EntityX> relatedEntities = relatedComponents.stream()
                    .map(StructureComponent::getStructure)
                    .flatMap(structure -> structureService.getAllVariantStructuresByStructureId(structure.getId()).stream())
                    .map(entityRepository::findByStructure)
                    .filter(entities -> !entities.isEmpty())
                    .map(List::getFirst) // Assuming one entity per structure, adjust if necessary
                    .filter(e -> !e.getId().equals(entityId))
                    .distinct()
                    .toList();
            if (!relatedEntities.isEmpty()) {
                result.put(sc.getStructureComponent().getCharacter().getString(), relatedEntities);
            }
        }
        return result;
    }


}
