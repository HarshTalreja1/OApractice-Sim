package com.oa;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "${app.cors-origins}")
public class TestController {
    private final GeminiService gemini;
    private final String accessCode;

    public TestController(GeminiService gemini, @Value("${app.access-code}") String accessCode) {
        this.gemini = gemini;
        this.accessCode = accessCode;
    }

    record GenerateReq(String category) {}
    record EvalReq(JsonNode problem, String language, String code) {}

    private void check(String code) {
        if (!accessCode.isBlank() && !accessCode.equals(code))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong access code");
    }

    /** One prompt -> 50 MCQs with answers (or 3 DSA problems). Retries if the reply is incomplete. */
    @PostMapping("/generate")
    public JsonNode generate(@RequestBody GenerateReq req,
                             @RequestHeader(value = "X-Access-Code", required = false) String code) {
        check(code);
        String cat = req.category().toUpperCase();
        String key = cat.equals("DSA") ? "problems" : "questions";
        int expected = cat.equals("DSA") ? 3 : 50;
        String prompt = Prompts.generate(cat);
        for (int attempt = 1; attempt <= 3; attempt++) {
            try {
                JsonNode out = gemini.generateJson(prompt, 0.9, 0);
                if (out.path(key).size() == expected) return out;
            } catch (RuntimeException e) {
                if (attempt == 3) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, e.getMessage());
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini returned an incomplete test");
    }

    @PostMapping("/evaluate")
    public JsonNode evaluate(@RequestBody EvalReq req,
                             @RequestHeader(value = "X-Access-Code", required = false) String code) {
        check(code);
        try {
            return gemini.generateJson(Prompts.evaluate(req.problem(), req.language(), req.code()), 0.1, 2048);
        } catch (RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, e.getMessage());
        }
    }
}
