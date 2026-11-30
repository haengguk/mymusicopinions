package com.example.mymusicopinion.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(RankingProperties.class)
public class RankingConfig {
}
