package com.letsagri.shared;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI letsAgriOpenAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("LetsAgri Platform API")
                .version("1.0.0")
                .description("Unified REST API for LetsAgri Web (Next.js 16) and Mobile (KMP + Compose Multiplatform)."))
            .components(new Components()
                .addSecuritySchemes("bearerAuth", new SecurityScheme()
                    .type(SecurityScheme.Type.HTTP)
                    .scheme("bearer")
                    .bearerFormat("JWT")));
    }
}
