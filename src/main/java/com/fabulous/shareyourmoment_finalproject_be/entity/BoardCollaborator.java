package com.fabulous.shareyourmoment_finalproject_be.entity;

import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorRole;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorStatus;
import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "board_collaborators")
public class BoardCollaborator extends BaseEntity {
    @EmbeddedId
    private BoardCollaboratorId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("boardId")
    @JoinColumn(name = "board_id")
    private Board board;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("userId")
    @JoinColumn(name = "user_id")
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(length = 20, nullable = false)
    private CollaboratorRole role;

    @Enumerated(EnumType.STRING)
    @Column(length = 20, nullable = false)
    private CollaboratorStatus status;
}
