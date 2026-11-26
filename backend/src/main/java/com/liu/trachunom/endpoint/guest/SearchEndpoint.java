package com.liu.trachunom.endpoint.guest;

import com.liu.trachunom.entity.entity.EntityX;
import com.liu.trachunom.mapper.EntityMapper;
import com.liu.trachunom.service.entity.EntityService;
// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
import lombok.RequiredArgsConstructor;

import java.util.List;

// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@RequiredArgsConstructor
public class SearchEndpoint {
    private final EntityService entityService;

    public List<EntityX> findByQuery(String query) {
        return entityService.findByQuery(query);
    }

}
