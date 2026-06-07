package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.BoardCollaborator;
import com.fabulous.shareyourmoment_finalproject_be.entity.enums.CollaboratorStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BoardCollaboratorRepository extends JpaRepository<BoardCollaborator, Long> {
    Optional<BoardCollaborator> findByBoardIdAndUserId(Long boardId, Long userId);
    List<BoardCollaborator> findByUserIdAndStatus(Long user_id, CollaboratorStatus status);
}
