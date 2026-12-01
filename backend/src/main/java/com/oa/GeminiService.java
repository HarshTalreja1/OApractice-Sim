package com.oa;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
public class GeminiService {
    private final RestClient client;
    private final ObjectMapper mapper;
    private final String model;

    public GeminiService(@Value("${gemini.api-key}") String key,
                         @Value("${gemini.model}") String model,
                         ObjectMapper mapper) {
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(Duration.ofSeconds(15));
        f.setReadTimeout(Duration.ofMinutes(4));
        this.client = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com/v1beta")
                .defaultHeader("x-goog-api-key", key)
                .requestFactory(f)
                .build();
        this.mapper = mapper;
        this.model = model;
    }

    /** Sends one prompt, returns the model's JSON reply parsed as a tree. */
    public JsonNode generateJson(String prompt, double temperature, int thinkingBudget) {
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json",
                        "temperature", temperature,
                        "maxOutputTokens", 32000,
                        "thinkingConfig", Map.of("thinkingBudget", thinkingBudget)));
        try {
            String raw = client.post()
                    .uri("/models/{m}:generateContent", model)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);
            String text = mapper.readTree(raw).at("/candidates/0/content/parts/0/text").asText();
            text = text.strip().replaceAll("^```(?:json)?\\s*|\\s*```$", "");
            return mapper.readTree(text);
        } catch (Exception e) {
            throw new RuntimeException("Gemini call failed: " + e.getMessage(), e);
        }
    }
}
