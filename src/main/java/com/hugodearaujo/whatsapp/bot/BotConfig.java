package com.hugodearaujo.whatsapp.bot;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class BotConfig {

    /** Processamento fora da requisição do webhook: a Meta recebe o 200 na hora. */
    @Bean(destroyMethod = "close")
    public ExecutorService botExecutor() {
        return Executors.newVirtualThreadPerTaskExecutor();
    }
}
