package com.fabulous.shareyourmoment_finalproject_be.entity;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportReason;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportStatus;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.ReportTargetType;
import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Builder
@Table(name = "reports", indexes = {
        // Chỉ mục phức hợp giúp Mod tìm nhanh các báo cáo theo từng đối tượng
        @Index(name = "idx_target_type_id", columnList = "target_type, target_id"),
        // Chỉ mục giúp lọc nhanh các báo cáo đang PENDING
        @Index(name = "idx_status", columnList = "status")
})
public class Report extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reporter_id",  nullable = false)
    private User reporter;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_type", nullable = false, length = 20)
    private ReportTargetType targetType;

    @Column(name = "target_id")
    private Long targetId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ReportReason reason;

    @Column(length = 500)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReportStatus status;

    // Mod/Admin nào đã xử lý báo cáo này?
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by_id")
    private User resolvedBy;

    // Ghi chú của Mod khi xử lý
    @Column(name = "mod_note", length = 500)
    private String modNote;
}
