package com.fabulous.shareyourmoment_finalproject_be.entity;

import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class BoardPinId implements Serializable {
    private Long boardId;
    private Long pinId;
}
