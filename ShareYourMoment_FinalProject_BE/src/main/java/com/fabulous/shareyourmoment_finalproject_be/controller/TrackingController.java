package com.fabulous.shareyourmoment_finalproject_be.controller;

import com.fabulous.shareyourmoment_finalproject_be.service.TrackingService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("api/tracking")
@RequiredArgsConstructor
public class TrackingController {
    private final TrackingService trackingService;

    @PostMapping("/visit")
    public ResponseEntity<Void> recordVisit(HttpServletRequest request) {
        // Vì request đi qua Gateway (Cổng 8080) rồi mới vào Core (Cổng 8081),
        // IP gốc của người dùng sẽ bị Gateway giấu vào Header "X-Forwarded-For".
        String ip = request.getHeader("X-Forwarded-For");

        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr(); // Backup nếu không có header
        } else {
            ip = ip.split(",")[0]; // Trong trường hợp đi qua nhiều Proxy, lấy IP đầu tiên
        }

        trackingService.recordVisit(ip);
        return ResponseEntity.ok().build();
    }
}
