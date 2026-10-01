package com.fabulous.shareyourmoment_finalproject_be;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class ShareYourMomentFinalProjectBeApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShareYourMomentFinalProjectBeApplication.class, args);
    }

}
