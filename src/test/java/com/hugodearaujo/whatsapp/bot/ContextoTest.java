package com.hugodearaujo.whatsapp.bot;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.hugodearaujo.whatsapp.odr.Morador;

class ContextoTest {

    private static final UUID CASA_A = UUID.randomUUID();
    private static final UUID CASA_B = UUID.randomUUID();

    @Test
    @DisplayName("para responde no wa_id exatamente como veio")
    void para() {
        Contexto ctx = ctx(msg("texto", null), new Sessao(), List.of(morador(CASA_A, "101")));

        assertThat(ctx.para()).isEqualTo("5579988361716");
    }

    @Test
    @DisplayName("opcao devolve string vazia quando não houve toque")
    void opcao() {
        assertThat(ctx(msg("texto", null), new Sessao(), List.of()).opcao()).isEmpty();
        assertThat(ctx(msg(null, "MENU|NOVO"), new Sessao(), List.of()).opcao()).isEqualTo("MENU|NOVO");
    }

    @Test
    @DisplayName("com uma só residência, ativo já a seleciona")
    void ativoComUmaResidencia() {
        Sessao sessao = new Sessao();
        Morador unico = morador(CASA_A, "101");
        Contexto ctx = ctx(msg("oi", null), sessao, List.of(unico));

        assertThat(ctx.ativo()).isSameAs(unico);
        assertThat(sessao.residenciaAtiva()).isEqualTo(CASA_A);
    }

    @Test
    @DisplayName("com várias residências, ativo só responde depois da escolha")
    void ativoComVariasResidencias() {
        Sessao sessao = new Sessao();
        Morador a = morador(CASA_A, "101");
        Morador b = morador(CASA_B, "102");
        Contexto ctx = ctx(msg("oi", null), sessao, List.of(a, b));

        assertThat(ctx.ativo()).isNull();

        sessao.residenciaAtiva(CASA_B);
        assertThat(ctx.ativo()).isSameAs(b);

        sessao.residenciaAtiva(UUID.randomUUID());
        assertThat(ctx.ativo()).isNull();
    }

    @Test
    @DisplayName("ativar outra residência limpa o rascunho da anterior")
    void ativarOutraResidenciaLimpaRascunho() {
        Sessao sessao = new Sessao();
        sessao.residenciaAtiva(CASA_A);
        sessao.etapa(Etapa.CONFIRMANDO_RECLAMACAO);
        sessao.textoOriginal("barulho");
        Contexto ctx = ctx(msg("oi", null), sessao, List.of(morador(CASA_A, "101"), morador(CASA_B, "102")));

        ctx.ativar(morador(CASA_B, "102"));

        assertThat(sessao.residenciaAtiva()).isEqualTo(CASA_B);
        assertThat(sessao.etapa()).isEqualTo(Etapa.LIVRE);
        assertThat(sessao.textoOriginal()).isNull();
    }

    @Test
    @DisplayName("ativar a mesma residência não apaga o rascunho")
    void ativarMesmaResidenciaPreservaRascunho() {
        Sessao sessao = new Sessao();
        sessao.residenciaAtiva(CASA_A);
        sessao.etapa(Etapa.ESCREVENDO_RECLAMACAO);
        sessao.textoOriginal("barulho");
        Contexto ctx = ctx(msg("oi", null), sessao, List.of(morador(CASA_A, "101")));

        ctx.ativar(morador(CASA_A, "101"));

        assertThat(sessao.etapa()).isEqualTo(Etapa.ESCREVENDO_RECLAMACAO);
        assertThat(sessao.textoOriginal()).isEqualTo("barulho");
    }

    private static Contexto ctx(IncomingMessage msg, Sessao sessao, List<Morador> moradores) {
        return new Contexto(msg, sessao, moradores);
    }

    private static IncomingMessage msg(String texto, String opcaoId) {
        return new IncomingMessage("wamid.1", "5579988361716", "Ana", Instant.now(), "text", texto, opcaoId);
    }

    private static Morador morador(UUID residenciaId, String unidade) {
        return new Morador(residenciaId, UUID.randomUUID(), "Ana", "79999999999",
                UUID.randomUUID(), "Condomínio", unidade, "Apartamento");
    }
}
