package com.liu.trachunom.endpoint.api;

import com.liu.trachunom.dto.CharacterDto;
import com.liu.trachunom.dto.EntityDto;
import com.liu.trachunom.entity.character.CharacterX;
import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.service.character.CharacterService;
import com.liu.trachunom.service.entity.EntityService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * API cập nhật từ điển — chỉ được đăng ký khi bật cấu hình
 * {@code app.api.update.enabled=true} (mặc định tắt, khi tắt thì các đường dẫn
 * {@code /api/update/**} trả 404 vì controller không tồn tại).
 * <p>
 * Chỉ dùng cho môi trường tin cậy (ví dụ khi chạy nội bộ để sửa dữ liệu).
 */
@RestController
@RequestMapping("/api/update")
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.api.update.enabled", havingValue = "true")
public class DictionaryUpdateApi {

    private final EntityService entityService;
    private final CharacterService characterService;
    private final EntityMapper entityMapper;

    /** Cập nhật mô tả / trạng thái của một thực thể. */
    @PutMapping("/entities/{id}")
    public EntityDto updateEntity(@PathVariable("id") Long id,
                                  @RequestBody EntityUpdateRequest request) {
        EntityX entity = entityService.findById(id);
        if (entity == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy thực thể " + id);
        }

        if (request.description() != null) {
            entity.setDescription(request.description());
        }
        if (request.compound() != null) {
            entity.setCompound(request.compound());
        }
        if (request.attested() != null) {
            entity.setAttested(request.attested());
        }
        if (request.standardised() != null) {
            entity.setStandardised(request.standardised());
        }

        entityService.save(entity);
        return entityMapper.toEntityDto(entity);
    }

    /** Cập nhật xâu IDS / số nét của một chữ. */
    @PutMapping("/characters/{unicode}")
    public CharacterDto updateCharacter(@PathVariable("unicode") Integer unicode,
                                        @RequestBody CharacterUpdateRequest request) {
        CharacterX character = characterService.findByUnicode(unicode);
        if (character == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Không tìm thấy chữ U+" + Integer.toHexString(unicode).toUpperCase());
        }

        if (request.ids() != null) {
            character.setIds(request.ids());
        }
        if (request.additionalStrokeNumber() != null) {
            character.setAdditionalStrokeNumber(request.additionalStrokeNumber());
        }
        if (request.totalStrokeNumber() != null) {
            character.setTotalStrokeNumber(request.totalStrokeNumber());
        }

        characterService.save(character);
        return entityMapper.toCharacterDto(character);
    }
}
