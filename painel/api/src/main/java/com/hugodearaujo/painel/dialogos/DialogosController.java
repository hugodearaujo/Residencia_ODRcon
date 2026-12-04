package com.hugodearaujo.painel.dialogos;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hugodearaujo.painel.auth.Contas;
import com.hugodearaujo.painel.auth.UsuarioLogado;
import com.hugodearaujo.painel.comum.AcessoCondominio;
import com.hugodearaujo.painel.comum.ApiException;
import com.hugodearaujo.painel.comum.Pagina;
import com.hugodearaujo.painel.dialogos.Dialogos.DialogoDetalhe;
import com.hugodearaujo.painel.dialogos.Dialogos.DialogoLinha;
import com.hugodearaujo.painel.dialogos.Dialogos.ItemComVoce;

@RestController
@RequestMapping("/api/sindico/condominios/{cid}")
public class DialogosController {

    static final Pattern MES = Pattern.compile("^\\d{4}-(0[1-9]|1[0-2])$");

    private final DialogosService dialogos;
    private final AcessoCondominio acesso;
    private final Contas contas;

    public DialogosController(DialogosService dialogos, AcessoCondominio acesso, Contas contas) {
        this.dialogos = dialogos;
        this.acesso = acesso;
        this.contas = contas;
    }

    /** Mais recentes primeiro. estado aceita vários separados por vírgula; mes = aberto ou encerrado no mês. */
    @GetMapping("/dialogos")
    public Pagina<DialogoLinha> lista(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                      @RequestParam(required = false) String estado,
                                      @RequestParam(required = false) String tipo,
                                      @RequestParam(required = false) String mes,
                                      @RequestParam(required = false) String unidade,
                                      @RequestParam(defaultValue = "1") int pagina,
                                      @RequestParam(defaultValue = "20") int tamanho) {
        acesso.exigirSindico(eu.id(), cid);
        if (pagina < 1) {
            throw ApiException.invalido("pagina", "A página começa em 1.");
        }
        if (tamanho < 1 || tamanho > 100) {
            throw ApiException.invalido("tamanho", "O tamanho vai de 1 a 100.");
        }
        String t = vazio(tipo) ? null : tipo.trim().toUpperCase(Locale.ROOT);
        if (t != null && !t.equals("VIZINHO") && !t.equals("SINDICO")) {
            throw ApiException.invalido("tipo", "Tipo inválido: use VIZINHO ou SINDICO.");
        }
        String m = vazio(mes) ? null : mes.trim();
        if (m != null && !MES.matcher(m).matches()) {
            throw ApiException.invalido("mes", "Use o mês no formato AAAA-MM.");
        }
        var filtro = new CasosRepository.Filtro(estados(estado), t, m, vazio(unidade) ? null : unidade.trim());
        return dialogos.listar(cid, eu.id(), filtro, pagina, tamanho, contas.visitaAnterior(eu.id(), eu.area()));
    }

    @GetMapping("/dialogos/{id}")
    public DialogoDetalhe detalhe(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid,
                                  @PathVariable UUID id) {
        acesso.exigirSindico(eu.id(), cid);
        return dialogos.detalhe(cid, id, eu.id(), contas.visitaAnterior(eu.id(), eu.area()));
    }

    @GetMapping("/com-voce")
    public List<ItemComVoce> comVoce(@AuthenticationPrincipal UsuarioLogado eu, @PathVariable UUID cid) {
        acesso.exigirSindico(eu.id(), cid);
        return dialogos.comVoce(cid, eu.id());
    }

    private static List<Estado> estados(String estado) {
        if (vazio(estado)) {
            return List.of();
        }
        List<Estado> lista = new ArrayList<>();
        for (String e : estado.split(",")) {
            if (e.isBlank()) {
                continue;
            }
            try {
                lista.add(Estado.valueOf(e.trim().toUpperCase(Locale.ROOT)));
            } catch (IllegalArgumentException x) {
                throw ApiException.invalido("estado", "Situação desconhecida: " + e.trim() + ".");
            }
        }
        return lista;
    }

    private static boolean vazio(String s) {
        return s == null || s.isBlank();
    }
}
