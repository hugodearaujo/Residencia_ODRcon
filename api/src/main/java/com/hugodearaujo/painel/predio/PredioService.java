package com.hugodearaujo.painel.predio;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.simple.JdbcClient;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.stereotype.Service;

import com.hugodearaujo.painel.comum.EstadoSql;

/**
 * A fachada do condomínio: lê o nome de cada unidade (regras do contrato, "Unidades na fachada")
 * e junta moradores e diálogos em andamento por unidade.
 */
@Service
public class PredioService {

    /** [apto] [BLOCO -/ ] ANDAR FINAL: "101", "1203", "B-304", "Apto A 101". */
    public static final Pattern APARTAMENTO = Pattern.compile(
            "^(?:(?:apto?|apartamento)\\s*)?(?:([a-z0-9]{1,3})\\s*[-/ ]\\s*)?(\\d{1,2})(\\d{2})$", Pattern.CASE_INSENSITIVE);
    public static final Pattern CASA = Pattern.compile("^(casa|lote)\\s*(\\d+)", Pattern.CASE_INSENSITIVE);

    /** "final" é palavra reservada em Java: o componente chama fim e sai no JSON como "final". */
    public record UnidadePredio(String nome, String bloco, Integer andar, @JsonProperty("final") String fim,
                                boolean ativa, int moradores, int comWhatsapp, int dialogosAtivos, boolean comVoce) {
    }

    public record Andar(int numero, List<UnidadePredio> unidades) {
    }

    public record Bloco(String nome, List<String> finais, List<Andar> andares) {
    }

    public record Totais(int unidades, int comMorador, int comDialogoAtivo, int comVoce) {
    }

    public record Predio(String tipo, List<Bloco> blocos, List<UnidadePredio> casas, List<UnidadePredio> outras,
                         Totais totais) {
    }

    /** Como o nome de uma unidade foi lido. */
    record Leitura(String bloco, Integer andar, String fim, Integer casa) {
        static Leitura de(String nome, String tipo) {
            String n = nome == null ? "" : nome.trim();
            Matcher casa = CASA.matcher(n);
            if (casa.find()) {
                return new Leitura(null, null, null, numero(casa.group(2)));
            }
            Matcher apto = APARTAMENTO.matcher(n);
            if (!"Casa".equals(tipo) && apto.matches()) {
                String bloco = apto.group(1) == null ? null : apto.group(1).toUpperCase(Locale.ROOT);
                return new Leitura(bloco, Integer.parseInt(apto.group(2)), apto.group(3), null);
            }
            if ("Casa".equals(tipo)) {
                Matcher d = Pattern.compile("(\\d+)").matcher(n);
                return new Leitura(null, null, null, d.find() ? numero(d.group(1)) : Integer.MAX_VALUE);
            }
            return new Leitura(null, null, null, null);
        }

        boolean apartamento() {
            return andar != null;
        }

        boolean ehCasa() {
            return casa != null;
        }

        private static Integer numero(String s) {
            try {
                return Integer.parseInt(s);
            } catch (NumberFormatException e) {
                return Integer.MAX_VALUE;
            }
        }
    }

    private record Linha(String nome, String tipo, boolean ativa, int moradores, int comWhatsapp) {
    }

    private record Casos(int ativos, boolean comVoce) {
    }

    private final JdbcClient jdbc;

    public PredioService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * @param sindicoId na área do síndico, "com você" conta só os casos em que ele é o requerido; na
     *                  ODRCon (null), qualquer caso esperando o síndico.
     */
    public Predio predio(UUID cid, UUID sindicoId) {
        List<Linha> linhas = jdbc.sql("""
                select u.nome_numero, min(u.tipo::text) as tipo, bool_or(u.ativo) as ativa,
                       count(distinct cr.user_id) as moradores,
                       count(distinct cr.user_id) filter (
                         where length(regexp_replace(coalesce(p.phone, ''), '\\D', '', 'g')) >= 10) as com_whatsapp
                  from public.unidades u
                  left join public.condomino_residencias cr
                         on cr.condominio_id = u.condominio_id and cr.unidade = u.nome_numero
                  left join public.profiles p on p.user_id = cr.user_id
                 where u.condominio_id = :cid
                 group by u.nome_numero
                """).param("cid", cid)
                .query((rs, n) -> new Linha(rs.getString("nome_numero"), rs.getString("tipo"), rs.getBoolean("ativa"),
                        rs.getInt("moradores"), rs.getInt("com_whatsapp")))
                .list();
        Map<String, Casos> casos = casosPorUnidade(cid, sindicoId);
        return montar(linhas.stream().map(l -> {
            Casos c = casos.getOrDefault(l.nome(), new Casos(0, false));
            return new Entrada(l, Leitura.de(l.nome(), l.tipo()), c);
        }).toList());
    }

    private Map<String, Casos> casosPorUnidade(UUID cid, UUID sindicoId) {
        String doSindico = sindicoId == null ? "true" : "c.requerido_id = :eu";
        var consulta = jdbc.sql("""
                with casos as (
                  select r.id, r.unidade_requerida, r.requerido_id,
                         (select cr.unidade from public.condomino_residencias cr
                           where cr.user_id = r.requerente_id and cr.condominio_id = r.condominio_id
                           order by cr.created_at, cr.unidade limit 1) as unidade_requerente,
                         %s as estado
                    from public.requerimentos r
                   where r.condominio_id = :cid and r.tipo = 'mediacao' and r.status <> 'encerrado'
                ), partes as (
                  select id, unidade_requerida as unidade from casos where unidade_requerida is not null
                  union
                  select id, unidade_requerente from casos where unidade_requerente is not null
                )
                select p.unidade, count(distinct p.id) as ativos,
                       bool_or(c.unidade_requerida is null and c.unidade_requerente = p.unidade
                               and c.estado in ('AGUARDANDO_REQUERIDO_ACEITAR', 'AGUARDANDO_REQUERIDO_PROPOSTA')
                               and %s) as com_voce
                  from partes p join casos c on c.id = p.id
                 group by p.unidade
                """.formatted(EstadoSql.ESTADO, doSindico)).param("cid", cid);
        if (sindicoId != null) {
            consulta = consulta.param("eu", sindicoId);
        }
        Map<String, Casos> m = new HashMap<>();
        consulta.query((rs, n) -> m.put(rs.getString("unidade"), new Casos(rs.getInt("ativos"), rs.getBoolean("com_voce"))))
                .list();
        return m;
    }

    private record Entrada(Linha linha, Leitura leitura, Casos casos) {
        UnidadePredio unidade() {
            return new UnidadePredio(linha.nome(), leitura.bloco(), leitura.andar(), leitura.fim(), linha.ativa(),
                    linha.moradores(), linha.comWhatsapp(), casos.ativos(), casos.comVoce());
        }
    }

    static Predio montar(List<Entrada> entradas) {
        // blocos: null (sem bloco) primeiro, depois em ordem natural
        Map<String, List<Entrada>> porBloco = new TreeMap<>(Comparator.nullsFirst(PredioService::natural));
        List<UnidadePredio> casas = new ArrayList<>();
        List<Entrada> casasOrdem = new ArrayList<>();
        List<UnidadePredio> outras = new ArrayList<>();
        for (Entrada e : entradas) {
            if (e.leitura().apartamento()) {
                porBloco.computeIfAbsent(e.leitura().bloco(), k -> new ArrayList<>()).add(e);
            } else if (e.leitura().ehCasa()) {
                casasOrdem.add(e);
            } else {
                outras.add(e.unidade());
            }
        }
        casasOrdem.sort(Comparator.comparing((Entrada e) -> e.leitura().casa())
                .thenComparing(e -> e.linha().nome(), PredioService::natural));
        casasOrdem.forEach(e -> casas.add(e.unidade()));

        List<Bloco> blocos = new ArrayList<>();
        for (var b : porBloco.entrySet()) {
            List<String> finais = b.getValue().stream().map(e -> e.leitura().fim()).distinct()
                    .sorted(Comparator.comparingInt(Integer::parseInt)).toList();
            int min = b.getValue().stream().mapToInt(e -> e.leitura().andar()).min().orElse(0);
            int max = b.getValue().stream().mapToInt(e -> e.leitura().andar()).max().orElse(0);
            Map<String, UnidadePredio> lugar = new LinkedHashMap<>();
            for (Entrada e : b.getValue().stream().sorted(Comparator.comparing(e -> e.linha().nome(),
                    PredioService::natural)).toList()) {
                String chave = e.leitura().andar() + "|" + e.leitura().fim();
                if (lugar.putIfAbsent(chave, e.unidade()) != null) {
                    outras.add(e.unidade()); // dois nomes no mesmo lugar ("101" e "Apto 101"): o segundo fica fora
                }
            }
            List<Andar> andares = new ArrayList<>();
            for (int a = max; a >= min; a--) {
                List<UnidadePredio> fila = new ArrayList<>();
                for (String f : finais) {
                    fila.add(lugar.get(a + "|" + f));
                }
                andares.add(new Andar(a, fila));
            }
            blocos.add(new Bloco(b.getKey(), finais, andares));
        }
        outras.sort(Comparator.comparing(UnidadePredio::nome, PredioService::natural));

        String tipo = !casas.isEmpty() && !blocos.isEmpty() ? "MISTO" : !casas.isEmpty() ? "CASAS" : "TORRES";
        List<UnidadePredio> todas = new ArrayList<>(entradas.stream().map(Entrada::unidade).toList());
        todas.removeIf(u -> !u.ativa());
        Totais totais = new Totais(todas.size(), (int) todas.stream().filter(u -> u.moradores() > 0).count(),
                (int) todas.stream().filter(u -> u.dialogosAtivos() > 0).count(),
                (int) todas.stream().filter(UnidadePredio::comVoce).count());
        return new Predio(tipo, blocos, casas, outras, totais);
    }

    /** Ordem natural: "2" antes de "10", "A-2" antes de "A-10". */
    public static int natural(String a, String b) {
        if (Objects.equals(a, b)) {
            return 0;
        }
        String[] pa = a.split("(?<=\\D)(?=\\d)|(?<=\\d)(?=\\D)");
        String[] pb = b.split("(?<=\\D)(?=\\d)|(?<=\\d)(?=\\D)");
        for (int i = 0; i < Math.min(pa.length, pb.length); i++) {
            int c;
            if (pa[i].matches("\\d+") && pb[i].matches("\\d+")) {
                c = new java.math.BigInteger(pa[i]).compareTo(new java.math.BigInteger(pb[i]));
            } else {
                c = pa[i].compareToIgnoreCase(pb[i]);
            }
            if (c != 0) {
                return c;
            }
        }
        int c = Integer.compare(pa.length, pb.length);
        return c != 0 ? c : a.compareTo(b);
    }
}
