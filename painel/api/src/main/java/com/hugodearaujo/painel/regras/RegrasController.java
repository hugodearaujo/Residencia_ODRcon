package com.hugodearaujo.painel.regras;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.UsuarioLogado;
import com.hugodearaujo.painel.comum.AcessoCondominio;
import com.hugodearaujo.painel.condominios.CondominioExiste;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Regimento e estatuto (public.documentos), o texto que a SophIA usa como contexto. Publicar cria
 * uma versão nova ativa e desativa a anterior do mesmo tipo, na mesma transação.
 */
@RestController
public class RegrasController {

    public record Documento(UUID id, String tipo, String titulo, int versao, boolean ativo, LocalDate dataVigencia,
                            String conteudo, OffsetDateTime atualizadoEm) {
    }

    public record NovaVersao(
            @NotBlank(message = "Escolha o tipo: regimento ou estatuto.") String tipo,
            @NotBlank(message = "Informe o título.") @Size(max = 200, message = "Título longo demais (até 200 caracteres).") String titulo,
            @NotBlank(message = "O texto não pode ficar vazio.") @Size(max = 500_000, message = "Texto longo demais.") String conteudo,
            LocalDate dataVigencia) {
    }

    private final RegrasService regras;
    private final AcessoCondominio acesso;
    private final CondominioExiste existe;

    public RegrasController(RegrasService regras, AcessoCondominio acesso, CondominioExiste existe) {
        this.regras = regras;
        this.acesso = acesso;
        this.existe = existe;
    }

    // ---------- síndico ----------

    @GetMapping("/api/sindico/condominios/{cid}/regras")
    public List<Documento> ativasDoSindico(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid) {
        acesso.exigirSindico(eu.id(), cid);
        return regras.ativas(cid);
    }

    @GetMapping("/api/sindico/condominios/{cid}/regras/versoes")
    public List<Documento> versoesDoSindico(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                            @RequestParam(required = false) String tipo) {
        acesso.exigirSindico(eu.id(), cid);
        return regras.versoes(cid, RegrasService.tipo(tipo));
    }

    @PostMapping("/api/sindico/condominios/{cid}/regras")
    public ResponseEntity<Documento> publicarDoSindico(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                                       @Valid @RequestBody NovaVersao pedido) {
        acesso.exigirSindico(eu.id(), cid);
        return ResponseEntity.status(HttpStatus.CREATED).body(regras.publicar(cid, eu.id(), pedido));
    }

    // ---------- ODRCon ----------

    @GetMapping("/api/odrcon/condominios/{id}/regras")
    public List<Documento> ativasDaOdrcon(@PathVariable UUID id) {
        existe.exigir(id);
        return regras.ativas(id);
    }

    @GetMapping("/api/odrcon/condominios/{id}/regras/versoes")
    public List<Documento> versoesDaOdrcon(@PathVariable UUID id, @RequestParam(required = false) String tipo) {
        existe.exigir(id);
        return regras.versoes(id, RegrasService.tipo(tipo));
    }

    @PostMapping("/api/odrcon/condominios/{id}/regras")
    public ResponseEntity<Documento> publicarDaOdrcon(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID id,
                                                      @Valid @RequestBody NovaVersao pedido) {
        existe.exigir(id);
        return ResponseEntity.status(HttpStatus.CREATED).body(regras.publicar(id, eu.id(), pedido));
    }
}
