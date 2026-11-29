package com.treeprune.system;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

/** Reports whether the CV service is reachable and what model (if any) it has loaded. */
@RestController
public class SystemController {
    private final RestClient cv;

    public SystemController(@Value("${treeprune.cv.base-url}") String cvBaseUrl) {
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(Duration.ofSeconds(2));
        f.setReadTimeout(Duration.ofSeconds(3));
        this.cv = RestClient.builder().baseUrl(cvBaseUrl).requestFactory(f).build();
    }

    @GetMapping("/api/system/status")
    public Map<String, Object> status() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("backend", "UP");
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> health = cv.get().uri("/health").retrieve().body(Map.class);
            out.put("cvService", health);
        } catch (Exception e) {
            out.put("cvService", Map.of("status", "UNREACHABLE"));
        }
        return out;
    }
}
