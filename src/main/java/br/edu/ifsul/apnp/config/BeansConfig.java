package br.edu.ifsul.apnp.config;

import br.edu.ifsul.apnp.ApnpApplication;
import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class BeansConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Relógio injetável: os testes substituem para controlar o "agora". */
    @Bean
    Clock clock() {
        return Clock.system(ZoneId.of(ApnpApplication.FUSO));
    }
}
