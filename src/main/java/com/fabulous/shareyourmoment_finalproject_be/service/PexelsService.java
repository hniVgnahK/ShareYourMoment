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
    // SỬA: Thêm tham số query và perPage để tái sử dụng nhiều lần
    public List<PexelsResponse.PexelsPhoto> searchPhotos(String query, int perPage) {
        String url = "https://api.pexels.com/v1/search?query=" + query + "&per_page=" + perPage;

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", apiKey);
            HttpEntity<String> entity = new HttpEntity<>(headers);

            ResponseEntity<PexelsResponse> response = restTemplate.exchange(
                    url, HttpMethod.GET, entity, PexelsResponse.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                return response.getBody().getPhotos();
            }
        } catch (Exception e) {
            System.err.println("Lỗi khi gọi Pexels API (" + query + "): " + e.getMessage());
        }
        return Collections.emptyList();
    }
}
