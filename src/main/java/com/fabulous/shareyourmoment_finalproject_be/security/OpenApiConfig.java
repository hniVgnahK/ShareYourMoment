package com.fabulous.shareyourmoment_finalproject_be.security;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeIn;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "Share Your Moments API",
                version = "1.0",
                description = "Tài liệu API cho dự án mạng xã hội hình ảnh (Share your moments)",
                contact = @Contact(name = "Fabulous Dev", email = "dev@gmail.com")
        ),
        // Áp dụng bảo mật cục bộ cho tất cả API (trừ những cái permitAll)
        security = {@SecurityRequirement(name = "bearerAuth")}
)
@SecurityScheme(
        name = "bearerAuth",
        description = "Nhập Token JWT vào đây (Không cần gõ chữ Bearer)",
        scheme = "bearer",
        type = SecuritySchemeType.HTTP,
        bearerFormat = "JWT",
        in = SecuritySchemeIn.HEADER
)
public class OpenApiConfig {
}
