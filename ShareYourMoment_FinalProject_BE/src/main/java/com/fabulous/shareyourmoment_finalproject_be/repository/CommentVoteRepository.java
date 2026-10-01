package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.Comment;
import com.fabulous.shareyourmoment_finalproject_be.entity.CommentVote;
import com.fabulous.shareyourmoment_finalproject_be.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CommentVoteRepository extends JpaRepository<CommentVote, Long> {
    Optional<CommentVote> findByUserAndComment(User user, Comment comment);
    long countByCommentIdAndVoteType(Long commentId, String voteType);
}
