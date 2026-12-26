package com.liu.trachunom.config;

public final class RabbitMqNames {
    public static final String EXCHANGE = "trachunom";
    public static final String QUEUE = "trachunom.queue";
    public static final String ROUTING_KEY = "trachunom.routingkey";

    public static final String TUHINH_GLYPH_REQUEST_ADDRESS = "/exchanges/tuhinh/tuhinh.routingkey";
    public static final String TRACHUNOM_GLYPH_REPLY_ADDRESS = "/queues/trachunom.queue";
}