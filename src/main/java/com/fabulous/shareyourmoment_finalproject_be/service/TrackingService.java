package com.fabulous.shareyourmoment_finalproject_be.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;

@Service
@RequiredArgsConstructor
public class TrackingService {
    private final StringRedisTemplate redisTemplate;

    public void recordVisit(String ip) {
        // Lấy ngày hiện tại theo múi giờ VN
        String today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).toString();

        // 1. Đếm người dùng duy nhất (Unique Visitors) bằng HyperLogLog
        String uniqueKey = "unique_visitors:" + today;
        redisTemplate.opsForHyperLogLog().add(uniqueKey, ip);

        // 2. Đếm tổng lượt ghé thăm (Total Visits) bằng bộ đếm tăng dần (INCR)
        String totalKey = "total_visits:" + today;
        redisTemplate.opsForValue().increment(totalKey);
    }
}
