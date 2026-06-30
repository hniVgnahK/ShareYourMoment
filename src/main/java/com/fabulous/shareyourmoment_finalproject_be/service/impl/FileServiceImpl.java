package com.fabulous.shareyourmoment_finalproject_be.service.impl;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.fabulous.shareyourmoment_finalproject_be.service.FileService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FileServiceImpl implements FileService {
    private final Cloudinary cloudinary;

    @Override
    public String uploadImage(MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new IOException("File ảnh đang trống!");
        }
        // Tạo tên ngẫu nhiên (UUID) cho file để không bị trùng lặp trên Cloud
        String customFileName = UUID.randomUUID().toString();

        Map<String, Object> uploadParam = ObjectUtils.asMap(
                "public_id", customFileName,
                "resource_type", "auto" // Tự động nhận diện đuôi file (JPG, PNG,...)
        );

        var uploadResult = cloudinary.uploader().upload(file.getBytes(), uploadParam);
        return uploadResult.get("secure_url").toString();
    }

    // MỚI: Xử lý upload từ chuỗi Base64 của Canvas
    @Override
    public String uploadBase64Image(String base64Image) throws IOException {
        if (base64Image == null || base64Image.isEmpty()) {
            throw new IOException("Dữ liệu ảnh Base64 đang trống!");
        }
        String customFileName = UUID.randomUUID().toString();
        Map<String, Object> uploadParam = ObjectUtils.asMap(
                "public_id", customFileName,
                "resource_type", "auto"
        );

        // Cloudinary cực kỳ thông minh, nó tự hiểu chuỗi có tiền tố "data:image/png;base64,..."
        var uploadResult = cloudinary.uploader().upload(base64Image, uploadParam);
        return uploadResult.get("secure_url").toString();
    }
}
