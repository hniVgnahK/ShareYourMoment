package com.fabulous.shareyourmoment_finalproject_be.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "board_pins")
public class BoardPin {
    @EmbeddedId
    private BoardPinId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("boardId")
    @JoinColumn(name = "board_id")
    private Board board;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("pinId")
    @JoinColumn(name = "pin_id")
    private Pin pin;

    @CreationTimestamp
    @Column(name = "save_at", updatable = false)
    private LocalDateTime saveAt;
}
