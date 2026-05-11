package com.fabulous.shareyourmoment_finalproject_be.entity;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Builder
@Table(name = "reports")
public class Report extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reporter_id",  nullable = false)
    private User reporter;

    @Column(name = "target_type", length = 10)
    private String targetType;

    @Column(name = "target_id")
    private Long targetId;

    @Column(length = 200)
    private String reason;

    @Column(length = 10)
    private String priority;

    @Column(length = 10)
    private String status;
}
