package com.hugodearaujo.painel.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * 5 falhas de login por e-mail + IP em 15 minutos bloqueiam novas tentativas até a mais antiga expirar.
 * Outras contagens (pedidos de "esqueci a senha") criam a sua com outro máximo e outra janela.
 */
@Component
public class LimiteDeTentativas {

    static final int MAXIMO = 5;
    static final Duration JANELA = Duration.ofMinutes(15);

    private final Map<String, Deque<Instant>> falhas = new ConcurrentHashMap<>();
    private final Clock relogio;
    private final int maximo;
    private final Duration janela;

    public LimiteDeTentativas() {
        this(Clock.systemUTC());
    }

    LimiteDeTentativas(Clock relogio) {
        this(relogio, MAXIMO, JANELA);
    }

    LimiteDeTentativas(Clock relogio, int maximo, Duration janela) {
        this.relogio = relogio;
        this.maximo = maximo;
        this.janela = janela;
    }

    /** Uma contagem à parte: até `maximo` registros em `janela`. */
    public static LimiteDeTentativas de(int maximo, Duration janela) {
        return new LimiteDeTentativas(Clock.systemUTC(), maximo, janela);
    }

    /** Segundos até poder tentar de novo, ou 0 se não está bloqueado. */
    public long bloqueadoPor(String email, String ip) {
        Deque<Instant> lista = falhas.get(chave(email, ip));
        if (lista == null) {
            return 0;
        }
        synchronized (lista) {
            Instant agora = relogio.instant();
            limpar(lista, agora);
            if (lista.size() < maximo) {
                return 0;
            }
            return Math.max(1, Duration.between(agora, lista.peekFirst().plus(janela)).toSeconds());
        }
    }

    public void falhou(String email, String ip) {
        Instant agora = relogio.instant();
        Deque<Instant> lista = falhas.computeIfAbsent(chave(email, ip), k -> new ArrayDeque<>());
        synchronized (lista) {
            limpar(lista, agora);
            lista.addLast(agora);
        }
        if (falhas.size() > 10_000) {
            falhas.values().removeIf(l -> {
                synchronized (l) {
                    limpar(l, agora);
                    return l.isEmpty();
                }
            });
        }
    }

    public void sucesso(String email, String ip) {
        falhas.remove(chave(email, ip));
    }

    private void limpar(Deque<Instant> lista, Instant agora) {
        Instant limite = agora.minus(janela);
        while (!lista.isEmpty() && !lista.peekFirst().isAfter(limite)) {
            lista.removeFirst();
        }
    }

    private static String chave(String email, String ip) {
        return (email == null ? "" : email.trim().toLowerCase()) + "|" + ip;
    }
}
