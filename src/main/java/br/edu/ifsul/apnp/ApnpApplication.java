package br.edu.ifsul.apnp;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ApnpApplication {

    public static final String FUSO = "America/Sao_Paulo";

    public static void main(String[] args) {
        TimeZone.setDefault(TimeZone.getTimeZone(FUSO));
        SpringApplication.run(ApnpApplication.class, args);
    }
}
