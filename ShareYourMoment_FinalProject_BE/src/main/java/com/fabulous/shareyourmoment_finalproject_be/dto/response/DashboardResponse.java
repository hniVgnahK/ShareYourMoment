package com.fabulous.shareyourmoment_finalproject_be.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DashboardResponse {
    private GrowthMetrics growth;
    private EngagementMetrics engagement;
    private SecurityMetrics security;
    private TrendMetrics trends;
    private TrafficMetrics traffic;

    @Data
    @Builder
    public static class TrafficMetrics {
        private long uniqueVisitorsToday;
        private long uniqueVisitors7Days;
        private long uniqueVisitorsThisMonth;
        private long uniqueVisitorsThisYear;

        private long totalVisitsToday;
        private long totalVisits7Days;
        private long totalVisitsThisMonth;
        private long totalVisitsThisYear;
    }

    @Data
    @Builder
    public static class GrowthMetrics {
        private long totalActiveUsers;
        private long newUsersThisMonth; // 30 ngày qua
    }

    @Data
    @Builder
    public static class EngagementMetrics {
        private long totalPins;
        private long totalComments;
    }

    @Data
    @Builder
    public static class SecurityMetrics {
        private long pendingReports;
        private long bannedUsers;
    }

    @Data
    @Builder
    public static class TrendMetrics {
        private List<TagStatistic> topTags7Days;
        private List<TagStatistic> topTags30Days;
        private List<TagStatistic> topTagsAllTime;
    }

    @Data
    @Builder
    public static class TagStatistic {
        private String tagName;
        private long usageCount;
    }
}
