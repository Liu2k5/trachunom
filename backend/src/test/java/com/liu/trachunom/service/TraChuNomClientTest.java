package com.liu.trachunom.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.liu.trachunom.client.GlyphRequest;
import com.liu.trachunom.client.GlyphResponse;
import com.liu.trachunom.client.TraChuNomClient;

@SpringBootTest
public class TraChuNomClientTest {
    @Autowired
    private TraChuNomClient traChuNomClient;

    @Test
    public void testSendGlyphRequest() {
        GlyphRequest request = new GlyphRequest(0x1E9E); // Ví dụ codepoint
        GlyphResponse response = traChuNomClient.sendGlyphRequest(request);
        assertNotNull(response);
        assertNotNull(response.glyphs());
        assertEquals(6, response.glyphs().size());
        System.out.println(response);
    }
}
