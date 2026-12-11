package com.hugodearaujo.whatsapp.mediacao;

/** Falas da SophIA, copiadas dos diálogos do portal da ODRcom (número da "Tela" entre colchetes). */
public final class Textos {

    private Textos() {
    }

    // [1] SophiaIntroDialog — a pergunta final vai nos botões
    public static final String INTRO = "Olá, eu sou a SophIA, a inteligência artificial criada para facilitar o "
            + "diálogo entre duas pessoas que estejam envolvidas em algum conflito ou tenham algum aspecto de "
            + "discordância. Meu papel aqui é atuar como uma facilitadora dessa conversa. Isso significa que vou "
            + "ajudar vocês a se escutarem melhor, a identificarem os pontos principais do desentendimento e, se "
            + "possível, a construírem juntos algum tipo de entendimento.\n\nDurante nosso encontro, utilizarei "
            + "técnicas de escuta ativa e perguntas estratégicas para organizar a conversa. Não estou aqui para "
            + "decidir quem está certo ou errado, nem para julgar comportamentos. Tampouco trago uma solução pronta "
            + "— toda proposta deverá surgir de vocês mesmos. O que ofereço é um espaço seguro, confidencial e "
            + "organizado, onde cada pessoa possa se expressar com respeito.\n\nPara isso, utilizarei técnicas de "
            + "comunicação não violenta, auxiliando vocês a usarem uma linguagem mais clara e respeitosa durante a "
            + "conversa. Estão de acordo que eu possa sugerir novas formas de redigir as mensagens, sempre que "
            + "necessário, para facilitar a compreensão e evitar mal-entendidos?";
    /** Termo de aceite (não existe no portal; rascunho para a ODRcom revisar). */
    public static final String TERMO = "📄 *Termo de uso da SophIA*\n\n"
            + "Para continuar, preciso que você concorde com o seguinte:\n\n"
            + "1. A SophIA é uma inteligência artificial que facilita o diálogo entre vizinhos. Ela não julga, não "
            + "decide quem está certo e não substitui o síndico, a administração ou as autoridades.\n"
            + "2. Suas mensagens serão reescritas pela IA de forma respeitosa antes de chegarem à outra parte, e você "
            + "sempre confirma o texto antes do envio.\n"
            + "3. O diálogo fica registrado na plataforma ODRCon. Se não houver acordo, você pode escolher levá-lo "
            + "ao síndico.\n"
            + "4. Seu nome, unidade e telefone são usados apenas para esta mediação, conforme a LGPD.\n"
            + "5. Situações graves, como crimes, violência ou risco à vida e à segurança, não são tratadas por aqui.\n"
            + "6. Você pode encerrar o diálogo a qualquer momento.\n\n"
            + "Você aceita esses termos?";
    public static final String SAIDA = "Uma pena, mas tudo bem. Sempre que quiser manter um diálogo respeitoso com "
            + "seus vizinhos estarei à sua disposição.";
    // [2]
    public static final String VIZINHO_OU_SINDICO = "Você quer dialogar com algum vizinho sobre esse seu incômodo "
            + "ou prefere direcionar a reclamação ao síndico?";
    // [3] [4] [5] [6]
    public static final String SELECIONE_UNIDADE = "Selecione a unidade do vizinho com quem você deseja dialogar:";
    public static final String CONTE_INCOMODO = "Conte qual o seu incômodo.";
    public static final String COMPREENDI = "Deixe-me ver se compreendi.\n\nVocê está dizendo que:";
    public static final String POSSO_CONFIRMAR = "Posso confirmar?";
    public static final String CONFIRMACAO_FINAL = "Certo, agora entendi. Vou entrar em contato com ele e dou um "
            + "retorno para você assim que possível, tudo bem?";

    public static final String CONFIRMACAO_FINAL_SINDICO = "Certo, agora entendi. Vou entrar em contato com o "
            + "síndico do condomínio e dou um retorno para você assim que possível, tudo bem?";

    // SophiaAcceptanceDialog (requerido)
    public static final String CONVITE = "Olá, meu nome é SophIA e sou uma Inteligência Artificial criada para "
            + "facilitar um diálogo respeitoso e focado em soluções no âmbito do seu condomínio. Você recebeu uma "
            + "mensagem de tentativa de diálogo. Você aceita dialogar com o seu vizinho?";
    public static final String COMO_RESOLVER = "Como você acha que isso pode ser resolvido?";
    public static final String CONFIRMACAO_RESPOSTA = "Certo, agora entendi. Vou entrar em contato com ele e dou um "
            + "retorno para você assim que possível.";

    // [10] SophiaResponseDialog (requerente)
    public static final String NOTICIAS = "Olá, tenho notícias de seu pedido de abertura de diálogo. O seu vizinho "
            + "respondeu da seguinte forma:";
    public static final String NOTICIAS_SINDICO = "Olá, tenho notícias de seu pedido de abertura de diálogo. O "
            + "síndico respondeu da seguinte forma:";
    public static final String FICOU_SATISFEITO = "Você ficou satisfeito com a resposta?";

    // [11] [12] SophiaSuccessDialog
    public static final String SUCESSO_REQUERENTE = "Ótimo! Fico feliz que conseguimos chegar a um consenso através "
            + "de um diálogo inteligente e muito respeitoso. Agradeço sua confiança em nosso trabalho. Uma boa semana!";
    public static final String SUCESSO_REQUERIDO = "Olá, seu vizinho ficou satisfeito com sua resposta. Que bom que "
            + "conseguimos chegar a um consenso através de um diálogo inteligente e muito respeitoso. Agradeço sua "
            + "confiança em nosso trabalho. Uma boa semana!";

    // [13] [15] SophiaProposalDialog
    public static final String PROPOSTA_INTRO_REQUERENTE = "Certo! Vou propor uma solução com base no nosso "
            + "diálogo e nas normas do condomínio. Minha proposta é a seguinte:";
    public static final String PROPOSTA_PERGUNTA_REQUERENTE = "Você concorda que resolvamos dessa forma?";
    public static final String PROPOSTA_INTRO_REQUERIDO = "Olá! Como não chegamos a um consenso, a SophIA (nossa "
            + "Inteligência Artificial) propôs solucionarmos o requerimento de seu vizinho da seguinte forma:";
    public static final String PROPOSTA_PERGUNTA_REQUERIDO = "O que achou da proposta de SophIA?";
    // [14] SophiaWaitingDialog
    public static final String AGUARDANDO = "Ótimo! Vou apresentar nossa proposta para o seu vizinho e já volto "
            + "com a resposta.";
    // [16] [17] SophiaProposalSuccessDialog
    public static final String PROPOSTA_SUCESSO_REQUERIDO = "Que bom! Vou comunicar seu vizinho que conseguimos "
            + "chegar a um consenso através de um diálogo inteligente e muito respeitoso. Agradeço sua confiança em "
            + "nosso trabalho. Uma boa semana!";
    public static final String PROPOSTA_SUCESSO_REQUERENTE = "Olá, seu vizinho concordou com os termos propostos. "
            + "Que bom que conseguimos chegar a um consenso através de um diálogo inteligente e muito respeitoso. "
            + "Agradeço sua confiança em nosso trabalho. Uma boa semana!";
    // [98] [99] SophiaFailureDialog / SophiaProposalRejectedDialog / notify "dialogo_recusado"
    public static final String SEM_ACORDO = "Infelizmente não conseguimos solucionar esse problema, mas sempre que "
            + "quiser manter um diálogo respeitoso com seus vizinhos estarei a sua disposição.";

    // Não existem no portal: quando o síndico é a outra parte, os textos acima (que falam do "vizinho")
    // dão lugar a estes. %s = unidade de quem trouxe a situação ("Apto 1006").
    public static final String CONVITE_SINDICO = "Olá, meu nome é SophIA e sou uma Inteligência Artificial criada para "
            + "facilitar um diálogo respeitoso e focado em soluções no âmbito do seu condomínio. O morador do *%s* "
            + "trouxe uma situação para você, como síndico. Quer ver a mensagem e responder por aqui?";
    public static final String SINDICO_NAO_RESPONDE = "Tudo bem. Vou avisar o morador que você preferiu não responder "
            + "por aqui.";
    public static final String SINDICO_RECUSOU = "O síndico preferiu não responder por aqui desta vez. Se precisar, "
            + "procure a administração do condomínio.";
    public static final String SUCESSO_SINDICO = "Olá, o morador do *%s* ficou satisfeito com sua resposta. Que bom que "
            + "conseguimos chegar a um consenso através de um diálogo inteligente e muito respeitoso. Agradeço sua "
            + "confiança em nosso trabalho. Uma boa semana!";
    public static final String AGUARDANDO_SINDICO = "Ótimo! Vou apresentar nossa proposta ao síndico e já volto com a "
            + "resposta.";
    public static final String PROPOSTA_INTRO_SINDICO = "Olá! Como não chegamos a um consenso, a SophIA (nossa "
            + "Inteligência Artificial) propôs solucionarmos a situação trazida pelo morador do *%s* da seguinte forma:";
    public static final String PROPOSTA_SUCESSO_SINDICO = "Que bom! Vou comunicar ao morador que conseguimos chegar a "
            + "um consenso através de um diálogo inteligente e muito respeitoso. Agradeço sua confiança em nosso "
            + "trabalho. Uma boa semana!";
    public static final String PROPOSTA_SUCESSO_REQUERENTE_SINDICO = "Olá, o síndico concordou com os termos "
            + "propostos. Que bom que conseguimos chegar a um consenso através de um diálogo inteligente e muito "
            + "respeitoso. Agradeço sua confiança em nosso trabalho. Uma boa semana!";
    public static final String SINDICO_NAO_ACEITOU_PROPOSTA = "O síndico não aceitou a proposta da SophIA.";
    public static final String SINDICO_SEM_ACORDO = "Este diálogo com o morador do *%s* foi encerrado sem acordo.";

    // Não existem no portal: levar ao síndico um diálogo que terminou sem acordo
    public static final String OFERTA_SINDICO = "Se quiser, posso levar essa situação ao síndico do condomínio. Eu "
            + "preparo um resumo do que foi conversado e ele recebe diretamente por aqui. Quer que eu faça isso?";
    public static final String LEVANDO_AO_SINDICO = "Certo! Vou preparar um resumo do diálogo e levar ao síndico. "
            + "Assim que ele responder, eu te aviso por aqui.";
    public static final String SEM_SINDICO_AGORA = "Tudo bem! Se mudar de ideia, é só abrir um novo diálogo e "
            + "escolher o síndico.";

    // Detector de casos críticos (não existe no portal)
    private static final String AJUDA = "Se houver risco imediato, procure ajuda:\n"
            + "• 190 — Polícia Militar\n• 192 — SAMU\n• 193 — Bombeiros\n"
            + "• 180 — Central de Atendimento à Mulher\n"
            + "• 100 — Direitos Humanos (crianças, idosos e outros casos de violência)\n\n"
            + "Você também pode levar o caso diretamente ao síndico ou à administração do condomínio.";
    public static final String CRITICO_RECLAMACAO = "⚠️ Pelo que você descreveu, esta é uma situação grave, que não "
            + "pode ser tratada por mediação entre vizinhos. Por isso vou encerrar a conversa aqui, sem enviar nada à "
            + "outra unidade.\n\n" + AJUDA;
    public static final String CRITICO_RESPOSTA = "⚠️ Pelo que você escreveu, esta é uma situação grave, que não "
            + "pode ser tratada por mediação entre vizinhos. Por isso vou encerrar este diálogo aqui, e sua resposta "
            + "não será repassada.\n\n" + AJUDA;
    public static final String CRITICO_OUTRA_PARTE = "Este diálogo foi encerrado pela SophIA, que identificou uma "
            + "situação que não pode ser tratada por mediação entre vizinhos. Se precisar, procure o síndico ou a "
            + "administração do condomínio.";

    /** Citação no estilo do WhatsApp ("> " em cada linha). */
    public static String citacao(String texto) {
        return "> " + texto.strip().replace("\n", "\n> ");
    }
}
