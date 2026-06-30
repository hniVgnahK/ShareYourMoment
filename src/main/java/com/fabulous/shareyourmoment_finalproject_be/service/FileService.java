package com.fabulous.shareyourmoment_finalproject_be.service;

import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

public interface FileService {
    String uploadImage(MultipartFile file) throws IOException;
    // MỚI: Hàm xử lý chuỗi Base64
    String uploadBase64Image(String base64Image) throws java.io.IOException;
}
