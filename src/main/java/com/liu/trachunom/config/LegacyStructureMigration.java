package com.liu.trachunom.config;

import com.liu.trachunom.entity.structure.Structure;
import com.liu.trachunom.repository.StructureRepository;
import com.liu.trachunom.service.structure.StructureService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Chuyển dữ liệu cũ sang mô hình mới:
 * <ol>
 *   <li>{@code structure_component.quantity} → thêm các dòng bộ tương ứng rồi bỏ cột quantity.</li>
 *   <li>Bảng {@code structure_description} → gán entity sang cấu tạo mô tả, xoá các cấu tạo chính
 *       cùng các dòng {@code structure_component} liên quan, rồi xoá bảng.</li>
 *   <li>Backfill {@code character.ids} từ dữ liệu cấu tạo.</li>
 * </ol>
 * Mọi bước đều kiểm tra sự tồn tại trước khi chạy nên có thể gọi lại nhiều lần.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "trachunom.migration.legacy", havingValue = "true", matchIfMissing = true)
public class LegacyStructureMigration implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;
    private final StructureRepository structureRepository;
    private final StructureService structureService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        try {
            int expanded = expandQuantity();
            int resolved = resolveStructureDescriptions();
            int filled = backfillCharacterIds();

            if (expanded > 0 || resolved > 0 || filled > 0) {
                log.info("Legacy migration: mở rộng {} dòng quantity, xử lý {} cấu tạo mô tả, điền {} xâu IDS",
                        expanded, resolved, filled);
            }
        } catch (Exception exception) {
            log.error("Legacy migration thất bại: {}", exception.getMessage(), exception);
        }
    }

    // ------------------------------------------------------------------
    // 1. quantity -> các dòng riêng
    // ------------------------------------------------------------------
    private int expandQuantity() {
        if (!columnExists("structure_component", "quantity")) {
            return 0;
        }

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT structure_id, structure_component_id, classification_id, position, quantity "
                        + "FROM structure_component WHERE quantity IS NOT NULL AND quantity > 1");

        int inserted = 0;
        for (Map<String, Object> row : rows) {
            long structureId = ((Number) row.get("structure_id")).longValue();
            long structureComponentId = ((Number) row.get("structure_component_id")).longValue();
            long classificationId = ((Number) row.get("classification_id")).longValue();
            int position = ((Number) row.get("position")).intValue();
            int quantity = ((Number) row.get("quantity")).intValue();

            for (int index = 1; index < quantity; index++) {
                int newPosition = nextFreePosition(structureId);
                jdbcTemplate.update(
                        "INSERT INTO structure_component "
                                + "(structure_id, structure_component_id, classification_id, position, quantity) "
                                + "VALUES (?, ?, ?, ?, 1)",
                        structureId, structureComponentId, classificationId, newPosition);
                inserted++;
            }

            jdbcTemplate.update(
                    "UPDATE structure_component SET quantity = 1 "
                            + "WHERE structure_id = ? AND structure_component_id = ? "
                            + "AND classification_id = ? AND position = ?",
                    structureId, structureComponentId, classificationId, position);
        }

        // Không còn dùng quantity nữa
        jdbcTemplate.execute("ALTER TABLE structure_component DROP COLUMN quantity");
        log.info("Legacy migration: đã bỏ cột structure_component.quantity");
        return inserted;
    }

    private int nextFreePosition(long structureId) {
        Integer max = jdbcTemplate.queryForObject(
                "SELECT COALESCE(MAX(position), -1) FROM structure_component WHERE structure_id = ?",
                Integer.class, structureId);
        return (max == null ? -1 : max) + 1;
    }

    // ------------------------------------------------------------------
    // 2. StructureDescription -> character của cấu tạo mô tả
    // ------------------------------------------------------------------
    private int resolveStructureDescriptions() {
        if (!tableExists("structure_description")) {
            return 0;
        }

        // Chỉ những cấu tạo chính có cấu tạo mô tả mới bị xoá (đã chuyển hết tham chiếu đi)
        List<Long> stubStructureIds = jdbcTemplate.queryForList(
                "SELECT structure_id FROM structure_description WHERE description_structure_id IS NOT NULL",
                Long.class);
        if (stubStructureIds.isEmpty()) {
            dropStructureDescriptionTable();
            return 0;
        }

        // 2.1 Entity đang trỏ cấu tạo chính -> chuyển sang cấu tạo mô tả
        int repointed = jdbcTemplate.update(
                "UPDATE entity e SET structure_id = sd.description_structure_id "
                        + "FROM structure_description sd "
                        + "WHERE e.structure_id = sd.structure_id AND sd.description_structure_id IS NOT NULL");

        // 2.2 Bộ ở cấu tạo khác đang dùng cấu tạo chính -> chuyển sang cấu tạo mô tả (nếu không trùng khoá)
        jdbcTemplate.update(
                "UPDATE structure_component sc SET structure_component_id = sd.description_structure_id "
                        + "FROM structure_description sd "
                        + "WHERE sc.structure_component_id = sd.structure_id "
                        + "AND sd.description_structure_id IS NOT NULL "
                        + "AND NOT EXISTS (SELECT 1 FROM structure_component dup "
                        + "                WHERE dup.structure_id = sc.structure_id "
                        + "                  AND dup.structure_component_id = sd.description_structure_id "
                        + "                  AND dup.classification_id = sc.classification_id "
                        + "                  AND dup.position = sc.position)");

        // 2.3 Xoá các dòng structure_component còn tham chiếu cấu tạo chính
        jdbcTemplate.update(
                "DELETE FROM structure_component "
                        + "WHERE structure_id IN (SELECT structure_id FROM structure_description) "
                        + "   OR structure_component_id IN (SELECT structure_id FROM structure_description)");

        // 2.4 Phải xoá bảng structure_description TRƯỚC khi xoá structure,
        //     vì structure_description.structure_id là khoá ngoại trỏ tới structure.
        dropStructureDescriptionTable();

        // 2.5 Xoá các cấu tạo chính (bỏ qua dòng còn bị tham chiếu để không vi phạm khoá ngoại)
        String placeholders = stubStructureIds.stream().map(id -> "?").collect(Collectors.joining(", "));
        int deleted = jdbcTemplate.update(
                "DELETE FROM structure s WHERE s.id IN (" + placeholders + ") "
                        + "AND NOT EXISTS (SELECT 1 FROM entity e WHERE e.structure_id = s.id) "
                        + "AND NOT EXISTS (SELECT 1 FROM structure_component sc "
                        + "                WHERE sc.structure_id = s.id OR sc.structure_component_id = s.id)",
                stubStructureIds.toArray());

        if (deleted < stubStructureIds.size()) {
            log.warn("Legacy migration: {} cấu tạo chính vẫn còn được tham chiếu nên được giữ lại",
                    stubStructureIds.size() - deleted);
        }
        log.info("Legacy migration: đã chuyển {} entity sang cấu tạo mô tả và xoá {} cấu tạo chính",
                repointed, deleted);
        return stubStructureIds.size();
    }

    private void dropStructureDescriptionTable() {
        if (tableExists("structure_description")) {
            jdbcTemplate.execute("DROP TABLE structure_description");
            log.info("Legacy migration: đã xoá bảng structure_description");
        }
    }

    // ------------------------------------------------------------------
    // 3. Backfill character.ids
    // ------------------------------------------------------------------
    private int backfillCharacterIds() {
        if (!columnExists("character", "ids")) {
            return 0;
        }

        // Chỉ chạy khi còn chữ có cấu tạo mà chưa có IDS
        Integer pending = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM character c "
                        + "WHERE (c.ids IS NULL OR c.ids = '') "
                        + "  AND EXISTS (SELECT 1 FROM structure s "
                        + "              WHERE s.unicode = c.unicode AND s.structure_type_id IS NOT NULL)",
                Integer.class);
        if (pending == null || pending == 0) {
            return 0;
        }

        int filled = 0;
        for (Structure structure : structureRepository.findAll()) {
            if (structure.getCharacter() == null || structure.getStructureType() == null) {
                continue;
            }
            String ids = structureService.computeIds(structure.getId());
            if (ids == null || ids.isBlank()) {
                continue;
            }
            Integer updated = jdbcTemplate.update(
                    "UPDATE character SET ids = ? WHERE unicode = ? AND (ids IS NULL OR ids = '')",
                    ids, structure.getCharacter().getUnicode());
            filled += updated == null ? 0 : updated;
        }
        return filled;
    }

    // ------------------------------------------------------------------
    // Tiện ích
    // ------------------------------------------------------------------
    private boolean tableExists(String tableName) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM information_schema.tables "
                        + "WHERE table_schema = current_schema() AND lower(table_name) = lower(?)",
                Integer.class, tableName);
        return count != null && count > 0;
    }

    private boolean columnExists(String tableName, String columnName) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM information_schema.columns "
                        + "WHERE table_schema = current_schema() AND lower(table_name) = lower(?) "
                        + "AND lower(column_name) = lower(?)",
                Integer.class, tableName, columnName);
        return count != null && count > 0;
    }
}
