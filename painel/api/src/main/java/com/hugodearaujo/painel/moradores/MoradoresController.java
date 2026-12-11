package com.hugodearaujo.painel.moradores;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;
import com.hugodearaujo.painel.comum.AcessoCondominio;
import com.hugodearaujo.painel.condominios.CondominioExiste;
import com.hugodearaujo.painel.moradores.MoradoresService.MoradorLinha;
import com.hugodearaujo.painel.moradores.UnidadesService.UnidadeLinha;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@RestController
public class MoradoresController {

    public record NovoMorador(
            @NotBlank(message = "Informe o nome.") @Size(max = 120, message = "Nome longo demais.") String nome,
            @NotBlank(message = "Escolha a unidade.") String unidade,
            @NotBlank(message = "Informe o telefone com DDD.") @Size(max = 30, message = "Telefone longo demais.") String telefone) {
    }

    public record MoradorEditado(
            @NotBlank(message = "Informe o nome.") @Size(max = 120, message = "Nome longo demais.") String nome,
            @Size(max = 30, message = "Telefone longo demais.") String telefone) {
    }

    public record NovaResidencia(@NotBlank(message = "Escolha a unidade.") String unidade) {
    }

    public record NovasUnidades(@NotEmpty(message = "Informe pelo menos uma unidade.") List<String> nomes,
                                @NotBlank(message = "Escolha o tipo.") String tipo) {
    }

    public record Ativacao(@NotNull(message = "Informe se a unidade fica ativa.") Boolean ativa) {
    }

    private static final String SINDICO = "/api/sindico/condominios/{cid}";
    private static final String ODRCON = "/api/odrcon/condominios/{cid}";

    private final MoradoresService moradores;
    private final UnidadesService unidades;
    private final AcessoCondominio acesso;
    private final CondominioExiste existe;

    public MoradoresController(MoradoresService moradores, UnidadesService unidades, AcessoCondominio acesso,
                               CondominioExiste existe) {
        this.moradores = moradores;
        this.unidades = unidades;
        this.acesso = acesso;
        this.existe = existe;
    }

    // ---------- moradores (síndico) ----------

    @GetMapping(SINDICO + "/moradores")
    public List<MoradorLinha> listar(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                     @RequestParam(required = false) String busca,
                                     @RequestParam(required = false) String unidade) {
        acesso.exigirSindico(eu.id(), cid);
        return moradores.listar(cid, busca, unidade);
    }

    @PostMapping(SINDICO + "/moradores")
    public ResponseEntity<MoradorLinha> criar(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                              @Valid @RequestBody NovoMorador pedido) {
        acesso.exigirSindico(eu.id(), cid);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(moradores.criar(cid, eu.id(), pedido.nome(), pedido.unidade(), pedido.telefone()));
    }

    @PutMapping(SINDICO + "/moradores/{userId}")
    public MoradorLinha editar(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                               @PathVariable UUID userId, @Valid @RequestBody MoradorEditado pedido) {
        acesso.exigirSindico(eu.id(), cid);
        return moradores.editar(cid, eu.id(), userId, pedido.nome(), pedido.telefone());
    }

    @PostMapping(SINDICO + "/moradores/{userId}/unidades")
    public MoradorLinha adicionarUnidade(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                         @PathVariable UUID userId, @Valid @RequestBody NovaResidencia pedido) {
        acesso.exigirSindico(eu.id(), cid);
        return moradores.adicionarUnidade(cid, eu.id(), userId, pedido.unidade());
    }

    @DeleteMapping(SINDICO + "/moradores/{userId}/unidades/{unidade}")
    public ResponseEntity<Void> removerUnidade(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                               @PathVariable UUID userId, @PathVariable String unidade) {
        acesso.exigirSindico(eu.id(), cid);
        moradores.removerUnidade(cid, eu.id(), userId, unidade);
        return ResponseEntity.noContent().build();
    }

    // ---------- unidades (síndico e ODRCon) ----------

    @GetMapping(SINDICO + "/unidades")
    public List<UnidadeLinha> unidadesDoSindico(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid) {
        acesso.exigirSindico(eu.id(), cid);
        return unidades.listar(cid);
    }

    @PostMapping(SINDICO + "/unidades")
    public ResponseEntity<List<UnidadeLinha>> criarUnidadesDoSindico(@AuthenticationPrincipal UsuarioLogado eu,
                                                                     @PathVariable UUID cid,
                                                                     @Valid @RequestBody NovasUnidades pedido) {
        acesso.exigirSindico(eu.id(), cid);
        return ResponseEntity.status(HttpStatus.CREATED).body(unidades.criar(cid, eu.id(), pedido.nomes(), pedido.tipo()));
    }

    @PatchMapping(SINDICO + "/unidades/{nome}")
    public ResponseEntity<Void> ativarDoSindico(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                                @PathVariable String nome, @Valid @RequestBody Ativacao pedido) {
        acesso.exigirSindico(eu.id(), cid);
        unidades.ativar(cid, eu.id(), nome, pedido.ativa());
        return ResponseEntity.noContent().build();
    }

    @GetMapping(ODRCON + "/unidades")
    public List<UnidadeLinha> unidadesDaOdrcon(@PathVariable UUID cid) {
        existe.exigir(cid);
        return unidades.listar(cid);
    }

    @PostMapping(ODRCON + "/unidades")
    public ResponseEntity<List<UnidadeLinha>> criarUnidadesDaOdrcon(@AuthenticationPrincipal UsuarioLogado eu,
                                                                    @PathVariable UUID cid,
                                                                    @Valid @RequestBody NovasUnidades pedido) {
        existe.exigir(cid);
        return ResponseEntity.status(HttpStatus.CREATED).body(unidades.criar(cid, eu.id(), pedido.nomes(), pedido.tipo()));
    }

    @PatchMapping(ODRCON + "/unidades/{nome}")
    public ResponseEntity<Void> ativarDaOdrcon(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                               @PathVariable String nome, @Valid @RequestBody Ativacao pedido) {
        existe.exigir(cid);
        unidades.ativar(cid, eu.id(), nome, pedido.ativa());
        return ResponseEntity.noContent().build();
    }
}
