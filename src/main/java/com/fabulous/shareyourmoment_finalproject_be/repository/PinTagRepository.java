package com.fabulous.shareyourmoment_finalproject_be.repository;

import com.fabulous.shareyourmoment_finalproject_be.entity.PinTag;
import com.fabulous.shareyourmoment_finalproject_be.entity.PinTagId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PinTagRepository extends JpaRepository<PinTag, Integer> {

}
