package com.fabulous.shareyourmoment_finalproject_be.service;

import com.fabulous.shareyourmoment_finalproject_be.dto.VisionAnalysisResult;
import com.google.api.gax.core.FixedCredentialsProvider;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.cloud.vision.v1.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class VisionAIService {

    public VisionAnalysisResult analyzeImage(String imageUrl) {
        try {
            // 1. CHỦ ĐỘNG ĐỌC FILE CHÌA KHÓA TỪ THƯ MỤC RESOURCES
            // Lưu ý: Đảm bảo tên file của bạn chính xác là google-credentials.json
            ClassPathResource resource = new ClassPathResource("google-credentials.json");
            GoogleCredentials credentials = GoogleCredentials.fromStream(resource.getInputStream());

            // 2. NẠP CHÌA KHÓA VÀO CẤU HÌNH CỦA GOOGLE VISION
            ImageAnnotatorSettings settings = ImageAnnotatorSettings.newBuilder()
                    .setCredentialsProvider(FixedCredentialsProvider.create(credentials))
                    .build();

            // 3. KHỞI TẠO CLIENT VỚI CẤU HÌNH ĐÃ CÓ CHÌA KHÓA
            try (ImageAnnotatorClient visionClient = ImageAnnotatorClient.create(settings)) {

                ImageSource imgSource = ImageSource.newBuilder().setImageUri(imageUrl).build();
                Image img = Image.newBuilder().setSource(imgSource).build();

                Feature safeSearchFeature = Feature.newBuilder().setType(Feature.Type.SAFE_SEARCH_DETECTION).build();
                Feature labelFeature = Feature.newBuilder().setType(Feature.Type.LABEL_DETECTION).setMaxResults(5).build();

                AnnotateImageRequest request = AnnotateImageRequest.newBuilder()
                        .addFeatures(safeSearchFeature)
                        .addFeatures(labelFeature)
                        .setImage(img)
                        .build();

                List<AnnotateImageRequest> requests = new ArrayList<>();
                requests.add(request);

                BatchAnnotateImagesResponse response = visionClient.batchAnnotateImages(requests);
                AnnotateImageResponse res = response.getResponses(0);

                if (res.hasError()) {
                    throw new RuntimeException("Lỗi từ Google Vision API: " + res.getError().getMessage());
                }

                SafeSearchAnnotation safeSearch = res.getSafeSearchAnnotation();
                boolean isSafe = true;
                if (safeSearch.getAdult() == Likelihood.LIKELY || safeSearch.getAdult() == Likelihood.VERY_LIKELY ||
                        safeSearch.getViolence() == Likelihood.LIKELY || safeSearch.getViolence() == Likelihood.VERY_LIKELY) {
                    isSafe = false;
                }

                Map<String, Float> tags = new HashMap<>();
                for (EntityAnnotation annotation : res.getLabelAnnotationsList()) {
                    tags.put(annotation.getDescription().toLowerCase(), annotation.getScore());
                }

                return VisionAnalysisResult.builder()
                        .isSafe(isSafe)
                        .tags(tags)
                        .build();
            }
        } catch (IOException e) {
            throw new RuntimeException("Lỗi đọc file credentials hoặc kết nối Google: " + e.getMessage());
        }
    }
}