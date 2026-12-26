package com.liu.trachunom.client;

import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

import org.springframework.amqp.core.Message;
import org.springframework.amqp.client.AmqpClient;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.amqp.support.converter.SmartMessageConverter;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;

import com.liu.trachunom.config.RabbitMqNames;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class TraChuNomClient {
    private static final Duration REPLY_TIMEOUT = Duration.ofSeconds(15);

    private final AmqpClient amqpClient;
    private final MessageConverter messageConverter;

    public synchronized GlyphResponse sendGlyphRequest(GlyphRequest request) {
        String correlationId = UUID.randomUUID().toString();
        CompletableFuture<Message> replyFuture = amqpClient.from(RabbitMqNames.TRACHUNOM_GLYPH_REPLY_ADDRESS)
            .receive();

        boolean accepted = amqpClient.to(RabbitMqNames.TUHINH_GLYPH_REQUEST_ADDRESS)
            .body(request)
            .replyTo(RabbitMqNames.TRACHUNOM_GLYPH_REPLY_ADDRESS)
            .correlationId(correlationId)
            .send()
            .join();
        if (!accepted) {
            throw new IllegalStateException("tuhinh did not accept the glyph request");
        }

        Message reply = replyFuture.orTimeout(REPLY_TIMEOUT.toMillis(), TimeUnit.MILLISECONDS).join();
        return (GlyphResponse) ((SmartMessageConverter) messageConverter).fromMessage(
            reply,
            new ParameterizedTypeReference<GlyphResponse>() {});
    }
}
