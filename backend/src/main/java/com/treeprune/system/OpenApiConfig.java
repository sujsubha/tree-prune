package com.treeprune.system;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;

/** OpenAPI document at /v3/api-docs, Swagger UI at /swagger-ui.html. */
@Configuration
public class OpenApiConfig {
    @Bean
    public OpenAPI treePruneOpenApi() {
        return new OpenAPI().info(new Info()
                .title("TreePrune AI API")
                .version("0.2.0")
                .description("Tree records, photos, branch annotations, proposed cuts and pruning plans. "
                        + "Coordinates are normalised 0..1. Every cut is created PROPOSED; only an explicit "
                        + "review by a named user approves it. X-User-Name identifies the actor until auth lands."));
    }
}
