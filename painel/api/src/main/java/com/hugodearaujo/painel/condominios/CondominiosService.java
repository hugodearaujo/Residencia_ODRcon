package com.hugodearaujo.painel.condominios;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Auditoria;
import com.hugodearaujo.painel.comum.Ids;
import com.hugodearaujo.painel.comum.Telefones;
import com.hugodearaujo.painel.moradores.UnidadesService;
import com.hugodearaujo.painel.predio.PredioService;

/** Dados cadastrais do condomínio (public.condominios) e o cadastro de condomínio novo pela ODRCon. */
@Service
public class CondominiosService {

    public record CondominioDados(UUID id, String nome, String cnpj, String endereco, String rua, String numero,
                                  String bairro, String cidade, String estado, String cep, String telefone,
                                  String email, String responsavel, OffsetDateTime criadoEm, boolean demo) {
    }

    /** Campos do PUT; nome e cnpj só valem na área da ODRCon. */
    public record Dados(String nome, String cnpj, String endereco, String rua, String numero, String bairro,
                        String cidade, String estado, String cep, String telefone, String email, String responsavel) {
    }

    /** numeros (CASAS, opcional): um por casa, na ordem; vazio fica com a posição (1..N). */
    public record GeradorUnidades(String modo, List<String> blocos, Integer andares, Integer unidadesPorAndar,
                                  Integer quantidade, List<String> nomes, List<String> numeros) {
    }

    record UnidadeNova(String nome, String tipo) {
    }

    static final Set<String> UFS = Set.of("AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
            "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO");
    private static final Pattern BLOCO = Pattern.compile("^[A-Za-z0-9]{1,3}$");
    private static final Pattern NUMERO_CASA = Pattern.compile("^\\d{1,4}[A-Za-z]?$");
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    static final int MAX_UNIDADES = 5000;
    /** Limites da tela de cadastro: blocos de A a Z; casas, um condomínio horizontal grande. */
    static final int MAX_BLOCOS = 26;
    static final int MAX_CASAS = 300;

    private final JdbcClient jdbc;
    private final JdbcTemplate jdbcTemplate;
    private final Auditoria auditoria;

    public CondominiosService(JdbcClient jdbc, JdbcTemplate jdbcTemplate, Auditoria auditoria) {
        this.jdbc = jdbc;
        this.jdbcTemplate = jdbcTemplate;
        this.auditoria = auditoria;
    }

    public CondominioDados dados(UUID id) {
        return jdbc.sql("""
                select id, nome, cnpj, endereco, rua, numero, bairro, cidade, estado, cep, telefone, email,
                       responsavel, created_at
                  from public.condominios where id = :id
                """).param("id", id)
                .query((rs, n) -> new CondominioDados(rs.getObject("id", UUID.class), rs.getString("nome"),
                        rs.getString("cnpj"), rs.getString("endereco"), rs.getString("rua"), rs.getString("numero"),
                        rs.getString("bairro"), rs.getString("cidade"), rs.getString("estado"), rs.getString("cep"),
                        Telefones.exibir(rs.getString("telefone")), rs.getString("email"), rs.getString("responsavel"),
                        rs.getObject("created_at", OffsetDateTime.class), Ids.demo(rs.getObject("id", UUID.class))))
                .optional().orElseThrow(() -> ApiException.naoEncontrado("Condomínio"));
    }

    /** @param comNomeECnpj true na área da ODRCon (só ela altera nome e CNPJ). */
    @Transactional
    public CondominioDados salvar(UUID id, UUID autor, Dados d, boolean comNomeECnpj) {
        String telefoneAtual = jdbc.sql("select telefone from public.condominios where id = :id").param("id", id)
                .query(String.class).optional().orElseThrow(() -> ApiException.naoEncontrado("Condomínio"));
        Dados v = validar(d, comNomeECnpj, telefoneAtual);
        if (comNomeECnpj) {
            exigirCnpjLivre(v.cnpj(), id);
        }
        auditoria.como(autor);
        jdbc.sql("""
                update public.condominios
                   set endereco = :endereco, rua = :rua, numero = :numero, bairro = :bairro, cidade = :cidade,
                       estado = :estado, cep = :cep, telefone = :telefone, email = :email, responsavel = :responsavel,
                       updated_at = now()
                       %s
                 where id = :id
                """.formatted(comNomeECnpj ? ", nome = :nome, cnpj = :cnpj" : ""))
                .params(parametros(v)).param("id", id).update();
        return dados(id);
    }

    /** Condomínio novo com as unidades geradas, numa transação. */
    @Transactional
    public CondominioDados cadastrar(UUID autor, Dados d, GeradorUnidades gerador) {
        Dados v = validar(d, true, null);
        List<UnidadeNova> unidades = gerar(gerador);
        exigirCnpjLivre(v.cnpj(), null);
        auditoria.como(autor);
        UUID id = jdbc.sql("""
                insert into public.condominios
                  (nome, cnpj, endereco, rua, numero, bairro, cidade, estado, cep, telefone, email, responsavel)
                values (:nome, :cnpj, :endereco, :rua, :numero, :bairro, :cidade, :estado, :cep, :telefone, :email,
                        :responsavel)
                returning id
                """).params(parametros(v)).query(UUID.class).single();
        if (!unidades.isEmpty()) {
            jdbcTemplate.batchUpdate("""
                    insert into public.unidades (condominio_id, nome_numero, tipo, ativo)
                    values (?, ?, cast(? as public.unidade_tipo), true)
                    """, unidades, 500, (ps, u) -> {
                ps.setObject(1, id);
                ps.setString(2, u.nome());
                ps.setString(3, u.tipo());
            });
        }
        return dados(id);
    }

    // ---------- gerador de unidades ----------

    /**
     * TORRES: "101".."{andares}{nn}" (com bloco: "A-101"); CASAS: "Casa 1".."Casa N" ou "Casa {numero}";
     * LISTA: os nomes dados.
     */
    static List<UnidadeNova> gerar(GeradorUnidades g) {
        if (g == null || g.modo() == null) {
            return List.of();
        }
        List<UnidadeNova> lista = new ArrayList<>();
        switch (g.modo().trim().toUpperCase(Locale.ROOT)) {
            case "TORRES" -> {
                Set<String> blocos = new LinkedHashSet<>();
                for (String b : g.blocos() == null ? List.<String>of() : g.blocos()) {
                    if (b == null || b.isBlank()) {
                        continue;
                    }
                    if (!BLOCO.matcher(b.trim()).matches()) {
                        throw ApiException.invalido("unidades.blocos",
                                "Use até 3 letras ou números no nome do bloco (ex.: A, B, 1).");
                    }
                    String nome = b.trim().toUpperCase(Locale.ROOT);
                    if (!blocos.add(nome)) {
                        throw ApiException.invalido("unidades.blocos", "Há dois blocos com o nome " + nome + ".");
                    }
                }
                if (blocos.size() > MAX_BLOCOS) {
                    throw ApiException.invalido("unidades.blocos", "No máximo " + MAX_BLOCOS + " blocos.");
                }
                int andares = faixa(g.andares(), 1, 99, "unidades.andares", "Informe de 1 a 99 andares.");
                int porAndar = faixa(g.unidadesPorAndar(), 1, 99, "unidades.unidadesPorAndar",
                        "Informe de 1 a 99 unidades por andar.");
                if ((long) Math.max(1, blocos.size()) * andares * porAndar > MAX_UNIDADES) {
                    throw ApiException.invalido("unidades", "No máximo " + MAX_UNIDADES + " unidades por condomínio.");
                }
                List<String> nomesBlocos = blocos.isEmpty() ? java.util.Collections.singletonList(null) : List.copyOf(blocos);
                for (String bloco : nomesBlocos) {
                    for (int a = 1; a <= andares; a++) {
                        for (int u = 1; u <= porAndar; u++) {
                            String base = a + "%02d".formatted(u);
                            lista.add(new UnidadeNova(bloco == null ? base : bloco + "-" + base, "Apartamento"));
                        }
                    }
                }
            }
            case "CASAS" -> {
                int n = faixa(g.quantidade(), 1, MAX_CASAS, "unidades.quantidade",
                        "Informe de 1 a " + MAX_CASAS + " casas.");
                List<String> numeros = g.numeros();
                if (numeros != null && numeros.size() != n) {
                    throw ApiException.invalido("unidades.numeros", "Informe um número para cada casa.");
                }
                Set<String> vistos = new LinkedHashSet<>();
                for (int i = 0; i < n; i++) {
                    String digitado = numeros == null || numeros.get(i) == null ? "" : numeros.get(i).trim();
                    String numero = digitado.isEmpty() ? String.valueOf(i + 1) : digitado.toUpperCase(Locale.ROOT);
                    if (!NUMERO_CASA.matcher(numero).matches()) {
                        throw ApiException.invalido("unidades.numeros",
                                "Use o número da casa, com uma letra no fim se precisar (ex.: 12 ou 12A).");
                    }
                    if (!vistos.add(numero)) {
                        throw ApiException.invalido("unidades.numeros", "O número " + numero + " aparece em duas casas.");
                    }
                    lista.add(new UnidadeNova("Casa " + numero, "Casa"));
                }
            }
            case "LISTA" -> {
                Map<String, String> nomes = UnidadesService.normalizar(g.nomes());
                if (nomes.size() > MAX_UNIDADES) {
                    throw ApiException.invalido("unidades", "No máximo " + MAX_UNIDADES + " unidades por condomínio.");
                }
                for (String nome : nomes.values()) {
                    lista.add(new UnidadeNova(nome, tipoPeloNome(nome)));
                }
            }
            default -> throw ApiException.invalido("unidades.modo", "Escolha como gerar as unidades: TORRES, CASAS ou LISTA.");
        }
        return lista;
    }

    static String tipoPeloNome(String nome) {
        if (PredioService.CASA.matcher(nome.trim()).find()) {
            return "Casa";
        }
        return PredioService.APARTAMENTO.matcher(nome.trim()).matches() ? "Apartamento" : "Outro";
    }

    private static int faixa(Integer v, int min, int max, String campo, String mensagem) {
        if (v == null || v < min || v > max) {
            throw ApiException.invalido(campo, mensagem);
        }
        return v;
    }

    // ---------- validação dos dados ----------

    /** @param telefoneAtual o gravado: se o número não mudou, fica como está (ver Telefones.mascaraOuAtual). */
    static Dados validar(Dados d, boolean comNomeECnpj, String telefoneAtual) {
        if (d == null) {
            throw ApiException.invalido("dados", "Informe os dados do condomínio.");
        }
        Map<String, String> erros = new java.util.LinkedHashMap<>();
        String nome = null;
        String cnpj = null;
        if (comNomeECnpj) {
            nome = texto(d.nome());
            if (nome == null || nome.length() < 3 || nome.length() > 200) {
                erros.put("nome", "Informe o nome do condomínio (de 3 a 200 caracteres).");
            }
            String c = texto(d.cnpj());
            if (c != null) {
                cnpj = Cnpj.formatar(c);
                if (cnpj == null) {
                    erros.put("cnpj", "CNPJ inválido. Confira os números.");
                }
            }
        }
        String endereco = texto(d.endereco());
        if (endereco == null || endereco.length() < 3 || endereco.length() > 300) {
            erros.put("endereco", "Informe o endereço.");
        }
        String telefone = Telefones.mascaraOuAtual(d.telefone(), telefoneAtual);
        if (telefone == null) {
            erros.put("telefone", Telefones.MENSAGEM_INVALIDO);
        }
        String responsavel = texto(d.responsavel());
        if (responsavel == null || responsavel.length() < 2 || responsavel.length() > 120) {
            erros.put("responsavel", "Informe o responsável (de 2 a 120 caracteres).");
        }
        String estado = texto(d.estado());
        if (estado != null) {
            estado = estado.toUpperCase(Locale.ROOT);
            if (!UFS.contains(estado)) {
                erros.put("estado", "Use a sigla do estado, por exemplo SE.");
            }
        }
        String cep = texto(d.cep());
        if (cep != null) {
            String dig = Telefones.digitos(cep);
            if (dig.length() != 8) {
                erros.put("cep", "O CEP tem 8 números.");
            } else {
                cep = dig.substring(0, 5) + "-" + dig.substring(5);
            }
        }
        String email = texto(d.email());
        if (email != null && (email.length() > 200 || !EMAIL.matcher(email).matches())) {
            erros.put("email", "E-mail inválido.");
        }
        String rua = limite(d.rua(), 200, "rua", erros);
        String numero = limite(d.numero(), 20, "numero", erros);
        String bairro = limite(d.bairro(), 120, "bairro", erros);
        String cidade = limite(d.cidade(), 120, "cidade", erros);
        if (!erros.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Confira os campos destacados.", erros);
        }
        return new Dados(nome, cnpj, endereco, rua, numero, bairro, cidade, estado, cep, telefone, email, responsavel);
    }

    private void exigirCnpjLivre(String cnpj, UUID exceto) {
        if (cnpj == null) {
            return;
        }
        boolean usado = jdbc.sql("""
                select exists (select 1 from public.condominios
                                where upper(regexp_replace(coalesce(cnpj, ''), '[^0-9A-Za-z]', '', 'g')) = :c
                                  and (cast(:exceto as uuid) is null or id <> cast(:exceto as uuid)))
                """).param("c", cnpj.replaceAll("[^0-9A-Z]", "")).param("exceto", exceto == null ? null : exceto.toString())
                .query(Boolean.class).single();
        if (usado) {
            throw new ApiException(HttpStatus.CONFLICT, "Já existe um condomínio com esse CNPJ.",
                    Map.of("cnpj", "Já cadastrado."));
        }
    }

    private static Map<String, Object> parametros(Dados v) {
        Map<String, Object> p = new java.util.HashMap<>();
        p.put("nome", v.nome());
        p.put("cnpj", v.cnpj());
        p.put("endereco", v.endereco());
        p.put("rua", v.rua());
        p.put("numero", v.numero());
        p.put("bairro", v.bairro());
        p.put("cidade", v.cidade());
        p.put("estado", v.estado());
        p.put("cep", v.cep());
        p.put("telefone", v.telefone());
        p.put("email", v.email());
        p.put("responsavel", v.responsavel());
        return p;
    }

    private static String texto(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim().replaceAll("\\s+", " ");
        return t.isEmpty() ? null : t;
    }

    private static String limite(String s, int max, String campo, Map<String, String> erros) {
        String t = texto(s);
        if (t != null && t.length() > max) {
            erros.put(campo, "Use até " + max + " caracteres.");
        }
        return t;
    }

    /** CNPJ numérico ou alfanumérico (Receita, 2026): 12 caracteres + 2 dígitos verificadores. */
    static final class Cnpj {
        private Cnpj() {
        }

        static String formatar(String cnpj) {
            String c = cnpj.toUpperCase(Locale.ROOT).replaceAll("[.\\-/\\s]", "");
            if (!c.matches("^[0-9A-Z]{12}[0-9]{2}$") || c.chars().distinct().count() == 1) {
                return null;
            }
            if (dv(c.substring(0, 12)) != c.charAt(12) - '0' || dv(c.substring(0, 13)) != c.charAt(13) - '0') {
                return null;
            }
            return c.substring(0, 2) + "." + c.substring(2, 5) + "." + c.substring(5, 8) + "/" + c.substring(8, 12)
                    + "-" + c.substring(12);
        }

        private static int dv(String base) {
            int soma = 0;
            int peso = 2;
            for (int i = base.length() - 1; i >= 0; i--) {
                soma += (base.charAt(i) - '0') * peso;
                peso = peso == 9 ? 2 : peso + 1;
            }
            int resto = soma % 11;
            return resto < 2 ? 0 : 11 - resto;
        }
    }
}
