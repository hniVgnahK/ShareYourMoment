package com.fabulous.shareyourmoment_finalproject_be.entity;

import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "pin_tags")
public class PinTag {
    @EmbeddedId
    private PinTagId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("pinId")
    @JoinColumn(name = "pin_id")
    private Pin pin;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("tagId")
    @JoinColumn(name = "tag_id")
    private Tag tag;

    @Column(name = "confidence_score")
    private Float confidenceScore;
}
