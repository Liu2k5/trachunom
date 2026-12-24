package com.liu.trachunom.endpoint.admin;

import com.liu.trachunom.dto.StyleDto;
import com.liu.trachunom.entity.evidence.SourceStyle;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.service.evidence.StyleService;
import jakarta.annotation.security.RolesAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
import lombok.RequiredArgsConstructor;

// Hilla (đã tắt): @BrowserCallable
@RolesAllowed("ADMIN")
@RequiredArgsConstructor
public class StyleEndpoint {
    private final EntityMapper entityMapper;
    private final StyleService styleService;

    public SourceStyle save(StyleDto styleDto) {
        SourceStyle style = entityMapper.toStyle(styleDto);
        styleService.save(style);
        return style;
    }

    public void delete(Long id) {
        styleService.deleteById(id);
    }
}
