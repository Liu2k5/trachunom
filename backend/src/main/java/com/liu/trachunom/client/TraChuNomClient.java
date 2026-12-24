package com.liu.trachunom.client;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;

import com.liu.trachunom.config.RabbitMqNames;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class TraChuNomClient {
    private final RabbitTemplate rabbitTemplate;

    public GlyphResponse sendGlyphRequest(GlyphRequest request) {
        return rabbitTemplate.convertSendAndReceiveAsType(
            RabbitMqNames.TUHINH_EXCHANGE,
            RabbitMqNames.TUHINH_ROUTING_KEY,
            request,
            new ParameterizedTypeReference<GlyphResponse>() {});
    }
}
