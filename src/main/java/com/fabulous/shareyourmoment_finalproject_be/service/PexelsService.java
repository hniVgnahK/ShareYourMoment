package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.response.PexelsResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PexelsService {
    @Value("${app.pexels.api-key}")
    private String apiKey;
    private final RestTemplate restTemplate = new RestTemplate();
    public List<PexelsResponse.PexelsPhoto> fetchCuratedPhotos() {
        // Cấu hình URL lấy 20 ảnh chủ đề "art" và "wallpaper" đẹp mắt
        String url = "https://api.pexels.com/v1/search?query=art&per_page=20";

        try {
            // Thiết lập Header chứa API Key theo đúng quy định của Pexels
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", apiKey);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            // Gọi API
            ResponseEntity<PexelsResponse> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, PexelsResponse.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                return response.getBody().getPhotos();
            }
        } catch (Exception e) {
            System.err.println("Lỗi khi gọi Pexels API: " + e.getMessage());
        }
        return Collections.emptyList();
    }
}
