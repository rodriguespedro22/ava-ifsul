package br.edu.ifsul.apnp.util;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/** Formatação de datas no estilo do Moodle em português. */
public final class Datas {

    public static final Locale PT_BR = Locale.forLanguageTag("pt-BR");
    private static final DateTimeFormatter CURTA = DateTimeFormatter.ofPattern("d MMM yyyy, HH:mm", PT_BR);

    private Datas() {
    }

    public static String curta(LocalDateTime data) {
        return data == null ? "" : CURTA.format(data).replace(".", "");
    }

    /** Duração no estilo do Moodle, com as duas maiores unidades: "5 dias 3 horas", "2 horas 10 minutos". */
    public static String duracao(Duration d) {
        long minutosTotais = Math.abs(d.toMinutes());
        long dias = minutosTotais / (60 * 24);
        long horas = (minutosTotais / 60) % 24;
        long minutos = minutosTotais % 60;
        List<String> partes = new ArrayList<>();
        if (dias > 0) {
            partes.add(dias + (dias == 1 ? " dia" : " dias"));
        }
        if (horas > 0) {
            partes.add(horas + (horas == 1 ? " hora" : " horas"));
        }
        if (minutos > 0 && dias == 0) {
            partes.add(minutos + (minutos == 1 ? " minuto" : " minutos"));
        }
        if (partes.isEmpty()) {
            return "menos de 1 minuto";
        }
        return String.join(" ", partes.subList(0, Math.min(2, partes.size())));
    }
}
