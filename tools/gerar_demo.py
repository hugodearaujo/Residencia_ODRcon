#!/usr/bin/env python3
"""Gera os dados de demonstração do painel da ODRCon.

Uso, a partir da raiz do projeto:

    python3 tools/gerar_demo.py

Escreve dois arquivos SQL:

    db/02_demo_seed.sql     apaga a demo anterior e insere tudo de novo, numa única transação
    db/90_demo_remover.sql  apaga todas as linhas da demo

Para aplicar na réplica local:

    docker exec -i supabase_db_odrcom-local psql -U postgres -d postgres -v ON_ERROR_STOP=1 < db/02_demo_seed.sql

Regras desta demo:
- Tudo é fictício e determinístico (random.seed(20261106)): rodar de novo gera os mesmos arquivos.
- As datas são relativas ao momento em que o SQL é aplicado (now() - interval '...'), então a demo
  nunca envelhece. Os textos que citam datas (termos de acordo, resumos) são completados no próprio SQL.
- Todo id da demo começa com dddddddd- (dddddddd-TTTT-4000-8000-NNNNNNNNNNNN, TTTT = tipo da linha),
  e é por esse prefixo que a remoção encontra o que apagar. O condomínio de teste real não é tocado.
- Os telefones usam o DDD inexistente 00: nenhum número real de WhatsApp coincide com um morador
  fictício, então o bot nunca conversa com a demo.
- Os casos imitam exatamente o que o bot do WhatsApp grava (OdrRepository e MediacaoService), para o
  painel calcular as situações com as mesmas regras do bot (EstadoCaso).
"""

import json
import math
import random
from datetime import datetime, timedelta
from pathlib import Path

random.seed(20261106)

RAIZ = Path(__file__).resolve().parent.parent
SAIDA_SEED = RAIZ / 'db' / '02_demo_seed.sql'
SAIDA_REMOVER = RAIZ / 'db' / '90_demo_remover.sql'

# "Agora" da simulação, em hora de Brasília. No SQL cada data vira now() - (AGORA - data), então os
# horários do dia ficam realistas quando o arquivo é aplicado no começo da noite.
AGORA = datetime(2026, 11, 6, 19, 0, 0)
LIMITE = AGORA - timedelta(minutes=3)   # o que cairia depois disto ainda "não aconteceu"
SENHA = 'Teste@12345'
PREFIXO = 'dddddddd'

TIPOS_ID = {
    'condominio': '0001', 'usuario': '0002', 'unidade': '0003', 'residencia': '0004',
    'requerimento': '0005', 'conversa': '0006', 'documento': '0007', 'chamado': '0008',
    'chamado_mensagem': '0009', 'evento': '000a', 'papel': '000b', 'identidade': '000c',
    'perfil': '000d',
}
_contadores = {}


def novo_id(tipo):
    _contadores[tipo] = _contadores.get(tipo, 0) + 1
    return f'{PREFIXO}-{TIPOS_ID[tipo]}-4000-8000-{_contadores[tipo]:012x}'


# ---------------------------------------------------------------------------------------------
# Utilidades de texto, tempo e SQL
# ---------------------------------------------------------------------------------------------

class Ctx(dict):
    """Valores para preencher os modelos de texto; falha alto se um modelo pedir uma chave que falta."""

    def __missing__(self, chave):
        raise KeyError(f'o texto usa {{{chave}}}, que não existe neste contexto')


def fmt(modelo, ctx):
    return modelo.format_map(ctx)


def por_tipo(valor, tipo):
    """Campos de texto podem ser um texto só ou um dicionário {'ap': ..., 'casa': ...}."""
    return valor[tipo] if isinstance(valor, dict) else valor


def ordinal(n):
    return f'{n}º' if n < 10 else str(n)


def horas(n):
    return timedelta(hours=n)


def segundos(t):
    return t.replace(microsecond=0)


def intervalo(t):
    seg = int((AGORA - t).total_seconds())
    if seg < 60:
        raise ValueError(f'data no futuro ou colada em "agora": {t}')
    d, r = divmod(seg, 86400)
    hh, r = divmod(r, 3600)
    mm, ss = divmod(r, 60)
    return f'{d} days {hh:02d}:{mm:02d}:{ss:02d}'


def sql_ts(t):
    return 'null' if t is None else f"now() - interval '{intervalo(t)}'"


def sql_data(t):
    return f"(now() - interval '{intervalo(t)}')::date"


def marca(tipo, t):
    """Data dentro de um texto: o SQL troca a marca pela data real (pg_temp.datas)."""
    return f'[[{tipo}:{intervalo(t)}]]'


def q(texto):
    return 'null' if texto is None else "'" + texto.replace("'", "''") + "'"


def sql_txt(texto):
    if texto is None:
        return 'null'
    return f'pg_temp.datas({q(texto)})' if '[[' in texto else q(texto)


def sql_json(obj):
    return q(json.dumps(obj, ensure_ascii=False, separators=(',', ':'))) + '::jsonb'


def acordado(t, chance_madrugada=0.08):
    """Quase ninguém responde de madrugada: empurra o evento para o começo da manhã."""
    if t.hour < 6 or (t.hour == 6 and t.minute < 30):
        if random.random() > chance_madrugada:
            t = t.replace(hour=6, minute=30, second=0) + timedelta(minutes=random.uniform(0, 150))
    return segundos(t)


def lognormal(mediana, sigma, minimo, maximo):
    return min(maximo, max(minimo, random.lognormvariate(math.log(mediana), sigma)))


def poisson(lam):
    if lam <= 0:
        return 0
    limite, k, p = math.exp(-lam), 0, 1.0
    while True:
        k += 1
        p *= random.random()
        if p <= limite:
            return k - 1


PESO_HORA = {
    'dia': [0.3, 0.15, 0.1, 0.05, 0.05, 0.2, 0.8, 2.0, 3.5, 4.0, 4.0, 3.5,
            3.0, 3.0, 3.5, 3.5, 3.5, 4.0, 5.0, 6.0, 6.5, 6.5, 5.0, 2.5],
    'noite': [1.5, 0.8, 0.4, 0.2, 0.1, 0.3, 1.0, 3.0, 4.0, 3.0, 2.5, 2.0,
              1.5, 1.5, 1.5, 1.5, 1.5, 2.0, 2.5, 3.5, 5.0, 6.5, 8.0, 6.0],
}


def hora_do_dia(perfil='dia'):
    hh = random.choices(range(24), weights=PESO_HORA[perfil])[0]
    return timedelta(hours=hh, minutes=random.randint(0, 59), seconds=random.randint(0, 59))


# Quanto tempo cada passo leva, em horas. "rapido" é usado para concluir casos antigos.
def atraso_resposta(rapido=False, sindico=False):
    if rapido:
        return lognormal(4, 0.8, 0.3, 30)
    r = random.random()
    if r < (0.35 if sindico else 0.50):
        return lognormal(6, 0.9, 0.3, 36)
    if r < (0.75 if sindico else 0.85):
        return random.uniform(24, 72)
    return random.uniform(72, 180 if sindico else 150)


def atraso_recusa(rapido=False):
    return lognormal(3, 1.0, 0.2, 30 if rapido else 60)


def atraso_avaliacao(rapido=False):
    if rapido or random.random() < 0.45:
        return lognormal(3, 1.0, 0.1, 24)
    return random.uniform(10, 96)


def atraso_decisao():
    return lognormal(0.12, 0.8, 0.02, 4)


def atraso_proposta(rapido=False, sindico=False):
    if rapido or random.random() < (0.30 if sindico else 0.40):
        return lognormal(8, 0.9, 0.3, 40)
    return random.uniform(20, 140 if sindico else 120)


# ---------------------------------------------------------------------------------------------
# Nomes e telefones fictícios
# ---------------------------------------------------------------------------------------------

NOMES_F = ['Adriana', 'Alessandra', 'Aline', 'Amanda', 'Andreia', 'Ângela', 'Bárbara', 'Beatriz', 'Bianca',
           'Bruna', 'Camila', 'Carla', 'Carolina', 'Cecília', 'Cíntia', 'Cláudia', 'Cristiane', 'Daniela',
           'Débora', 'Denise', 'Elaine', 'Eliane', 'Fabiana', 'Fernanda', 'Flávia', 'Gabriela', 'Gisele',
           'Helena', 'Isabela', 'Jaqueline', 'Joana', 'Josefa', 'Josiane', 'Juliana', 'Karina', 'Larissa',
           'Laura', 'Letícia', 'Lívia', 'Luana', 'Luciana', 'Lúcia', 'Marcela', 'Márcia', 'Mariana', 'Marta',
           'Mônica', 'Natália', 'Patrícia', 'Paula', 'Priscila', 'Rafaela', 'Raquel', 'Regina', 'Renata',
           'Rita', 'Roberta', 'Rosana', 'Rosângela', 'Sabrina', 'Sandra', 'Silvana', 'Simone', 'Sônia',
           'Sueli', 'Tatiana', 'Tereza', 'Thaís', 'Vanessa', 'Vera', 'Viviane', 'Yasmin']
COMPOSTOS_F = ['Ana Paula', 'Ana Beatriz', 'Ana Carolina', 'Ana Cláudia', 'Ana Luíza', 'Maria Clara',
               'Maria Eduarda', 'Maria Fernanda', 'Maria José', 'Maria Luíza', 'Maria das Graças',
               'Maria de Fátima', 'Maria Helena', 'Maria Cecília']
NOMES_M = ['Adriano', 'Alexandre', 'Anderson', 'André', 'Antônio', 'Arthur', 'Bruno', 'Caio', 'Carlos', 'César',
           'Cícero', 'Cláudio', 'Daniel', 'Davi', 'Diego', 'Edson', 'Eduardo', 'Emerson', 'Fábio', 'Felipe',
           'Fernando', 'Francisco', 'Gabriel', 'Genivaldo', 'Gilberto', 'Gilson', 'Gustavo', 'Heitor',
           'Henrique', 'Igor', 'Jailson', 'Jorge', 'José', 'Josué', 'Júlio', 'Leandro', 'Leonardo', 'Lucas',
           'Luciano', 'Marcelo', 'Márcio', 'Marcos', 'Mateus', 'Maurício', 'Murilo', 'Otávio', 'Paulo',
           'Pedro', 'Rafael', 'Raimundo', 'Renato', 'Ricardo', 'Roberto', 'Rodrigo', 'Rogério', 'Samuel',
           'Sérgio', 'Thiago', 'Tiago', 'Valdir', 'Vinícius', 'Vítor', 'Wagner', 'Wellington']
COMPOSTOS_M = ['Carlos Eduardo', 'João Pedro', 'João Paulo', 'João Vítor', 'José Roberto', 'José Augusto',
               'Luiz Felipe', 'Luiz Fernando', 'Marco Antônio', 'Paulo Henrique', 'Pedro Henrique',
               'Antônio José', 'Luiz Henrique']
SOBRENOMES = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Ferreira', 'Costa', 'Rodrigues',
              'Almeida', 'Nascimento', 'Alves', 'Carvalho', 'Araújo', 'Ribeiro', 'Gomes', 'Martins', 'Rocha',
              'Barbosa', 'Melo', 'Cardoso', 'Teixeira', 'Dias', 'Moura', 'Vieira', 'Mendes', 'Freitas',
              'Barros', 'Batista', 'Monteiro', 'Correia', 'Nunes', 'Campos', 'Pinto', 'Moreira', 'Machado',
              'Lopes', 'Fonseca', 'Andrade', 'Tavares', 'Farias', 'Bezerra', 'Siqueira', 'Brito', 'Leite',
              'Matos', 'Bastos', 'Xavier', 'Queiroz', 'Azevedo', 'Cunha', 'Reis', 'Pacheco', 'Viana', 'Ramos',
              'Castro', 'Duarte', 'Miranda', 'Peixoto', 'Rezende']
SOBRENOMES_UF = {
    'SE': ['Menezes', 'Fontes', 'Prado', 'Sobral', 'Garcez', 'Barreto', 'Dantas', 'Mendonça', 'Aragão', 'Teles',
           'Góis', 'Jesus', 'Cruz', 'Nogueira', 'Vasconcelos', 'Lisboa', 'Feitosa', 'Porto', 'Hora', 'Bispo'],
    'AL': ['Lins', 'Cavalcante', 'Wanderley', 'Tenório', 'Malta', 'Omena', 'Gama', 'Brandão', 'Lessa', 'Lyra',
           'Albuquerque', 'Acioli', 'Vasconcelos', 'Torres', 'Holanda'],
    'BA': ['Santana', 'Bittencourt', 'Pinheiro', 'Sampaio', 'Magalhães', 'Cerqueira', 'Conceição', 'Bomfim',
           'Rebouças', 'Moraes', 'Guimarães', 'Brandão', 'Passos', 'Sacramento', 'Assis'],
}
# Primeiro nome + último sobrenome de pessoas públicas da região: não gerar.
BLOQUEADOS = {('Rogério', 'Carvalho'), ('André', 'Moura'), ('Paulo', 'Dantas'), ('Arthur', 'Lyra'),
              ('Bruno', 'Reis'), ('Laércio', 'Oliveira'), ('Eduardo', 'Amorim'), ('Jorge', 'Amado'),
              ('Fábio', 'Henrique'), ('Antônio', 'Magalhães'), ('Marcelo', 'Déda')}
_nomes_usados = set()
_finais_usados = set()
FINAIS_PROIBIDOS = {'88361716', '91075887'}   # finais dos números reais usados nos testes


def sobrenome(uf):
    if random.random() < 0.45:
        return random.choice(SOBRENOMES_UF[uf])
    return random.choice(SOBRENOMES)


def novo_nome(uf, genero, ultimo=None):
    while True:
        if genero == 'f':
            primeiro = random.choice(COMPOSTOS_F) if random.random() < 0.25 else random.choice(NOMES_F)
        else:
            primeiro = random.choice(COMPOSTOS_M) if random.random() < 0.25 else random.choice(NOMES_M)
        fim = ultimo or sobrenome(uf)
        meio = sobrenome(uf) if (ultimo or random.random() < 0.6) else None
        partes = [primeiro] + ([meio] if meio and meio != fim else []) + [fim]
        nome = ' '.join(partes)
        if nome in _nomes_usados or (primeiro.split()[0], fim) in BLOQUEADOS:
            continue
        _nomes_usados.add(nome)
        return nome


def novo_telefone():
    while True:
        fim = f'{random.randint(0, 99999999):08d}'
        if fim in FINAIS_PROIBIDOS or fim in _finais_usados:
            continue
        _finais_usados.add(fim)
        return f'(00) 9{fim[:4]}-{fim[4:]}'


# ---------------------------------------------------------------------------------------------
# Regimentos: artigos por assunto. Cada condomínio escolhe os seus e os parâmetros (horários, multas...)
# ---------------------------------------------------------------------------------------------

TOPICOS = {
    'silencio': {
        'ap': [
            'O horário de silêncio vai das {h_ini} às {h_fim} de segunda a sexta e das {h_ini} às {h_fim_fds} aos '
            'sábados, domingos e feriados. Nesse período é vedado qualquer ruído que ultrapasse os limites da unidade, '
            'como som alto, instrumentos musicais, arrastar de móveis, saltos, furadeiras e festas.',
            'Das {h_ini} às {h_fim} nos dias úteis, e das {h_ini} às {h_fim_fds} aos sábados, domingos e feriados, os '
            'moradores devem guardar silêncio, evitando som e televisão em volume alto, instrumentos musicais, arrastar '
            'de móveis, uso de calçados de salto e quaisquer ruídos perceptíveis nas unidades vizinhas.',
        ],
        'casa': [
            'O horário de silêncio vai das {h_ini} às {h_fim} de segunda a sexta e das {h_ini} às {h_fim_fds} aos '
            'sábados, domingos e feriados. Nesse período é vedado qualquer ruído que ultrapasse os limites do lote, '
            'como som alto, instrumentos musicais, festas, ferramentas elétricas e motores.',
            'Das {h_ini} às {h_fim} nos dias úteis, e das {h_ini} às {h_fim_fds} aos sábados, domingos e feriados, os '
            'moradores devem guardar silêncio, evitando som em volume alto nas áreas externas, festas, instrumentos '
            'musicais e quaisquer ruídos perceptíveis nos lotes vizinhos.',
        ],
    },
    'obras': {
        'ap': ['Obras e reformas que produzam ruído só podem ser realizadas de segunda a sexta, das {obra_ini} às '
               '{obra_fim}{obra_sab}, mediante comunicação prévia à administração com {obra_aviso} de antecedência '
               'e apresentação da ART ou RRT do responsável técnico, quando exigível. É proibida a execução de obras '
               'aos domingos e feriados.'],
        'casa': ['Obras de construção, ampliação ou reforma nos lotes só podem ser executadas de segunda a sexta, '
                 'das {obra_ini} às {obra_fim}{obra_sab}, com projeto previamente aprovado pela administração e '
                 'comunicação com {obra_aviso} de antecedência. É vedado o depósito de entulho e materiais nas vias '
                 'internas, e não são permitidas obras aos domingos e feriados.'],
    },
    'areas_comuns': {
        'ap': ['É proibido deixar objetos, calçados, bicicletas, carrinhos, móveis ou sacos de lixo nos corredores, '
               'halls, escadas, garagem e demais áreas comuns, que devem permanecer livres e desimpedidos.'],
        'casa': ['É proibido deixar entulho, materiais de construção, móveis, veículos sem uso ou sacos de lixo nas '
                 'vias, calçadas e áreas verdes do condomínio.'],
    },
    'lixo': {
        'ap': ['O lixo deve ser acondicionado em sacos bem fechados e levado pelo próprio morador {lixo_ao}, '
               '{lixo_hor}. É proibido deixá-lo nos corredores, halls ou escadas, ainda que por curto período, e os '
               'recicláveis devem ser separados nos coletores identificados.'],
        'casa': ['O lixo deve ser acondicionado em sacos bem fechados e colocado {lixo_no}, {lixo_hor}. É proibido '
                 'deixar sacos de lixo nas calçadas fora desse período ou depositá-los em lotes vazios e áreas verdes.'],
    },
    'animais': {
        'ap': ['É permitida a permanência de animais domésticos nas unidades, desde que não comprometam a segurança, '
               'a higiene e o sossego dos demais moradores. Nas áreas comuns, os animais devem circular '
               '{animais_circ}, cabendo ao tutor recolher imediatamente os dejetos.'],
        'casa': ['É permitida a criação de animais domésticos nos lotes, desde que não comprometam a segurança, a '
                 'higiene e o sossego da vizinhança. Nas vias e áreas comuns os animais devem circular '
                 '{animais_circ}, sendo proibido deixá-los soltos, e o tutor deve recolher imediatamente os dejetos.'],
    },
    'garagem': {'ap': [
        'Cada unidade tem direito a {vagas_txt} e de uso exclusivo, conforme a numeração registrada na administração. '
        'É vedado estacionar em vaga alheia, ainda que por curto período, ou ocupar parte da vaga vizinha. '
        '{garagem_extra}',
    ]},
    'vias': {'casa': [
        'Os veículos devem ser estacionados no interior dos lotes ou no estacionamento de visitantes. É proibido '
        'estacionar nas vias internas de modo a obstruir a entrada de garagens, as calçadas ou a circulação de '
        'outros veículos.',
    ]},
    'velocidade': {'casa': [
        'A velocidade máxima nas vias internas é de {vel} km/h, devendo ser respeitadas a preferência de pedestres e '
        'ciclistas e a sinalização existente.',
    ]},
    'arvores': {'casa': [
        'A manutenção de árvores, jardins e muros é responsabilidade do proprietário do lote, que deve realizar '
        'podas periódicas para evitar que galhos, folhas, frutos e raízes avancem sobre os lotes vizinhos e as vias '
        'internas.',
    ]},
    'muros': {'casa': [
        'Alterações em fachadas, muros e gradis dependem de aprovação prévia da administração, observado o padrão '
        'arquitetônico do condomínio. É vedado estender roupas ou objetos sobre os muros voltados para as vias '
        'internas.',
    ]},
    'fachada': {'ap': [
        'É vedado alterar a fachada, inclusive com fechamento de varandas fora do padrão aprovado, bem como estender '
        'roupas, tapetes ou outros objetos em janelas, sacadas, varandas e guarda-corpos visíveis da área externa.',
    ]},
    'fumo': {'ap': [
        'É proibido fumar nos halls, elevadores, escadas, garagem e demais áreas comuns fechadas, conforme a Lei '
        'Federal nº 9.294/1996. Nas varandas e janelas, o morador deve evitar que fumaça, cinzas e bitucas atinjam '
        'as unidades vizinhas.',
    ]},
    'piscina': {'todos': [
        'A piscina funciona {piscina_hor}. Cada unidade pode levar até {conv_txt} convidados, que devem estar '
        'acompanhados do morador responsável. É obrigatório o uso de traje de banho, e são proibidos recipientes de '
        'vidro e som sem fone de ouvido na área da piscina.',
    ]},
    'salao': {'todos': [
        'O salão de festas e a churrasqueira devem ser reservados com {reserva} de antecedência junto à '
        'administração e utilizados até as {salao_fim}. O morador responsável deve devolver o espaço limpo e '
        'organizado e responde pelos danos causados por seus convidados.',
    ]},
    'mudancas': {'ap': [
        'Mudanças e entregas de móveis devem ser agendadas com a administração com 48 horas de antecedência e '
        'realizadas {mud_hor}, utilizando exclusivamente o elevador de serviço, protegido com as capas próprias. '
        'Danos causados às áreas comuns serão ressarcidos pelo morador.',
    ]},
    'criancas': {'ap': [
        'Crianças menores de {idade} anos devem estar acompanhadas de um responsável nas áreas de lazer. Não é '
        'permitido jogar bola, andar de bicicleta, patins, patinete ou skate nos corredores, halls, garagem e '
        'rampas, atividades reservadas à quadra e ao playground.',
    ]},
    'vazamentos': {'ap': [
        'O condômino é responsável por reparar, às suas expensas, vazamentos e infiltrações originados em sua '
        'unidade que atinjam unidades vizinhas ou áreas comuns, no prazo de até {prazo_vaz} após a notificação, '
        'bem como por recompor os danos causados, devendo permitir o acesso para vistoria quando houver suspeita '
        'de vazamento.',
    ]},
    'ar_condicionado': {'ap': [
        'Os aparelhos de ar-condicionado devem ser instalados nos locais definidos no projeto de fachada, com o '
        'dreno ligado à rede própria, sendo proibido o gotejamento sobre varandas, janelas e unidades inferiores.',
    ]},
    'penalidades': {'todos': [
        'O descumprimento deste regimento sujeita o infrator a advertência por escrito e, persistindo a infração, '
        'a {multa}, aplicada pelo síndico, assegurado o direito de defesa no prazo de {defesa} a contar da '
        'notificação.',
    ]},
    'mediacao': {'todos': [
        'Os conflitos entre condôminos devem ser tratados preferencialmente por diálogo direto ou por mediação, '
        'inclusive por meio da plataforma ODRCon, recorrendo-se ao síndico quando não houver acordo.',
        'Antes de recorrer à administração, os moradores devem buscar resolver suas divergências por diálogo, '
        'podendo utilizar a mediação da plataforma ODRCon. Não havendo acordo, a questão será levada ao síndico.',
    ]},
}

NUMERO_EXTENSO = {3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis'}


# ---------------------------------------------------------------------------------------------
# Os 10 condomínios fictícios (e a história que cada um conta no painel da ODRCon)
# ---------------------------------------------------------------------------------------------

SINDICA_PROFISSIONAL = dict(nome='Patrícia Vasconcelos Rocha', genero='f', uf='SE',
                            email='sindico.profissional@demo.odrcon.local')

CONDOMINIOS = [
    # Grande, muito usado, ~75-80% de acordos.
    dict(slug='mirante', nome='Condomínio Residencial Mirante do Atlântico', curto='Mirante do Atlântico',
         cidade='Aracaju', uf='SE', bairro='Atalaia', rua='Av. Santos Dumont', numero='2150', cep='49037-475',
         tipo='ap', blocos=['A', 'B', 'C'], andares=15, por_andar=4, dias=198, cobertura=0.88, taxa=0.11,
         coop=1.0, coop_sindico=0.95, p_sindico=0.12, p_escalar=0.40, estatuto=(14, 18, 22, 25), academia=True,
         sindico=dict(nome='Ricardo Menezes Albuquerque', genero='m', unidade='B-1102'), abertos_sindico=3,
         visita_horas=48, sem_moradores=['B-804'], sem_telefone=['C-1101', 'C-1304', 'C-1402'],
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'garagem', 'fachada', 'fumo', 'piscina',
                  'salao', 'mudancas', 'criancas', 'vazamentos', 'penalidades', 'mediacao'],
         regras=dict(h_ini='22h', h_fim='7h', h_fim_fds='9h', obra_ini='8h', obra_fim='17h', obra_cedo='7h',
                     obra_sab=', e aos sábados, das 9h às 13h', obra_aviso='48 horas',
                     mud_hor='de segunda a sábado, das 8h às 18h', piscina_hor='diariamente, das 8h às 22h', conv=5,
                     salao_fim='23h', reserva='7 dias', vagas=1, garagem_extra='A velocidade máxima na garagem é de 10 km/h.',
                     animais_circ='no colo ou presos por coleira e guia, utilizando exclusivamente o elevador de serviço',
                     lixo_ao='ao depósito de lixo do térreo de cada bloco', lixo_no='no depósito de lixo do térreo de cada bloco',
                     lixo_hor='entre 18h e 22h', idade=10, prazo_vaz='15 (quinze) dias',
                     multa='multa de 20% (vinte por cento) da taxa condominial vigente, dobrada na reincidência',
                     defesa='10 (dez) dias')),
    # Muito volume, pouco acordo e muitos casos levados à síndica.
    dict(slug='coqueiral', nome='Condomínio Residencial Porto Coqueiral', curto='Porto Coqueiral',
         cidade='Aracaju', uf='SE', bairro='Coroa do Meio', rua='Av. Delmiro Gouveia', numero='980', cep='49035-810',
         tipo='ap', blocos=None, andares=24, por_andar=6, dias=186, cobertura=0.84, taxa=0.125,
         coop=0.10, coop_sindico=0.35, p_sindico=0.14, p_escalar=0.42, estatuto=None, academia=True,
         sindico=dict(nome='Sandra Regina Fontes Barreto', genero='f', unidade='1501'), abertos_sindico=4,
         visita_horas=7,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'garagem', 'fachada', 'piscina', 'salao',
                  'mudancas', 'vazamentos', 'ar_condicionado', 'penalidades', 'mediacao'],
         regras=dict(h_ini='22h', h_fim='8h', h_fim_fds='10h', obra_ini='9h', obra_fim='17h', obra_cedo='8h',
                     obra_sab=' (não são permitidas obras aos sábados)', obra_aviso='5 dias úteis',
                     mud_hor='de segunda a sexta, das 8h às 17h, e aos sábados, das 8h às 12h',
                     piscina_hor='de terça a domingo, das 9h às 21h', conv=4, salao_fim='22h', reserva='48 horas',
                     vagas=1, garagem_extra='É proibido usar a garagem como depósito.',
                     animais_circ='presos por coleira e guia curta',
                     lixo_ao='à lixeira coletiva da garagem', lixo_no='na lixeira coletiva da garagem',
                     lixo_hor='até as 21h', idade=12, prazo_vaz='10 (dez) dias',
                     multa='multa equivalente a uma taxa condominial', defesa='5 (cinco) dias úteis')),
    # Síndica profissional; uso médio.
    dict(slug='acacias', nome='Condomínio Residencial Parque das Acácias', curto='Parque das Acácias',
         cidade='Aracaju', uf='SE', bairro='Grageru', rua='Av. Hermes Fontes', numero='1475', cep='49025-190',
         tipo='ap', blocos=['A', 'B'], andares=12, por_andar=4, dias=172, cobertura=0.74, taxa=0.085,
         coop=0.55, coop_sindico=0.7, p_sindico=0.15, p_escalar=0.30, estatuto=(10, 12, 16, 19), academia=True,
         sindico='profissional', abertos_sindico=3, visita_horas=None,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'garagem', 'fumo', 'piscina', 'salao',
                  'mudancas', 'vazamentos', 'ar_condicionado', 'penalidades', 'mediacao'],
         regras=dict(h_ini='22h', h_fim='7h', h_fim_fds='8h', obra_ini='8h', obra_fim='18h', obra_cedo='7h',
                     obra_sab=', e aos sábados, das 8h às 12h', obra_aviso='72 horas',
                     mud_hor='de segunda a sábado, das 8h às 17h', piscina_hor='diariamente, das 8h às 22h', conv=6,
                     salao_fim='23h', reserva='5 dias', vagas=2, garagem_extra='',
                     animais_circ='sempre presos por coleira',
                     lixo_ao='ao abrigo de resíduos do subsolo', lixo_no='no abrigo de resíduos do subsolo',
                     lixo_hor='entre 19h e 22h', idade=12, prazo_vaz='15 (quinze) dias',
                     multa='multa de 30% (trinta por cento) da taxa condominial', defesa='10 (dez) dias')),
    # Condomínio de casas, uso médio.
    dict(slug='cajueiros', nome='Condomínio Village dos Cajueiros', curto='Village dos Cajueiros',
         cidade='Aracaju', uf='SE', bairro='Aruana', rua='Av. Melício Machado', numero='3200', cep='49037-445',
         tipo='casa', casas=120, dias=158, cobertura=0.70, taxa=0.075,
         coop=0.62, coop_sindico=0.8, p_sindico=0.15, p_escalar=0.26, estatuto=(9, 11, 15, 18), academia=False,
         sindico=dict(nome='José Carlos Andrade Nunes', genero='m', unidade='Casa 37'), abertos_sindico=2,
         visita_horas=33,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'vias', 'velocidade', 'arvores', 'muros',
                  'piscina', 'salao', 'penalidades', 'mediacao'],
         regras=dict(h_ini='22h', h_fim='7h', h_fim_fds='9h', obra_ini='7h30', obra_fim='17h', obra_cedo='6h30',
                     obra_sab=', e aos sábados, das 8h às 12h', obra_aviso='48 horas',
                     mud_hor='de segunda a sábado, das 8h às 17h', piscina_hor='diariamente, das 8h às 22h', conv=6,
                     salao_fim='23h', reserva='15 dias', vel=20, animais_circ='com coleira e guia',
                     lixo_ao='às lixeiras em frente aos lotes', lixo_no='nas lixeiras em frente aos lotes',
                     lixo_hor='somente a partir das 18h da véspera dos dias de coleta (segundas, quartas e sextas)',
                     multa='multa de meia taxa condominial, dobrada na reincidência', defesa='10 (dez) dias')),
    # Pequeno, interior, quase sem uso.
    dict(slug='solar', nome='Edifício Solar das Orquídeas', curto='Solar das Orquídeas',
         cidade='Lagarto', uf='SE', bairro='Centro', rua='Rua Laudelino Freire', numero='410', cep='49400-000',
         tipo='ap', blocos=None, andares=8, por_andar=3, dias=142, cobertura=0.62, taxa=0.035,
         coop=0.6, coop_sindico=0.8, p_sindico=0.3, p_escalar=0.30, estatuto=None, academia=False,
         sindico=dict(nome='Antônio Fernandes de Jesus', genero='m', unidade='302'), abertos_sindico=1,
         visita_horas=23 * 24 + 5,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'garagem', 'salao', 'penalidades',
                  'mediacao'],
         regras=dict(h_ini='22h', h_fim='7h', h_fim_fds='8h', obra_ini='8h', obra_fim='17h', obra_cedo='7h',
                     obra_sab=', e aos sábados, das 8h às 12h', obra_aviso='48 horas',
                     salao_fim='22h', reserva='48 horas', vagas=1, garagem_extra='',
                     animais_circ='no colo ou com coleira',
                     lixo_ao='à lixeira da calçada', lixo_no='na lixeira da calçada', lixo_hor='após as 18h',
                     multa='multa de 10% (dez por cento) da taxa condominial', defesa='5 (cinco) dias')),
    # Entrou há 3 semanas; cadastro ainda baixo.
    dict(slug='ipes', nome='Residencial Parque dos Ipês', curto='Parque dos Ipês',
         cidade='Aracaju', uf='SE', bairro='Jabotiana', rua='Rua Rafael de Aguiar', numero='755', cep='49095-160',
         tipo='ap', blocos=['A', 'B', 'C', 'D'], andares=7, por_andar=4, dias=21, cobertura=0.43, cobertura_final=0.38,
         taxa=0.08,
         coop=0.9, coop_sindico=0.85, p_sindico=0.2, p_escalar=0.30, estatuto=None, academia=True,
         sindico=dict(nome='Juliana Prado Bezerra', genero='f', unidade='C-504'), abertos_sindico=2,
         visita_horas=4 * 24 + 8,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'garagem', 'piscina', 'salao', 'mudancas',
                  'criancas', 'vazamentos', 'penalidades', 'mediacao'],
         regras=dict(h_ini='22h', h_fim='7h', h_fim_fds='9h', obra_ini='8h', obra_fim='17h', obra_cedo='7h',
                     obra_sab=', e aos sábados, das 8h às 12h', obra_aviso='48 horas',
                     mud_hor='de segunda a sábado, das 8h às 18h', piscina_hor='diariamente, das 8h às 21h', conv=4,
                     salao_fim='23h', reserva='7 dias', vagas=1, garagem_extra='',
                     animais_circ='presos por coleira e guia',
                     lixo_ao='aos contêineres ao lado da guarita', lixo_no='nos contêineres ao lado da guarita',
                     lixo_hor='entre 18h e 22h', idade=12, prazo_vaz='15 (quinze) dias',
                     multa='multa equivalente a uma taxa condominial', defesa='10 (dez) dias')),
    # Parado: nenhum caso nos últimos 30 dias (mesma síndica profissional do Parque das Acácias).
    dict(slug='costa_serena', nome='Condomínio Edifício Costa Serena', curto='Costa Serena',
         cidade='Aracaju', uf='SE', bairro='Farolândia', rua='Av. Murilo Dantas', numero='1820', cep='49032-490',
         tipo='ap', blocos=None, andares=16, por_andar=4, dias=152, cobertura=0.6, taxa=0.075,
         coop=0.4, coop_sindico=0.6, p_sindico=0.15, p_escalar=0.30, estatuto=None, academia=False,
         sindico='profissional', abertos_sindico=0, parado_ha=41, visita_horas=None,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'garagem', 'fachada', 'salao', 'mudancas',
                  'vazamentos', 'penalidades', 'mediacao'],
         regras=dict(h_ini='23h', h_fim='7h', h_fim_fds='9h', obra_ini='8h', obra_fim='17h', obra_cedo='7h',
                     obra_sab=', e aos sábados, das 9h às 12h', obra_aviso='48 horas',
                     mud_hor='de segunda a sábado, das 8h às 17h', salao_fim='23h', reserva='5 dias', vagas=1,
                     garagem_extra='', animais_circ='no colo ou presos por coleira',
                     lixo_ao='ao depósito de lixo do térreo', lixo_no='no depósito de lixo do térreo',
                     lixo_hor='até as 22h', prazo_vaz='15 (quinze) dias',
                     multa='multa de 20% (vinte por cento) da taxa condominial', defesa='10 (dez) dias')),
    # Maceió; regimento atualizado (versão 2) com a nova regra da piscina, pedida num chamado.
    dict(slug='enseada', nome='Condomínio Residencial Enseada Verde', curto='Enseada Verde',
         cidade='Maceió', uf='AL', bairro='Jatiúca', rua='Rua Engenheiro Mário de Gusmão', numero='1350',
         cep='57035-000', tipo='ap', blocos=None, andares=24, por_andar=4, dias=126, cobertura=0.78, taxa=0.09,
         coop=0.70, coop_sindico=0.85, p_sindico=0.12, p_escalar=0.26, estatuto=(12, 13, 17, 21), academia=True,
         sindico=dict(nome='Fernando Lins Cavalcante', genero='m', unidade='1803'), abertos_sindico=2,
         visita_horas=52,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'garagem', 'fachada', 'fumo', 'piscina',
                  'salao', 'mudancas', 'vazamentos', 'ar_condicionado', 'penalidades', 'mediacao'],
         regras=dict(h_ini='23h', h_fim='7h', h_fim_fds='9h', obra_ini='8h', obra_fim='17h', obra_cedo='7h',
                     obra_sab=', e aos sábados, das 8h às 12h', obra_aviso='48 horas',
                     mud_hor='de segunda a sábado, das 8h às 17h', piscina_hor='diariamente, das 8h às 22h', conv=6,
                     salao_fim='23h', reserva='7 dias', vagas=1, garagem_extra='A velocidade máxima na garagem é de 10 km/h.',
                     animais_circ='no colo ou com coleira, pelo elevador de serviço',
                     lixo_ao='ao depósito de lixo do térreo', lixo_no='no depósito de lixo do térreo',
                     lixo_hor='entre 19h e 22h', prazo_vaz='15 (quinze) dias',
                     multa='multa de 25% (vinte e cinco por cento) da taxa condominial', defesa='10 (dez) dias'),
         regras_v2=dict(piscina_hor='diariamente, das 8h às 21h', conv=4)),
    # Salvador; uso médio, acordos ~50%.
    dict(slug='imbui', nome='Condomínio Residencial Mirador do Imbuí', curto='Mirador do Imbuí',
         cidade='Salvador', uf='BA', bairro='Imbuí', rua='Rua das Patativas', numero='220', cep='41720-100',
         tipo='ap', blocos=['A', 'B', 'C', 'D'], andares=10, por_andar=4, dias=98, cobertura=0.80, taxa=0.09,
         coop=0.52, coop_sindico=0.7, p_sindico=0.12, p_escalar=0.30, estatuto=None, academia=True,
         sindico=dict(nome='Cláudia Santana Bittencourt', genero='f', unidade='D-702'), abertos_sindico=3,
         visita_horas=9,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'garagem', 'fachada', 'fumo', 'piscina',
                  'salao', 'mudancas', 'criancas', 'vazamentos', 'penalidades', 'mediacao'],
         regras=dict(h_ini='22h', h_fim='7h', h_fim_fds='9h', obra_ini='8h', obra_fim='17h', obra_cedo='7h',
                     obra_sab=', e aos sábados, das 8h às 12h', obra_aviso='48 horas',
                     mud_hor='de segunda a sábado, das 8h às 18h', piscina_hor='diariamente, das 8h às 22h', conv=5,
                     salao_fim='22h', reserva='7 dias', vagas=1, garagem_extra='',
                     animais_circ='presos por coleira e guia', lixo_ao='ao depósito de lixo de cada bloco',
                     lixo_no='no depósito de lixo de cada bloco', lixo_hor='entre 18h e 22h', idade=10,
                     prazo_vaz='15 (quinze) dias', multa='multa equivalente a uma taxa condominial',
                     defesa='10 (dez) dias')),
    # Casas no interior de Sergipe; bons acordos.
    dict(slug='morada', nome='Condomínio Residencial Morada da Serra', curto='Morada da Serra',
         cidade='Itabaiana', uf='SE', bairro='Marianga', rua='Av. Ivo de Carvalho', numero='2100', cep='49500-000',
         tipo='casa', casas=60, dias=76, cobertura=0.72, taxa=0.1,
         coop=0.75, coop_sindico=0.85, p_sindico=0.15, p_escalar=0.26, estatuto=None, academia=False,
         sindico=dict(nome='Givaldo Mendonça Santos', genero='m', unidade='Casa 14'), abertos_sindico=1,
         visita_horas=5 * 24 + 6,
         topicos=['silencio', 'obras', 'areas_comuns', 'lixo', 'animais', 'vias', 'velocidade', 'arvores', 'muros',
                  'salao', 'penalidades', 'mediacao'],
         regras=dict(h_ini='22h', h_fim='6h', h_fim_fds='8h', obra_ini='7h', obra_fim='17h', obra_cedo='6h',
                     obra_sab=', e aos sábados, das 7h às 12h', obra_aviso='48 horas',
                     salao_fim='22h', reserva='7 dias', vel=20, animais_circ='com coleira e guia',
                     lixo_ao='às lixeiras em frente aos lotes', lixo_no='nas lixeiras em frente aos lotes',
                     lixo_hor='nos dias de coleta (terças, quintas e sábados), a partir das 18h da véspera',
                     multa='multa de 20% (vinte por cento) da taxa condominial', defesa='10 (dez) dias')),
]


# ---------------------------------------------------------------------------------------------
# Biblioteca de textos dos casos entre vizinhos. Cada "resolução" é a solução que vira acordo: o
# vizinho pode oferecê-la na resposta (acordo de primeira) ou a SophIA pode propô-la como meio-termo.
# Modelos com {chaves} são preenchidos com o contexto do caso (unidades, artigos, horários...).
# ---------------------------------------------------------------------------------------------

VIZINHOS = [
    dict(
        chave='barulho', peso=18, tipos=('ap', 'casa'), alvo={'ap': 'perto', 'casa': 'vizinho'}, horario='noite',
        topicos=('silencio',), art='silencio', sossego=True, assunto='o barulho após as {h_ini}',
        reclamacoes={
            'ap': [
                'Peço, por gentileza, que o volume de som e TV da sua unidade seja reduzido a partir das {h_ini}. Nas '
                'últimas noites o barulho tem chegado ao meu apartamento e atrapalhado o descanso da minha família, em '
                'desacordo com o horário de silêncio previsto no {art_silencio}.',
                'Solicito atenção ao som alto e às conversas em volume elevado vindos da sua unidade depois das '
                '{h_ini}, inclusive em dias de semana. O {art_silencio} estabelece silêncio das {h_ini} às {h_fim}, e '
                'tenho precisado acordar cedo para trabalhar.',
                'Peço que a música e as conversas na sua varanda sejam mantidas em volume moderado após as {h_ini}, '
                'conforme o {art_silencio}. O ruído tem se repetido em várias noites da semana e chega com clareza ao '
                'meu quarto.',
            ],
            'casa': [
                'Peço que o som na área externa da sua casa seja reduzido a partir das {h_ini}, como determina o '
                '{art_silencio}. A música tem se estendido até tarde em dias de semana e chega com intensidade aos '
                'quartos da minha casa.',
                'Solicito atenção ao volume do som e das conversas no quintal da sua casa depois das {h_ini}. O '
                'barulho tem atrapalhado o sono dos meus filhos, e o {art_silencio} prevê silêncio das {h_ini} às '
                '{h_fim}.',
            ],
        },
        resolucoes=[
            dict(
                resposta='Entendo o incômodo com o som depois das {h_ini} e peço desculpas, pois não tinha percebido '
                         'que chegava até você. Vou manter o volume baixo a partir desse horário e usar fones à noite, '
                         'e sigo à disposição para o que precisar.',
                resumo_resposta='comprometeu-se a manter o volume baixo a partir das {h_ini} e a usar fones à noite',
                proposta='Proponho que a {un_req} mantenha som, TV e conversas em volume baixo a partir das {h_ini}, '
                         'conforme o {art_silencio}, usando fones de ouvido após esse horário. Se o barulho voltar a '
                         'ocorrer, o requerente avisará primeiro diretamente, de forma cordial, antes de acionar a '
                         'administração.',
                resumo_proposta='volume baixo a partir das {h_ini}, fones após esse horário e aviso direto em caso '
                                'de reincidência',
                objeto='a redução do volume de som, televisão e conversas na {un_req} a partir das {h_ini}, em '
                       'observância ao horário de silêncio previsto no {art_silencio}',
                obrig_req='manter som, televisão e conversas em volume restrito ao interior da unidade a partir das '
                          '{h_ini}, utilizando fones de ouvido para música, filmes e jogos após esse horário',
                obrig_rte='comunicar diretamente ao REQUERIDO, de forma cordial, eventual reincidência, antes de '
                          'recorrer à administração do condomínio',
                prazo='As obrigações previstas na Cláusula 2ª entram em vigor na data de assinatura deste termo e '
                      'valem por prazo indeterminado.',
            ),
            dict(
                resposta='Agradeço por me avisar sobre a música à noite e entendo que isso atrapalha o seu descanso. '
                         'Vou afastar a caixa de som {da_divisa} e desligar o som às {h_ini}, e conto com você para '
                         'mantermos a boa convivência.',
                resumo_resposta='comprometeu-se a afastar a caixa de som {da_divisa} e a desligar o som às {h_ini}',
                proposta='Proponho que a {un_req} afaste a caixa de som {da_divisa_neutra} e encerre a música às '
                         '{h_ini}, conforme o {art_silencio}. Em ocasiões especiais, o morador avisará os vizinhos com '
                         'antecedência, sem ultrapassar o horário de silêncio, e o requerente avisará diretamente se o '
                         'som voltar a incomodar.',
                resumo_proposta='afastamento da caixa de som e encerramento da música às {h_ini}',
                objeto='o encerramento da música na {un_req} às {h_ini} e o afastamento da caixa de som '
                       '{da_divisa_neutra}',
                obrig_req='afastar a caixa de som {da_divisa_neutra} e encerrar a música às {h_ini}, conforme o '
                          '{art_silencio}, avisando os vizinhos com antecedência em ocasiões especiais, sem prejuízo do '
                          'horário de silêncio',
                obrig_rte='avisar diretamente o REQUERIDO caso o som volte a ultrapassar os limites da unidade, '
                          'buscando o diálogo antes de envolver a administração',
                prazo='O reposicionamento da caixa de som será feito em até 3 (três) dias a contar da assinatura '
                      'deste termo; as demais obrigações têm vigência imediata.',
            ),
        ],
        parciais=[
            dict(texto='Entendo que o som tem incomodado à noite e agradeço o aviso. Durante a semana posso baixar o '
                       'volume às {h_ini}, mas às sextas costumo receber a família e nem sempre consigo encerrar tão '
                       'cedo, e sigo aberto a conversarmos.',
                 resumo='afirmou que pode baixar o volume às {h_ini} durante a semana, mas não às sextas-feiras, '
                        'quando recebe a família'),
            dict(texto='Compreendo sua reclamação sobre o barulho à noite e vou baixar o volume da TV. Já as '
                       'conversas na {area_ext} me parecem normais e acho difícil controlar tudo depois das {h_ini}, '
                       'mas estou à disposição para encontrarmos um meio-termo.',
                 resumo='aceitou baixar o volume da TV, mas considerou normais as conversas na {area_ext} após as '
                        '{h_ini}'),
        ],
        negativas=[
            dict(texto='Entendo que você se incomodou com o barulho, mas não acredito que ele venha da minha casa, '
                       'pois aqui dormimos cedo e não usamos som à noite. Acho que vale verificar outros vizinhos e '
                       'sigo à disposição para conversarmos.',
                 resumo='negou que o barulho venha de sua unidade e sugeriu verificar outros vizinhos'),
            dict(texto='Recebi sua mensagem sobre o barulho depois das {h_ini}, mas não vejo exagero, já que mantenho '
                       'o som em volume normal e nunca passo da meia-noite. Prefiro que o síndico avalie a situação, '
                       'sempre com respeito entre nós.',
                 resumo='afirmou manter o som em volume normal e preferiu que o síndico avaliasse a situação'),
        ],
        relato='o barulho de som, televisão e conversas vindo da {un_req} após as {h_ini}, em desacordo com o horário '
               'de silêncio do {art_silencio}',
        pontos=['As partes reconhecem a importância do horário de silêncio previsto no {art_silencio}.'],
        pendentes=['Horário a partir do qual o volume será reduzido, inclusive nos fins de semana.',
                   'Forma de comunicação entre as partes em caso de reincidência.'],
        recomendacoes=['Orientar formalmente a {un_req} sobre o horário de silêncio previsto no {art_silencio}.',
                       'Persistindo o problema, registrar as ocorrências com data e horário e aplicar as medidas do '
                       '{art_penalidades}.'],
    ),
    dict(
        chave='latidos', peso=10, tipos=('ap', 'casa'), alvo={'ap': 'perto', 'casa': 'vizinho'}, horario='dia',
        topicos=('animais',), art='animais', sossego=True, assunto='os latidos do cachorro',
        reclamacoes=[
            'Peço sua atenção aos latidos frequentes do cachorro da sua {casa_ou_unidade}, principalmente quando ele '
            'fica sozinho durante o dia. O barulho tem atrapalhado meu trabalho em casa, e o {art_animais} prevê que '
            'os animais não perturbem o sossego dos vizinhos.',
            'Solicito providências quanto aos latidos constantes do seu cachorro, que se repetem por longos períodos, '
            'inclusive depois das {h_ini}. Entendo que animais latem, mas o {art_animais} exige que eles não '
            'comprometam o sossego dos demais moradores.',
            'Gostaria de pedir ajuda com os latidos do seu cachorro, que começam cedo pela manhã e se estendem por '
            'horas quando não há ninguém em casa. Tenho um bebê pequeno, e o barulho tem atrapalhado o sono dele.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo que os latidos têm incomodado e agradeço por me avisar com educação. Vou procurar um '
                         'adestrador e deixar o cachorro na creche canina nos dias em que passo o dia fora, e sigo à '
                         'disposição para mantermos a boa convivência.',
                resumo_resposta='comprometeu-se a procurar um adestrador e a deixar o cachorro em creche canina nos '
                                'dias de ausência',
                proposta='Proponho que o tutor da {un_req} busque avaliação de um adestrador nas próximas duas semanas '
                         'e deixe o cachorro em creche canina ou com alguém de confiança nos dias de ausência '
                         'prolongada, conforme o {art_animais}. O requerente avisará diretamente se os latidos '
                         'persistirem após esse período.',
                resumo_proposta='avaliação de adestrador em duas semanas e creche canina nos dias de ausência '
                                'prolongada',
                objeto='a redução dos latidos do cão mantido na {un_req}, em observância ao {art_animais}',
                obrig_req='buscar orientação de adestrador e, nos dias de ausência prolongada, deixar o animal em '
                          'creche canina ou sob os cuidados de terceiros, evitando que permaneça sozinho por longos '
                          'períodos',
                obrig_rte='informar diretamente ao REQUERIDO, com cordialidade, caso os latidos persistam após o prazo '
                          'previsto na Cláusula 3ª',
                prazo='O REQUERIDO terá 15 (quinze) dias, a contar da assinatura deste termo, para iniciar o '
                      'acompanhamento com adestrador; a medida relativa às ausências prolongadas tem vigência imediata.',
                fin='Os custos com adestrador e creche canina serão suportados exclusivamente pelo REQUERIDO, sem '
                    'qualquer ônus ao REQUERENTE ou ao condomínio.',
            ),
            dict(
                resposta='Compreendo o incômodo com os latidos e peço desculpas pelo transtorno. Vou deixar o cachorro '
                         'na área interna à noite, longe {da_divisa_curta}, e passear com ele antes de sair, e fico à '
                         'disposição se continuar incomodando.',
                resumo_resposta='comprometeu-se a manter o cachorro na área interna à noite e a passear com ele antes '
                                'de sair',
                proposta='Proponho que o cachorro da {un_req} permaneça na área interna à noite, longe '
                         '{da_divisa_curta}, e que o tutor passeie com ele e deixe brinquedos antes de sair. Se em 15 '
                         'dias os latidos continuarem, as partes voltarão a conversar pela plataforma antes de envolver '
                         'a administração, conforme o {art_mediacao}.',
                resumo_proposta='cachorro na área interna à noite, passeios antes das saídas e nova conversa em 15 dias',
                objeto='a adoção de medidas para reduzir os latidos do cão da {un_req}, conforme o {art_animais}',
                obrig_req='manter o animal na área interna da unidade durante a noite, longe {da_divisa_curta}, e '
                          'adotar passeios e brinquedos antes de suas saídas, de modo a reduzir os latidos',
                obrig_rte='aguardar o período de adaptação previsto na Cláusula 3ª e, persistindo o problema, retomar '
                          'o diálogo diretamente com o REQUERIDO',
                prazo='As medidas têm início imediato, com período de adaptação de 15 (quinze) dias, após o qual as '
                      'partes avaliarão o resultado.',
            ),
        ],
        parciais=[
            dict(texto='Entendo que os latidos incomodam e agradeço o aviso. Vou tentar passear mais com ele antes de '
                       'sair, mas no momento não tenho condições de pagar creche ou adestrador, e espero que possamos '
                       'encontrar uma solução juntos.',
                 resumo='dispôs-se a passear mais com o cachorro, mas disse não ter condições de pagar creche ou '
                        'adestrador'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre os latidos, mas meu cachorro passa a maior parte do dia comigo e '
                       'quase não late, então acredito que o barulho venha de outra casa. Continuo à disposição para '
                       'conversarmos com calma.',
                 resumo='afirmou que o cachorro quase não late e que o barulho deve vir de outra unidade'),
        ],
        relato='latidos frequentes e prolongados do cachorro da {un_req}, especialmente quando o animal fica sozinho',
        pontos=['As partes concordam que o bem-estar do animal e o sossego dos vizinhos devem ser preservados.'],
        pendentes=['Medidas concretas para reduzir os latidos nos períodos de ausência do tutor.',
                   'Prazo para avaliação dos resultados.'],
        recomendacoes=['Orientar o tutor da {un_req} sobre o {art_animais}, sugerindo adestramento ou creche canina.',
                       'Pedir ao requerente que registre os horários dos latidos, para subsidiar eventual aplicação do '
                       '{art_penalidades}.'],
    ),
    dict(
        chave='vaga', peso=9, tipos=('ap',), alvo={'ap': 'qualquer'}, horario='dia',
        topicos=('garagem',), art='garagem', assunto='o uso da {vaga}',
        reclamacoes=[
            dict(texto='Solicito que seu veículo deixe de ser estacionado na {vaga}, que pertence à minha unidade. Isso '
                       'já ocorreu algumas vezes nesta semana e me obrigou a parar em local inadequado; o {art_garagem} '
                       'determina o uso exclusivo das vagas por cada unidade.', res=[0], parc=[0], neg=[0]),
            dict(texto='Peço que o seu carro seja estacionado dentro dos limites da sua vaga, pois ele tem ocupado parte '
                       'da {vaga}, que é minha, dificultando a manobra e a abertura das portas. O {art_garagem} veda a '
                       'ocupação de vaga alheia.', res=[1], parc=[1], neg=[1]),
            dict(texto='Gostaria de pedir que a moto da sua unidade não seja mais deixada na {vaga}, que é de uso '
                       'exclusivo do meu apartamento, conforme o {art_garagem}. Na última semana precisei esperar para '
                       'conseguir estacionar.', res=[0], parc=[0], neg=[0]),
        ],
        resolucoes=[
            dict(
                resposta='Entendo seu incômodo com o uso da {vaga} e peço desculpas, pois achei que estava livre por '
                         'ser de visitante. A partir de agora vou usar apenas a minha vaga e orientar minha família a '
                         'fazer o mesmo, e sigo à disposição.',
                resumo_resposta='comprometeu-se a usar apenas a própria vaga e a orientar a família',
                proposta='Proponho que a {un_req} utilize exclusivamente a própria vaga, conforme o {art_garagem}, e '
                         'oriente familiares e visitantes a não ocupar a {vaga}. Se precisar eventualmente de uma vaga '
                         'extra, o morador pedirá autorização prévia ao requerente.',
                resumo_proposta='uso exclusivo da própria vaga e pedido de autorização para uso eventual da {vaga}',
                objeto='o uso correto das vagas de garagem, cessando a ocupação da {vaga}, de uso exclusivo da '
                       '{un_rte}, conforme o {art_garagem}',
                obrig_req='estacionar seus veículos exclusivamente na vaga vinculada à sua unidade e orientar '
                          'familiares e visitantes a não ocupar a {vaga}',
                obrig_rte='informar ao REQUERIDO, de forma cordial, eventual nova ocupação indevida, antes de acionar '
                          'a administração',
                prazo='Vigência imediata, a partir da assinatura deste termo, por prazo indeterminado.',
            ),
            dict(
                resposta='Compreendo que meu carro tem ocupado parte da sua vaga e entendo o transtorno nas manobras. '
                         'Vou estacionar mais próximo da parede e com mais cuidado para respeitar a faixa, e agradeço '
                         'pela paciência.',
                resumo_resposta='comprometeu-se a estacionar dentro da faixa demarcada',
                proposta='Proponho que o morador da {un_req} estacione rente à parede e dentro da faixa demarcada, '
                         'conforme o {art_garagem}. Se o veículo não couber sem invadir a {vaga}, as partes pedirão à '
                         'administração a repintura das faixas ou a avaliação de uma troca de vagas.',
                resumo_proposta='estacionamento dentro da faixa e, se necessário, repintura das faixas ou troca de '
                                'vagas',
                objeto='o respeito aos limites da {vaga}, vinculada à {un_rte}, conforme o {art_garagem}',
                obrig_req='estacionar seu veículo dentro da faixa demarcada da própria vaga, sem invadir a {vaga}, e, '
                          'caso isso não seja possível, solicitar à administração a avaliação de troca de vaga',
                obrig_rte='colaborar com eventual pedido de repintura das faixas ou de troca de vagas junto à '
                          'administração',
                prazo='Vigência imediata. Eventual pedido de repintura ou de troca de vagas será apresentado à '
                      'administração em até 15 (quinze) dias, se necessário.',
            ),
        ],
        parciais=[
            dict(texto='Entendo seu incômodo com a vaga e vou pedir às minhas visitas que não estacionem mais lá. Às '
                       'vezes, porém, chego tarde com compras e paro rapidamente na {vaga}, o que não me parece '
                       'atrapalhar, e sigo aberto a conversar.',
                 resumo='aceitou orientar as visitas, mas defendeu paradas rápidas na {vaga} ao chegar com compras'),
            dict(texto='Entendo o incômodo e vou tentar estacionar mais perto da parede. Meu carro, porém, é grande e a '
                       'vaga é estreita, então nem sempre consigo ficar totalmente dentro da faixa, e sigo aberto a '
                       'conversar.',
                 resumo='aceitou estacionar mais perto da parede, mas disse que o carro nem sempre cabe dentro da faixa'),
        ],
        negativas=[
            dict(texto='Entendo seu incômodo com a questão da {vaga}, mas não pretendo deixar de usá-la, pois o uso '
                       'foi combinado com o antigo proprietário da sua unidade. Acredito que a situação está '
                       'regularizada e sigo à disposição para conversarmos.',
                 resumo='recusou-se a deixar de usar a {vaga}, alegando um combinado com o antigo proprietário da '
                        'unidade'),
            dict(texto='Recebi sua mensagem, mas meu carro fica dentro da faixa da minha vaga, e acredito que a '
                       'dificuldade de manobra venha da posição da coluna da garagem. Sigo à disposição para '
                       'conversarmos.',
                 resumo='afirmou que o carro fica dentro da faixa e atribuiu a dificuldade de manobra à coluna da '
                        'garagem'),
        ],
        relato='o uso indevido da {vaga}, de uso exclusivo da {un_rte}, por veículos da {un_req}',
        pontos=['As partes reconhecem que as vagas são de uso exclusivo de cada unidade, conforme o {art_garagem}.'],
        pendentes=['Cessação do uso da {vaga} pela {un_req}.',
                   'Orientação a familiares e visitantes sobre o uso das vagas.'],
        recomendacoes=['Verificar na administração o registro de vinculação da {vaga} e comunicar formalmente a '
                       '{un_req}.',
                       'Em caso de reincidência, aplicar as medidas do {art_penalidades}.'],
    ),
    dict(
        chave='garagem_casa', peso=7, tipos=('casa',), alvo={'casa': 'vizinho'}, horario='dia',
        topicos=('vias',), art='vias', assunto='os carros parados em frente à garagem',
        reclamacoes=[
            'Peço que os seus veículos e os das suas visitas não sejam estacionados em frente à garagem da minha casa, '
            'pois isso tem impedido a entrada e a saída do meu carro. O {art_vias} proíbe estacionar nas vias '
            'internas obstruindo a entrada de garagens.',
            'Solicito que o carro da sua casa deixe de ser estacionado sobre a calçada em frente ao meu portão, o que '
            'tem me obrigado a manobrar com risco ao sair. O {art_vias} veda estacionar obstruindo garagens e calçadas.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo o transtorno com os carros parados em frente à sua garagem e peço desculpas. Vou '
                         'orientar minhas visitas a usar o estacionamento de visitantes e não deixarei mais o meu carro '
                         'na frente do seu portão, e sigo à disposição.',
                resumo_resposta='comprometeu-se a orientar as visitas a usar o estacionamento de visitantes e a não '
                                'parar diante do portão vizinho',
                proposta='Proponho que a {un_req} mantenha seus veículos dentro do lote e oriente as visitas a usar o '
                         'estacionamento de visitantes, conforme o {art_vias}, deixando sempre livre a frente da '
                         'garagem da {un_rte}. Em dias de festa, o morador avisará o vizinho com antecedência.',
                resumo_proposta='veículos dentro do lote, visitas no estacionamento de visitantes e frente da garagem '
                                'sempre livre',
                objeto='a desobstrução da entrada da garagem da {un_rte}, conforme o {art_vias}',
                obrig_req='manter seus veículos no interior do lote e orientar as visitas a utilizar o estacionamento '
                          'de visitantes, deixando sempre livre a entrada da garagem da {un_rte}',
                obrig_rte='comunicar ao REQUERIDO, de forma cordial, eventual nova obstrução, antes de acionar a '
                          'portaria',
                prazo='Vigência imediata, a partir da assinatura deste termo.',
            ),
        ],
        parciais=[
            dict(texto='Entendo o incômodo com os carros na frente da sua garagem e vou pedir às visitas que '
                       'estacionem em outro lugar. Meu segundo carro, porém, não cabe dentro do lote e às vezes '
                       'preciso deixá-lo na rua, mas estou aberto a conversar.',
                 resumo='aceitou orientar as visitas, mas disse precisar deixar o segundo carro na rua por falta de '
                        'espaço no lote'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre os carros em frente à sua garagem, mas estaciono na rua em frente à '
                       'minha própria casa e nunca bloqueei seu portão. Acredito que há um mal-entendido e sigo à '
                       'disposição para conversarmos.',
                 resumo='negou ter bloqueado o portão vizinho e afirmou estacionar apenas em frente à própria casa'),
        ],
        relato='veículos da {un_req} e de suas visitas estacionados em frente à garagem da {un_rte}, dificultando a '
               'entrada e a saída',
        pontos=['As partes concordam que a entrada das garagens deve permanecer livre, conforme o {art_vias}.'],
        pendentes=['Local de estacionamento dos veículos excedentes da {un_req}.', 'Orientação às visitas.'],
        recomendacoes=['Reforçar junto à portaria a orientação sobre o estacionamento de visitantes.',
                       'Notificar a {un_req} sobre o {art_vias} e, havendo reincidência, aplicar o {art_penalidades}.'],
    ),
    dict(
        chave='infiltracao', peso=8, tipos=('ap',), alvo={'ap': 'acima'}, horario='dia',
        topicos=('vazamentos',), art='vazamentos', vistoria=True, assunto='a infiltração no teto',
        reclamacoes=[
            'Solicito que seja verificado um possível vazamento na sua unidade, pois surgiu uma mancha de infiltração '
            'no teto do meu banheiro, logo abaixo do seu. A mancha tem aumentado nas últimas semanas, e o '
            '{art_vazamentos} atribui ao morador o reparo de vazamentos originados em sua unidade.',
            'Peço que verifique a vedação do box e os ralos do seu banheiro, pois há infiltração com gotejamento no '
            'teto do meu, logo abaixo. O problema já danificou a pintura e o forro de gesso, e o {art_vazamentos} '
            'prevê o reparo pelo morador da unidade de origem.',
            'Peço que verifique os registros e a descarga do seu banheiro, pois o teto do meu banheiro, logo abaixo, '
            'tem gotejado e o gesso começou a estufar. O {art_vazamentos} atribui ao morador da unidade de origem o '
            'reparo do vazamento.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo sua preocupação com a infiltração no seu teto e agradeço por me avisar. Vou chamar um '
                         'encanador nesta semana para encontrar o vazamento e, se a origem for aqui, assumo o reparo do '
                         'seu teto, e sigo à disposição.',
                resumo_resposta='comprometeu-se a chamar um encanador e a custear o reparo do teto se a origem '
                                'estiver em sua unidade',
                proposta='Proponho que a {un_req} contrate encanador em até 7 dias para localizar a origem do '
                         'vazamento, com acesso combinado à {un_rte}. Confirmada a origem, o morador de cima corrige o '
                         'vazamento e custeia o reparo do teto, conforme o {art_vazamentos}. Se a origem for a '
                         'tubulação comum, a questão vai à administração.',
                resumo_proposta='vistoria por encanador em 7 dias e reparo do vazamento e do teto pelo responsável '
                                'pela origem',
                objeto='a identificação e o reparo do vazamento que causa infiltração no teto da {un_rte}, situada '
                       'logo abaixo da {un_req}, nos termos do {art_vazamentos}',
                obrig_req='contratar profissional habilitado para localizar a origem do vazamento e, confirmada a '
                          'origem em sua unidade, realizar o reparo necessário e custear a recuperação do teto e da '
                          'pintura da {un_rte}',
                obrig_rte='permitir o acesso do profissional à sua unidade, em dia e horário previamente combinados, '
                          'para a vistoria e o reparo',
                prazo='A vistoria será realizada em até 7 (sete) dias e o reparo do vazamento concluído em até 20 '
                      '(vinte) dias, contados da assinatura deste termo; a recuperação do teto será feita em até 10 '
                      '(dez) dias após cessada a infiltração.',
                fin='Confirmada a origem do vazamento na {un_req}, as despesas com o reparo hidráulico e com a '
                    'recuperação do teto e da pintura da {un_rte} correrão integralmente por conta do REQUERIDO. Se a '
                    'origem for a tubulação comum do edifício, as despesas caberão ao condomínio.',
            ),
            dict(
                resposta='Compreendo o transtorno com a mancha no seu teto e agradeço o aviso. Vou refazer o rejunte e '
                         'a vedação do box nos próximos dias e sigo à disposição caso a mancha continue crescendo '
                         'depois disso.',
                resumo_resposta='comprometeu-se a refazer o rejunte e a vedação do box',
                proposta='Proponho que a {un_req} refaça o rejunte e a vedação do box em até 10 dias. Se após 15 dias a '
                         'infiltração persistir, será feita vistoria com encanador, e quem der origem ao vazamento '
                         'arcará com o reparo do teto da {un_rte}, conforme o {art_vazamentos}.',
                resumo_proposta='rejunte e vedação refeitos em 10 dias e vistoria com encanador se a infiltração '
                                'persistir',
                objeto='a eliminação da infiltração que atinge o teto da {un_rte}, mediante reparos de vedação na '
                       '{un_req}, nos termos do {art_vazamentos}',
                obrig_req='refazer o rejunte e a vedação do box do banheiro de sua unidade e, persistindo a '
                          'infiltração, contratar vistoria com encanador, arcando com o reparo do teto da {un_rte} caso '
                          'a origem seja confirmada em sua unidade',
                obrig_rte='acompanhar a evolução da mancha e informar ao REQUERIDO o resultado após o prazo previsto '
                          'na Cláusula 3ª, permitindo o acesso para vistoria se necessário',
                prazo='O rejunte e a vedação serão refeitos em até 10 (dez) dias. Persistindo a infiltração 15 '
                      '(quinze) dias após a conclusão, a vistoria será realizada em até 7 (sete) dias.',
                fin='As despesas com os reparos na {un_req} serão custeadas pelo REQUERIDO. Confirmada a origem em sua '
                    'unidade, também caberá a ele o custo da recuperação do teto da {un_rte}.',
            ),
        ],
        parciais=[
            dict(texto='Entendo a preocupação com a infiltração e vou pedir que um encanador verifique o meu '
                       'banheiro. Só não acho justo pagar o conserto do seu teto antes de saber se o problema vem '
                       'mesmo daqui, e sigo à disposição para conversarmos.',
                 resumo='aceitou chamar um encanador, mas não concordou em custear o reparo do teto antes de '
                        'confirmar a origem'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre a infiltração, mas reformei meu banheiro há pouco tempo, com '
                       'impermeabilização nova, e não acredito que o vazamento venha daqui. Acho melhor a '
                       'administração verificar a tubulação do prédio, e sigo à disposição.',
                 resumo='afirmou ter reformado o banheiro recentemente e atribuiu o problema à tubulação do prédio'),
        ],
        relato='uma infiltração no teto da {un_rte}, com suspeita de origem na {un_req}, situada logo acima',
        pontos=['As partes concordam que é necessário identificar a origem da infiltração.'],
        pendentes=['Vistoria técnica para identificar a origem do vazamento.',
                   'Responsabilidade pelo reparo do teto e da pintura da {un_rte}.'],
        recomendacoes=['Agendar vistoria técnica nas duas unidades, com laudo sobre a origem do vazamento.',
                       'Aplicar o {art_vazamentos} conforme o resultado da vistoria.'],
    ),
    dict(
        chave='obra', peso=8, tipos=('ap', 'casa'), alvo={'ap': 'perto', 'casa': 'vizinho'}, horario='dia',
        topicos=('obras',), art='obras', sossego=True, assunto='a obra fora do horário',
        reclamacoes={
            'ap': [
                'Peço que os serviços da reforma na sua unidade respeitem o horário permitido pelo {art_obras}, de '
                'segunda a sexta, das {obra_ini} às {obra_fim}. Nos últimos dias houve uso de furadeira e marteladas '
                'fora desse horário, inclusive no domingo.',
                'Solicito que a reforma da sua unidade seja realizada nos horários previstos no {art_obras}. Desde a '
                'semana passada há barulho de quebra de piso antes das {obra_ini}, o que tem acordado a minha família.',
            ],
            'casa': [
                'Peço que a obra da sua casa siga os horários do {art_obras}, pois os trabalhadores têm começado antes '
                'das {obra_ini} e trabalhado aos domingos, com serra e betoneira ligadas.',
                'Solicito atenção ao horário da obra na sua casa, que tem seguido até depois das {obra_fim} e começado '
                'cedo aos fins de semana, com uso de serra elétrica. O {art_obras} limita os serviços aos horários '
                'definidos pela administração.',
            ],
        },
        resolucoes=[
            dict(
                resposta='Entendo o incômodo com o barulho da reforma fora do horário e peço desculpas pelo transtorno. '
                         'Vou orientar a equipe a trabalhar só das {obra_ini} às {obra_fim} em dias úteis, sem serviços '
                         'no domingo, e agradeço pela compreensão.',
                resumo_resposta='comprometeu-se a orientar a equipe a trabalhar apenas no horário permitido, sem '
                                'serviços aos domingos',
                proposta='Proponho que a obra da {un_req} seja executada somente nos horários do {art_obras}, com os '
                         'serviços mais ruidosos concentrados entre 9h e 16h e sem trabalho aos domingos. O morador '
                         'informará ao requerente a data prevista de término, e eventuais excessos serão comunicados '
                         'diretamente.',
                resumo_proposta='obra apenas no horário do regimento, serviços ruidosos entre 9h e 16h e aviso da '
                                'data de término',
                objeto='a adequação dos horários da obra na {un_req} ao disposto no {art_obras}',
                obrig_req='orientar a equipe contratada a executar os serviços exclusivamente nos dias e horários '
                          'previstos no {art_obras}, sem trabalhos aos domingos e feriados, e informar ao REQUERENTE a '
                          'previsão de término da obra',
                obrig_rte='comunicar diretamente ao REQUERIDO eventuais serviços fora do horário, para pronta correção',
                prazo='Vigência imediata, até a conclusão da obra, prevista pelo REQUERIDO para os próximos 30 '
                      '(trinta) dias.',
            ),
        ],
        parciais=[
            dict(texto='Entendo que o barulho da obra incomoda e vou pedir aos pedreiros que não trabalhem no domingo. '
                       'Mas preciso manter o início às {obra_cedo} para terminar dentro do prazo do contrato, e sigo à '
                       'disposição para conversarmos.',
                 resumo='aceitou suspender os serviços aos domingos, mas pretende manter o início às {obra_cedo} para '
                        'cumprir o prazo da obra'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre a obra, mas a equipe tem cumprido o horário combinado com a '
                       'administração, que autorizou a reforma. Não vejo irregularidade, mas sigo à disposição para '
                       'conversarmos com calma.',
                 resumo='afirmou que a equipe cumpre o horário autorizado pela administração e não reconheceu '
                        'irregularidade'),
        ],
        relato='barulho da obra na {un_req} fora dos horários permitidos pelo {art_obras}',
        pontos=['As partes reconhecem que a obra deve observar os horários do {art_obras}.'],
        pendentes=['Cumprimento dos horários de obra, inclusive nos fins de semana.', 'Previsão de término da obra.'],
        recomendacoes=['Verificar a comunicação da obra à administração e orientar a {un_req} sobre os horários do '
                       '{art_obras}.',
                       'Em caso de reincidência, aplicar as medidas do {art_penalidades}.'],
    ),
    dict(
        chave='fumaca', peso=5, tipos=('ap',), alvo={'ap': 'abaixo'}, horario='noite',
        topicos=('fumo',), art='fumo', sossego=True, assunto='a fumaça de cigarro',
        reclamacoes=[
            'Peço que o hábito de fumar na varanda seja reconsiderado, pois a fumaça do cigarro sobe e entra no meu '
            'apartamento, logo acima, inclusive à noite. Tenho uma criança com asma em casa, e o {art_fumo} pede que '
            'a fumaça não atinja as unidades vizinhas.',
            'Solicito atenção à fumaça de cigarro que vem da sua varanda e entra nos quartos do meu apartamento, no '
            'andar de cima, várias vezes ao dia. Também tenho encontrado bitucas na minha varanda, o que contraria o '
            '{art_fumo}.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo o incômodo com a fumaça que sobe para o seu apartamento e lamento o transtorno. Vou '
                         'deixar de fumar na varanda e passar a fumar fora do prédio, longe das janelas, e agradeço por '
                         'me avisar.',
                resumo_resposta='comprometeu-se a deixar de fumar na varanda e a fumar fora do prédio',
                proposta='Proponho que o morador da {un_req} deixe de fumar na varanda e nas janelas, passando a fumar '
                         'fora do edifício, conforme o {art_fumo}, e que não descarte cinzas ou bitucas pela varanda. '
                         'O requerente avisará diretamente se a fumaça voltar a entrar em seu apartamento.',
                resumo_proposta='deixar de fumar na varanda e nas janelas, fumando fora do edifício',
                objeto='a eliminação da fumaça de cigarro proveniente da varanda da {un_req}, que atinge a {un_rte}, '
                       'em observância ao {art_fumo}',
                obrig_req='não fumar na varanda nem nas janelas de sua unidade, passando a fumar fora do edifício, e '
                          'não descartar cinzas ou bitucas pela varanda',
                obrig_rte='comunicar diretamente ao REQUERIDO, de forma cordial, caso a fumaça volte a atingir sua '
                          'unidade',
                prazo='Vigência imediata, a partir da assinatura deste termo, por prazo indeterminado.',
            ),
            dict(
                resposta='Entendo o incômodo com a fumaça e não quero prejudicar ninguém, por isso vou deixar de fumar '
                         'na varanda à noite e pela manhã, quando vocês estão em casa. Nos outros horários fico no '
                         'canto mais distante das suas janelas e sigo à disposição.',
                resumo_resposta='comprometeu-se a não fumar na varanda à noite e pela manhã e a ficar longe das '
                                'janelas vizinhas nos demais horários',
                proposta='Proponho que o morador da {un_req} não fume na varanda das 19h às 9h, fumando fora do '
                         'edifício nesse período, conforme o {art_fumo}. Nos demais horários, fumará no ponto mais '
                         'distante das janelas da {un_rte} e não descartará bitucas pela varanda.',
                resumo_proposta='não fumar na varanda das 19h às 9h e ficar longe das janelas vizinhas nos demais '
                                'horários',
                objeto='a redução da fumaça de cigarro que atinge a {un_rte}, proveniente da varanda da {un_req}, '
                       'conforme o {art_fumo}',
                obrig_req='não fumar na varanda de sua unidade entre 19h e 9h e, nos demais horários, fumar no ponto '
                          'mais distante das janelas da {un_rte}, sem descartar cinzas ou bitucas pela varanda',
                obrig_rte='informar diretamente ao REQUERIDO eventual descumprimento, buscando sempre o diálogo',
                prazo='Vigência imediata, a partir da assinatura deste termo.',
            ),
        ],
        parciais=[
            dict(texto='Compreendo que a fumaça incomoda e não quero prejudicar ninguém, então posso evitar fumar na '
                       'varanda à noite. Durante o dia, porém, é o único lugar em que posso fumar, porque moro com '
                       'minha mãe idosa, e estou aberto a conversar.',
                 resumo='aceitou evitar fumar na varanda à noite, mas disse que durante o dia não tem outro lugar '
                        'para fumar'),
        ],
        negativas=[
            dict(texto='Entendo seu incômodo com a fumaça, mas a varanda faz parte do meu apartamento e não pretendo '
                       'deixar de fumar nela, já que o regimento só proíbe o cigarro nas áreas comuns. Mesmo assim, '
                       'sigo à disposição para conversarmos com respeito.',
                 resumo='recusou-se a deixar de fumar na varanda, argumentando que o regimento só proíbe o cigarro '
                        'nas áreas comuns'),
        ],
        relato='fumaça de cigarro vinda da varanda da {un_req}, logo abaixo, que entra na {un_rte}',
        pontos=['As partes reconhecem o {art_fumo} como referência para o uso das varandas.'],
        pendentes=['Horários e locais em que o requerido poderá fumar sem atingir a unidade de cima.',
                   'Descarte de bitucas pela varanda.'],
        recomendacoes=['Orientar a {un_req} sobre o {art_fumo}, em especial quanto à fumaça e às bitucas que atingem '
                       'unidades vizinhas.',
                       'Promover nova conversa entre as partes para definir horários, com acompanhamento da '
                       'administração.'],
    ),
    dict(
        chave='lixo', peso=5, tipos=('ap', 'casa'), alvo={'ap': 'mesmo_andar', 'casa': 'vizinho'}, horario='dia',
        topicos=('lixo',), art='lixo',
        assunto={'ap': 'o lixo deixado no corredor', 'casa': 'o lixo fora do horário de coleta'},
        reclamacoes={
            'ap': [
                'Peço que os sacos de lixo da sua unidade não sejam deixados no corredor do andar, pois têm ficado ali '
                'durante a noite, com mau cheiro e atraindo baratas. O {art_lixo} determina que o lixo seja levado '
                'fechado {lixo_ao}.',
                'Solicito que o lixo da sua unidade seja descartado {lixo_no}, e não no hall do andar, onde tem '
                'permanecido por horas e já vazou chorume no piso. O {art_lixo} proíbe deixar sacos de lixo nos '
                'corredores.',
            ],
            'casa': [
                'Peço que os sacos de lixo da sua casa sejam colocados para coleta apenas no horário previsto no '
                '{art_lixo}, pois têm ficado na calçada de um dia para o outro e sido rasgados por gatos, espalhando '
                'lixo em frente à minha casa.',
            ],
        },
        resolucoes=[
            dict(
                resposta={
                    'ap': 'Entendo o incômodo com os sacos de lixo no corredor e peço desculpas pelo mau cheiro. A '
                          'partir de hoje vou levar o lixo direto {lixo_ao} todas as noites, sem deixar nada no hall, e '
                          'agradeço o aviso.',
                    'casa': 'Entendo o transtorno com o lixo espalhado em frente à sua casa e peço desculpas. Vou '
                            'colocar os sacos para coleta só no horário previsto e usar uma lixeira com tampa, e sigo à '
                            'disposição para o que precisar.',
                },
                resumo_resposta={
                    'ap': 'comprometeu-se a levar o lixo diretamente {lixo_ao} todas as noites',
                    'casa': 'comprometeu-se a colocar o lixo para coleta apenas no horário previsto e a usar lixeira '
                            'com tampa',
                },
                proposta={
                    'ap': 'Proponho que a {un_req} leve o lixo diretamente {lixo_ao} todos os dias, sem deixá-lo no '
                          'corredor, conforme o {art_lixo}. Em viagens ou imprevistos, o morador pedirá ajuda à '
                          'portaria ou a um familiar para o descarte.',
                    'casa': 'Proponho que a {un_req} coloque o lixo para coleta apenas no horário previsto no '
                            '{art_lixo}, usando lixeira com tampa para evitar que animais rasguem os sacos. Se o lixo '
                            'for espalhado, o próprio morador fará a limpeza da calçada.',
                },
                resumo_proposta={
                    'ap': 'descarte diário diretamente {lixo_ao}, sem deixar sacos no corredor',
                    'casa': 'lixo apenas no horário de coleta, em lixeira com tampa',
                },
                objeto={
                    'ap': 'o descarte correto do lixo da {un_req}, sem a permanência de sacos no corredor do andar, '
                          'conforme o {art_lixo}',
                    'casa': 'o descarte do lixo da {un_req} apenas nos horários de coleta, conforme o {art_lixo}',
                },
                obrig_req={
                    'ap': 'levar o lixo diretamente {lixo_ao}, em sacos bem fechados, sem deixá-lo no corredor ou no '
                          'hall do andar, ainda que por curto período',
                    'casa': 'colocar o lixo para coleta somente no horário previsto no {art_lixo}, em lixeira com '
                            'tampa, e limpar a calçada caso os sacos sejam rasgados',
                },
                obrig_rte='comunicar diretamente ao REQUERIDO eventual descumprimento, de forma cordial',
                prazo={
                    'ap': 'Vigência imediata, a partir da assinatura deste termo.',
                    'casa': 'A lixeira com tampa será providenciada em até 7 (sete) dias; as demais obrigações têm '
                            'vigência imediata.',
                },
            ),
        ],
        parciais={
            'ap': [dict(texto='Entendo o problema do lixo no corredor e vou evitar deixar os sacos durante a noite. Às '
                              'vezes, porém, saio muito cedo para trabalhar e deixo o saco por alguns minutos até '
                              'descer, e espero que possamos chegar a um acordo.',
                        resumo='aceitou não deixar o lixo no corredor à noite, mas disse que às vezes o deixa por '
                               'alguns minutos pela manhã')],
            'casa': [dict(texto='Entendo o incômodo com o lixo na calçada e vou tentar colocar os sacos mais perto do '
                                'horário da coleta. Como saio de madrugada para trabalhar, nem sempre consigo, mas '
                                'estou aberto a pensarmos juntos numa solução.',
                          resumo='disse que tentará respeitar o horário da coleta, mas que nem sempre consegue por '
                                 'sair de madrugada')],
        },
        negativas=[
            dict(texto='Recebi sua mensagem sobre o lixo, mas não costumo deixar sacos fora do lugar e acredito que '
                       'eles sejam de outro vizinho. Fico à disposição para conversarmos e esclarecermos essa situação '
                       'com tranquilidade.',
                 resumo='negou que os sacos de lixo fossem de sua unidade'),
        ],
        relato={
            'ap': 'sacos de lixo da {un_req} deixados no corredor do andar, com mau cheiro e atração de insetos',
            'casa': 'sacos de lixo da {un_req} deixados na calçada fora do horário de coleta e rasgados por animais',
        },
        pontos=['As partes concordam que o lixo deve ser descartado conforme o {art_lixo}.'],
        pendentes=['Rotina de descarte do lixo da {un_req}.', 'Medidas para evitar sujeira nas áreas comuns.'],
        recomendacoes=['Reforçar com a {un_req} e com os demais moradores as regras do {art_lixo}.',
                       'Em caso de reincidência, aplicar as medidas do {art_penalidades}.'],
    ),
    dict(
        chave='churrasqueira', peso=4, tipos=('ap', 'casa'), alvo={'ap': 'qualquer', 'casa': 'qualquer'},
        horario='noite', topicos=('salao',), art='salao', sossego=True,
        assunto='o uso da churrasqueira após as {salao_fim}',
        reclamacoes=[
            'Solicito que o uso da churrasqueira pela sua {casa_ou_unidade} seja encerrado no horário previsto no '
            '{art_salao}, até as {salao_fim}. No último sábado a reunião se estendeu bem além disso, com som alto '
            'chegando às casas e apartamentos próximos.',
            'Peço que, nas próximas reservas da churrasqueira, o som e as conversas sejam encerrados até as '
            '{salao_fim}, como determina o {art_salao}. No último fim de semana o barulho seguiu até depois da '
            'meia-noite.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo o incômodo com a churrasqueira no fim de semana e peço desculpas, pois perdemos a '
                         'noção do horário. Nas próximas reservas vou encerrar tudo até as {salao_fim} e manter o som '
                         'baixo, e agradeço pela compreensão.',
                resumo_resposta='comprometeu-se a encerrar o uso da churrasqueira até as {salao_fim} e a manter o som '
                                'baixo',
                proposta='Proponho que, nas próximas reservas, a {un_req} encerre o uso da churrasqueira até as '
                         '{salao_fim}, conforme o {art_salao}, com som em volume moderado durante todo o evento. O '
                         'morador avisará os vizinhos próximos com antecedência, e excessos serão comunicados '
                         'diretamente.',
                resumo_proposta='encerramento até as {salao_fim}, som moderado e aviso prévio aos vizinhos',
                objeto='o uso da churrasqueira pela {un_req} dentro do horário previsto no {art_salao}',
                obrig_req='encerrar o uso da churrasqueira e do som até as {salao_fim}, conforme o {art_salao}, '
                          'mantendo volume moderado e avisando os vizinhos próximos com antecedência',
                obrig_rte='comunicar diretamente ao REQUERIDO, de forma cordial, eventual excesso durante os eventos',
                prazo='Vigência imediata, aplicando-se a todas as reservas futuras da churrasqueira.',
            ),
        ],
        parciais=[
            dict(texto='Entendo que o barulho incomodou e vou manter o som mais baixo nas próximas vezes. Encerrar às '
                       '{salao_fim}, porém, é difícil quando recebo a família de fora, e espero que possamos chegar a '
                       'um meio-termo.',
                 resumo='aceitou manter o som mais baixo, mas considerou difícil encerrar às {salao_fim} quando recebe '
                        'a família'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre a churrasqueira, mas fiz a reserva corretamente e liberei o espaço '
                       'no horário combinado com a portaria. Não vejo irregularidade, mas sigo à disposição para '
                       'conversarmos.',
                 resumo='afirmou ter feito a reserva corretamente e liberado o espaço no horário'),
        ],
        relato='o uso da churrasqueira pela {un_req} além do horário do {art_salao}, com som alto',
        pontos=['As partes reconhecem o horário de uso da churrasqueira previsto no {art_salao}.'],
        pendentes=['Horário de encerramento dos eventos.', 'Volume do som durante as reservas.'],
        recomendacoes=['Reforçar com a portaria o controle do horário de encerramento das reservas.',
                       'Orientar a {un_req} sobre o {art_salao} e, havendo reincidência, aplicar o {art_penalidades}.'],
    ),
    dict(
        chave='salao_sujo', peso=3, tipos=('ap', 'casa'), alvo={'ap': 'qualquer', 'casa': 'qualquer'}, horario='dia',
        topicos=('salao',), art='salao', assunto='a limpeza do salão de festas',
        reclamacoes=[
            'Peço que, após o uso do salão de festas, o espaço seja entregue limpo, como determina o {art_salao}. '
            'Usei o salão no dia seguinte à sua reserva e encontrei lixo, louça suja e uma cadeira quebrada.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo seu incômodo com o estado do salão e peço desculpas, pois a equipe de limpeza que '
                         'contratei não apareceu. Vou ressarcir o custo da limpeza extra e consertar a cadeira, e sigo à '
                         'disposição.',
                resumo_resposta='comprometeu-se a ressarcir a limpeza extra e a consertar a cadeira danificada',
                proposta='Proponho que a {un_req} ressarça ao requerente o custo da limpeza extra do salão e '
                         'providencie o conserto da cadeira danificada, conforme o {art_salao}. Nas próximas reservas, '
                         'o morador fará a vistoria de entrega do espaço com a portaria.',
                resumo_proposta='ressarcimento da limpeza extra, conserto da cadeira e vistoria de entrega nas próximas '
                                'reservas',
                objeto='a reparação dos transtornos causados pela entrega do salão de festas sem limpeza após a '
                       'reserva da {un_req}, conforme o {art_salao}',
                obrig_req='ressarcir ao REQUERENTE o valor gasto com a limpeza extra do salão, providenciar o conserto '
                          'da cadeira danificada e, nas próximas reservas, realizar a vistoria de entrega do espaço com '
                          'a portaria',
                obrig_rte='apresentar ao REQUERIDO o comprovante do valor pago pela limpeza extra',
                prazo='O ressarcimento será feito em até 5 (cinco) dias após a apresentação do comprovante, e o '
                      'conserto da cadeira em até 15 (quinze) dias.',
                fin='O REQUERIDO pagará ao REQUERENTE o valor de R$ {valor_limpeza},00, referente à limpeza extra, por '
                    'transferência bancária ou PIX. O conserto da cadeira será custeado pelo REQUERIDO, sem ônus ao '
                    'condomínio.',
            ),
        ],
        parciais=[
            dict(texto='Entendo seu incômodo com o salão e vou conversar com a equipe que contratei, pois deixei tudo '
                       'combinado com eles. Posso consertar a cadeira, mas não acho justo pagar a limpeza que você '
                       'fez, e sigo à disposição para conversarmos.',
                 resumo='aceitou consertar a cadeira, mas não ressarcir a limpeza feita pelo requerente'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre o salão, mas entreguei o espaço limpo e a portaria fez a vistoria '
                       'sem apontar problemas. Acredito que a sujeira seja de outro uso e sigo à disposição para '
                       'esclarecermos a situação.',
                 resumo='afirmou ter entregado o salão limpo, com vistoria da portaria'),
        ],
        relato='a entrega do salão de festas sem limpeza e com uma cadeira danificada após a reserva da {un_req}',
        pontos=['As partes reconhecem a obrigação de devolver o espaço limpo, prevista no {art_salao}.'],
        pendentes=['Ressarcimento da limpeza extra realizada pelo requerente.', 'Conserto da cadeira danificada.'],
        recomendacoes=['Verificar na portaria o registro de vistoria da reserva.',
                       'Instituir vistoria obrigatória de entrega do salão, com registro fotográfico.'],
    ),
    dict(
        chave='piscina_convidados', peso=3, tipos=('ap', 'casa'), alvo={'ap': 'qualquer', 'casa': 'qualquer'},
        horario='dia', topicos=('piscina',), art='piscina', assunto='o número de convidados na piscina',
        reclamacoes=[
            'Gostaria de pedir que o número de convidados na piscina respeite o limite do {art_piscina}, de '
            '{conv_txt} convidados por unidade. No domingo havia muitos convidados da sua {casa_ou_unidade}, e outros '
            'moradores ficaram sem espaço.',
            'Solicito que os convidados da sua {casa_ou_unidade} na piscina estejam sempre acompanhados de um '
            'morador, como prevê o {art_piscina}. No último fim de semana um grupo usou a piscina sozinho, com som '
            'alto e garrafas de vidro.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo seu incômodo com o uso da piscina pelos meus convidados e peço desculpas pelo '
                         'transtorno. Nas próximas vezes vou respeitar o limite de {conv} convidados e ficar com eles o '
                         'tempo todo, e sigo à disposição.',
                resumo_resposta='comprometeu-se a respeitar o limite de {conv} convidados e a acompanhá-los na '
                                'piscina',
                proposta='Proponho que a {un_req} respeite o limite de {conv_txt} convidados por vez na piscina, '
                         'conforme o {art_piscina}, sempre acompanhados pelo morador. Para reuniões maiores, o morador '
                         'reservará o salão de festas, e eventuais excessos serão comunicados diretamente.',
                resumo_proposta='limite de {conv} convidados acompanhados pelo morador e salão para reuniões maiores',
                objeto='o uso da piscina pelos convidados da {un_req} dentro dos limites do {art_piscina}',
                obrig_req='limitar a {conv_txt} o número de convidados simultâneos na piscina, acompanhando-os durante '
                          'todo o uso, e reservar o salão de festas para reuniões maiores',
                obrig_rte='comunicar diretamente ao REQUERIDO, de forma cordial, eventual excesso, antes de acionar a '
                          'administração',
                prazo='Vigência imediata, a partir da assinatura deste termo.',
            ),
        ],
        parciais=[
            dict(texto='Entendo que a piscina estava cheia e vou ficar mais atento ao número de convidados. Só acho o '
                       'limite de {conv} pessoas muito baixo para aniversários de família, e gostaria que '
                       'conversássemos sobre isso com calma.',
                 resumo='aceitou controlar melhor os convidados, mas considerou o limite de {conv} pessoas baixo para '
                        'aniversários'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre a piscina, mas meus convidados estavam dentro do limite e '
                       'acompanhados o tempo todo. Acredito que havia visitas de outras unidades também e sigo à '
                       'disposição para conversarmos.',
                 resumo='afirmou que seus convidados estavam dentro do limite e acompanhados'),
        ],
        relato='o excesso de convidados da {un_req} na piscina, além do limite do {art_piscina}',
        pontos=['As partes reconhecem o limite de convidados previsto no {art_piscina}.'],
        pendentes=['Número de convidados nas próximas utilizações.', 'Acompanhamento dos convidados pelo morador.'],
        recomendacoes=['Reforçar com a portaria o controle de acesso de convidados à piscina.',
                       'Orientar a {un_req} sobre o {art_piscina} e, havendo reincidência, aplicar o '
                       '{art_penalidades}.'],
    ),
    dict(
        chave='criancas_bola', peso=4, tipos=('ap',), alvo={'ap': 'mesmo_andar'}, horario='dia',
        topicos=('criancas',), art='criancas', assunto='as crianças jogando bola no corredor',
        reclamacoes=[
            'Peço sua atenção às crianças da sua unidade jogando bola no corredor do andar, o que causa batidas '
            'fortes nas portas e já marcou as paredes. O {art_criancas} não permite jogar bola nos corredores e halls.',
            'Solicito que as crianças da sua unidade não joguem bola nem andem de patinete no hall do andar, '
            'principalmente à noite. O barulho chega ao meu apartamento, e o {art_criancas} reserva essas atividades '
            'à quadra e ao playground.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo sua preocupação com as crianças jogando bola no corredor e agradeço por me avisar com '
                         'calma. Vou conversar com meus filhos e levá-los para brincar na quadra, que é o lugar certo, e '
                         'conte comigo para a boa convivência.',
                resumo_resposta='comprometeu-se a orientar os filhos e a levá-los para brincar na quadra',
                proposta='Proponho que as crianças da {un_req} brinquem com bola e patinete apenas na quadra ou no '
                         'playground, conforme o {art_criancas}, sempre com um responsável por perto. O requerente '
                         'avisará diretamente os pais caso veja as crianças brincando no corredor.',
                resumo_proposta='brincadeiras com bola apenas na quadra ou no playground e aviso direto aos pais',
                objeto='o uso adequado das áreas comuns pelas crianças da {un_req}, conforme o {art_criancas}',
                obrig_req='orientar as crianças sob sua responsabilidade a brincar com bola, bicicleta ou patinete '
                          'apenas na quadra e no playground, com acompanhamento de um responsável',
                obrig_rte='comunicar diretamente aos responsáveis, e não às crianças, eventual descumprimento',
                prazo='Vigência imediata, a partir da assinatura deste termo.',
            ),
        ],
        parciais=[
            dict(texto='Entendo o incômodo com o barulho no corredor e vou pedir às crianças que não joguem bola ali. '
                       'Como a quadra fica fechada à noite, porém, às vezes elas brincam um pouco no hall, e estou '
                       'aberto a pensarmos juntos numa solução.',
                 resumo='aceitou orientar as crianças, mas disse que elas brincam no hall quando a quadra está fechada'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem, mas meus filhos só passam pelo corredor e não costumam jogar bola ali; as '
                       'marcas nas paredes já existiam. Sigo à disposição para conversarmos e esclarecermos a situação.',
                 resumo='negou que os filhos joguem bola no corredor e afirmou que as marcas já existiam'),
        ],
        relato='crianças da {un_req} jogando bola e brincando no corredor do andar, com barulho e marcas nas paredes',
        pontos=['As partes concordam que as crianças devem ter espaço adequado para brincar.'],
        pendentes=['Local e horário das brincadeiras.', 'Reparo das marcas nas paredes do corredor.'],
        recomendacoes=['Divulgar a todos os moradores o {art_criancas} e os horários da quadra e do playground.',
                       'Avaliar a ampliação do horário da quadra, para oferecer alternativa às crianças.'],
    ),
    dict(
        chave='moveis', peso=7, tipos=('ap',), alvo={'ap': 'acima'}, horario='noite',
        topicos=('silencio',), art='silencio', sossego=True, assunto='o barulho de móveis arrastados',
        reclamacoes=[
            'Peço sua atenção ao barulho de móveis sendo arrastados e de passos fortes na sua unidade, logo acima da '
            'minha, especialmente depois das {h_ini}. O {art_silencio} inclui o arrastar de móveis entre os ruídos '
            'vedados no horário de silêncio.',
            'Solicito que sejam colocados protetores de feltro nos pés das cadeiras e da mesa da sua unidade, pois o '
            'barulho de arrastar móveis chega ao meu apartamento, logo abaixo, inclusive tarde da noite.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo o incômodo com o barulho das cadeiras e dos passos à noite e peço desculpas. Vou '
                         'colocar feltros nos pés dos móveis nesta semana e usar chinelos dentro de casa depois das '
                         '{h_ini}, e fico à disposição.',
                resumo_resposta='comprometeu-se a colocar feltros nos móveis e a usar chinelos após as {h_ini}',
                proposta='Proponho que a {un_req} instale protetores de feltro nos móveis em até 7 dias e evite '
                         'arrastar móveis e usar calçados de salto após as {h_ini}, conforme o {art_silencio}. O '
                         'requerente avisará diretamente se o barulho persistir.',
                resumo_proposta='feltros nos móveis em 7 dias e nada de arrastar móveis ou usar salto após as {h_ini}',
                objeto='a redução dos ruídos de impacto e de arrastar de móveis na {un_req}, que atingem a {un_rte}, '
                       'conforme o {art_silencio}',
                obrig_req='instalar protetores de feltro nos pés de mesas e cadeiras e evitar arrastar móveis e usar '
                          'calçados de salto após as {h_ini}',
                obrig_rte='informar diretamente ao REQUERIDO, de forma cordial, caso os ruídos persistam após a '
                          'instalação dos protetores',
                prazo='Os protetores serão instalados em até 7 (sete) dias a contar da assinatura deste termo; as '
                      'demais obrigações têm vigência imediata.',
            ),
        ],
        parciais=[
            dict(texto='Entendo que o barulho incomoda e vou colocar feltros nas cadeiras. Mas tenho dois filhos '
                       'pequenos e não consigo garantir silêncio total depois das {h_ini}, e espero que possamos chegar '
                       'a um meio-termo.',
                 resumo='aceitou colocar feltros nas cadeiras, mas disse não poder garantir silêncio após as {h_ini} '
                        'por ter filhos pequenos'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre o barulho de móveis, mas aqui em casa todos os móveis já têm feltro '
                       'e costumamos dormir cedo. Acredito que o som venha de outro apartamento e sigo à disposição '
                       'para conversarmos.',
                 resumo='afirmou que os móveis já têm feltro e que o barulho deve vir de outro apartamento'),
        ],
        relato='ruídos de móveis arrastados e passos fortes na {un_req}, logo acima, inclusive no horário de silêncio '
               'do {art_silencio}',
        pontos=['As partes reconhecem que o horário de silêncio inclui o arrastar de móveis, conforme o '
                '{art_silencio}.'],
        pendentes=['Instalação de protetores nos móveis.', 'Ruídos de impacto após as {h_ini}.'],
        recomendacoes=['Orientar a {un_req} sobre o {art_silencio} e sugerir o uso de protetores de feltro e tapetes.',
                       'Em caso de reincidência, aplicar as medidas do {art_penalidades}.'],
    ),
    dict(
        chave='roupas', peso=3, tipos=('ap',), alvo={'ap': 'acima'}, horario='dia',
        topicos=('fachada',), art='fachada', assunto='as roupas estendidas na varanda',
        reclamacoes=[
            'Peço que roupas e tapetes não sejam estendidos no guarda-corpo da sua varanda, pois a água pinga na '
            'minha varanda, logo abaixo, e suja as roupas que coloco para secar. O {art_fachada} proíbe estender '
            'roupas e tapetes visíveis na fachada.',
            dict(texto='Solicito que os tapetes da sua unidade não sejam sacudidos nem estendidos na varanda, pois a '
                       'poeira e a água caem diretamente na minha varanda, no andar de baixo, como já ocorreu várias '
                       'vezes nesta semana.', parc=[1], neg=[1]),
        ],
        resolucoes=[
            dict(
                resposta='Entendo o transtorno com a água pingando na sua varanda e peço desculpas, pois não tinha '
                         'percebido. Vou comprar um varal de chão e deixar de estender roupas e tapetes no guarda-corpo, '
                         'e agradeço pela compreensão.',
                resumo_resposta='comprometeu-se a usar varal de chão e a não estender roupas e tapetes no guarda-corpo',
                proposta='Proponho que a {un_req} deixe de estender roupas e tapetes no guarda-corpo da varanda, '
                         'conforme o {art_fachada}, usando varal interno ou de chão. Tapetes serão sacudidos e lavados '
                         'apenas na área de serviço, evitando que água e poeira atinjam a {un_rte}.',
                resumo_proposta='varal interno ou de chão e limpeza de tapetes apenas na área de serviço',
                objeto='a cessação do gotejamento de água e da queda de poeira da varanda da {un_req} sobre a '
                       '{un_rte}, conforme o {art_fachada}',
                obrig_req='não estender roupas e tapetes no guarda-corpo da varanda, utilizando varal interno ou de '
                          'chão, e sacudir e lavar tapetes apenas na área de serviço',
                obrig_rte='comunicar diretamente ao REQUERIDO eventual reincidência',
                prazo='Vigência imediata, a partir da assinatura deste termo.',
            ),
        ],
        parciais=[
            dict(texto='Entendo o incômodo com a água na sua varanda e vou torcer melhor as roupas antes de estender. '
                       'Não tenho espaço para varal de chão, por isso vou continuar usando o da varanda, mas estou '
                       'aberto a pensarmos numa solução.',
                 resumo='aceitou torcer melhor as roupas, mas pretende continuar usando o varal da varanda'),
            dict(texto='Entendo o incômodo com a poeira e vou parar de sacudir os tapetes na varanda. Só preciso '
                       'estendê-los ali para secar depois de lavar, porque não tenho outro lugar, mas estou aberto a '
                       'pensarmos numa solução.',
                 resumo='aceitou não sacudir os tapetes na varanda, mas disse precisar estendê-los ali para secar'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem, mas minhas roupas ficam no varal interno da área de serviço, e não na '
                       'varanda. Acredito que a água venha de outro apartamento e sigo à disposição para conversarmos.',
                 resumo='afirmou secar as roupas apenas na área de serviço'),
            dict(texto='Recebi sua mensagem, mas não costumo sacudir tapetes na varanda, e a limpeza aqui de casa é '
                       'feita na área de serviço. Acredito que a poeira venha de outro andar e sigo à disposição para '
                       'conversarmos.',
                 resumo='negou sacudir tapetes na varanda e atribuiu a poeira a outro andar'),
        ],
        relato='água e poeira caindo da varanda da {un_req} sobre a varanda da {un_rte}, por roupas e tapetes '
               'estendidos no guarda-corpo',
        pontos=['As partes reconhecem a regra do {art_fachada} sobre roupas e objetos nas varandas.'],
        pendentes=['Local de secagem das roupas da {un_req}.', 'Limpeza de tapetes na varanda.'],
        recomendacoes=['Comunicar a {un_req} sobre o {art_fachada}.',
                       'Divulgar a todos os moradores a regra de uso das varandas.'],
    ),
    dict(
        chave='festa', peso=6, tipos=('ap', 'casa'), alvo={'ap': 'perto', 'casa': 'vizinho'}, horario='noite',
        topicos=('silencio',), art='silencio', sossego=True, assunto='as festas até tarde',
        reclamacoes={
            'ap': ['Peço que as festas realizadas na sua unidade respeitem o horário de silêncio do {art_silencio}, a '
                   'partir das {h_ini}. No último fim de semana a festa seguiu até a madrugada, com música alta e '
                   'convidados conversando no corredor.'],
            'casa': ['Solicito que as festas na área da piscina da sua casa sejam encerradas até as {h_ini}, conforme o '
                     '{art_silencio}. Nos últimos dois sábados o som alto foi até as 2h, e meus filhos não conseguiram '
                     'dormir.'],
        },
        resolucoes=[
            dict(
                resposta='Entendo o incômodo com a festa do fim de semana e peço desculpas, pois passamos do horário. '
                         'Nas próximas comemorações vou avisar os vizinhos antes e encerrar a música às {h_ini}, e '
                         'agradeço pela compreensão.',
                resumo_resposta='comprometeu-se a avisar os vizinhos antes das festas e a encerrar a música às '
                                '{h_ini}',
                proposta='Proponho que a {un_req} avise os vizinhos com antecedência sobre comemorações e encerre a '
                         'música alta às {h_ini}, conforme o {art_silencio}, transferindo para o salão de festas os '
                         'eventos com muitos convidados. O requerente comunicará diretamente eventuais excessos.',
                resumo_proposta='aviso prévio, música encerrada às {h_ini} e eventos maiores no salão de festas',
                objeto='a realização de comemorações na {un_req} com observância do horário de silêncio previsto no '
                       '{art_silencio}',
                obrig_req='avisar os vizinhos com antecedência sobre comemorações, encerrar a música alta às {h_ini} e '
                          'realizar no salão de festas os eventos com maior número de convidados',
                obrig_rte='comunicar diretamente ao REQUERIDO, de forma cordial, eventual excesso durante as '
                          'comemorações',
                prazo='Vigência imediata, aplicando-se a todas as comemorações futuras.',
            ),
        ],
        parciais=[
            dict(texto='Entendo que a festa passou do horário e vou avisar os vizinhos nas próximas vezes. Só não '
                       'consigo prometer encerrar tudo às {h_ini} em datas especiais, como aniversários, e espero que '
                       'possamos conversar sobre isso.',
                 resumo='aceitou avisar os vizinhos, mas não se comprometeu a encerrar às {h_ini} em datas especiais'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre a festa, mas foi um aniversário isolado, e encerramos a música antes '
                       'da meia-noite. Não vejo motivo para reclamação, mas sigo à disposição para conversarmos.',
                 resumo='afirmou que foi um aniversário isolado, encerrado antes da meia-noite'),
        ],
        relato='festas na {un_req} com música alta até a madrugada, em desacordo com o {art_silencio}',
        pontos=['As partes reconhecem o direito de comemorar, desde que respeitado o horário de silêncio.'],
        pendentes=['Horário de encerramento das festas.', 'Aviso prévio aos vizinhos.'],
        recomendacoes=['Orientar a {un_req} sobre o {art_silencio} e sugerir o uso do salão de festas para eventos '
                       'maiores.',
                       'Em caso de reincidência, aplicar as medidas do {art_penalidades}.'],
    ),
    dict(
        chave='mudanca', peso=3, tipos=('ap',), alvo={'ap': 'perto'}, horario='dia',
        topicos=('mudancas',), art='mudancas', assunto='a mudança fora do horário',
        reclamacoes=[
            dict(texto='Peço que a sua mudança siga os horários do {art_mudancas}. No sábado o transporte de móveis '
                       'continuou até a noite, ocupando o elevador e fazendo barulho no corredor.', parc=[1], neg=[0]),
            dict(texto='Solicito que, na conclusão da sua mudança, o elevador social não seja usado para transportar '
                       'móveis, pois o {art_mudancas} determina o uso do elevador de serviço, protegido, e o social '
                       'ficou com as paredes riscadas.', parc=[0], neg=[1]),
        ],
        resolucoes=[
            dict(
                resposta='Entendo o incômodo com a minha mudança e peço desculpas, pois a transportadora atrasou. O '
                         'restante dos móveis chega na próxima semana, e vou agendar com a administração no horário '
                         'permitido e pelo elevador de serviço.',
                resumo_resposta='comprometeu-se a agendar o restante da mudança dentro do horário permitido',
                proposta='Proponho que a etapa restante da mudança da {un_req} seja agendada com a administração dentro '
                         'do horário do {art_mudancas}, usando apenas o elevador de serviço protegido. Eventuais danos '
                         'ao elevador ou ao corredor causados pela mudança serão reparados pelo morador.',
                resumo_proposta='restante da mudança no horário do regimento, só pelo elevador de serviço, com reparo '
                                'de danos',
                objeto='a realização da etapa restante da mudança da {un_req} conforme o {art_mudancas}',
                obrig_req='agendar com a administração a etapa restante da mudança, dentro do horário previsto no '
                          '{art_mudancas}, utilizando exclusivamente o elevador de serviço protegido, e reparar '
                          'eventuais danos causados às áreas comuns',
                obrig_rte='comunicar à administração e ao REQUERIDO eventual descumprimento',
                prazo='A etapa restante da mudança deverá ocorrer em até 15 (quinze) dias, em data agendada com a '
                      'administração.',
                fin='Eventuais danos ao elevador ou às áreas comuns decorrentes da mudança serão reparados às expensas '
                    'do REQUERIDO, conforme o {art_mudancas}.',
            ),
        ],
        parciais=[
            dict(texto='Entendo o transtorno com a mudança e peço desculpas pelo barulho. Vou usar o elevador de '
                       'serviço daqui em diante, mas não tenho como pagar pela pintura do elevador social, que já estava '
                       'riscado, e sigo à disposição.',
                 resumo='aceitou usar o elevador de serviço, mas recusou-se a pagar pelo reparo do elevador social'),
            dict(texto='Entendo o incômodo com o barulho da mudança e peço desculpas. O restante dos móveis chega na '
                       'próxima semana, mas a transportadora só atende no fim da tarde e não consigo garantir o horário, '
                       'e sigo aberto a conversar.',
                 resumo='disse que o restante da mudança depende do horário da transportadora, no fim da tarde'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre a mudança, mas ela foi agendada e autorizada pela administração '
                       'para aquele horário. Acredito que tudo foi feito conforme as regras e sigo à disposição para '
                       'conversarmos.',
                 resumo='afirmou que a mudança foi agendada e autorizada pela administração'),
            dict(texto='Recebi sua mensagem sobre a mudança, mas usamos o elevador de serviço durante todo o transporte '
                       'dos móveis, e as marcas no elevador social já existiam antes. Sigo à disposição para '
                       'conversarmos com calma.',
                 resumo='afirmou ter usado apenas o elevador de serviço e que as marcas no elevador social já '
                        'existiam'),
        ],
        relato='a mudança da {un_req} realizada fora do horário do {art_mudancas}, com uso do elevador social',
        pontos=['As partes reconhecem as regras de mudança previstas no {art_mudancas}.'],
        pendentes=['Agendamento das próximas etapas da mudança.', 'Reparo de danos ao elevador social.'],
        recomendacoes=['Verificar com a portaria o agendamento e o horário da mudança.',
                       'Avaliar os danos ao elevador e cobrar o reparo, se for o caso, conforme o {art_mudancas}.'],
    ),
    dict(
        chave='dejetos', peso=4, tipos=('ap', 'casa'), alvo={'ap': 'qualquer', 'casa': 'vizinho'}, horario='dia',
        topicos=('animais',), art='animais', assunto='os dejetos do cachorro',
        reclamacoes={
            'ap': ['Peço que os dejetos do seu cachorro sejam recolhidos durante os passeios nas áreas comuns, como '
                   'determina o {art_animais}. Tenho encontrado sujeira no jardim próximo ao parquinho, onde as '
                   'crianças brincam.'],
            'casa': ['Solicito que os dejetos do seu cachorro sejam recolhidos durante os passeios, pois têm ficado na '
                     'calçada em frente à minha casa quase todos os dias. O {art_animais} atribui ao tutor a '
                     'responsabilidade pela limpeza.'],
        },
        resolucoes=[
            dict(
                resposta='Entendo seu incômodo com a sujeira e peço desculpas, pois quem passeia às vezes é meu filho e '
                         'vou reforçar com ele. A partir de agora vamos sempre levar saquinhos e recolher tudo, e '
                         'agradeço o aviso.',
                resumo_resposta='comprometeu-se a recolher sempre os dejetos durante os passeios',
                proposta='Proponho que o tutor da {un_req} recolha sempre os dejetos do cachorro durante os passeios, '
                         'conforme o {art_animais}, e oriente todos da casa que passeiam com o animal. O requerente '
                         'avisará diretamente se voltar a encontrar sujeira.',
                resumo_proposta='recolhimento dos dejetos em todos os passeios e orientação a quem passeia com o animal',
                objeto='o recolhimento dos dejetos do cão da {un_req} nas áreas comuns, conforme o {art_animais}',
                obrig_req='recolher os dejetos do animal em todos os passeios nas áreas comuns e orientar todos os '
                          'moradores da unidade que conduzem o animal a fazer o mesmo',
                obrig_rte='comunicar diretamente ao REQUERIDO eventual reincidência',
                prazo='Vigência imediata, a partir da assinatura deste termo.',
            ),
        ],
        parciais=[
            dict(texto='Entendo seu incômodo com a sujeira e vou reforçar com a família a importância de recolher os '
                       'dejetos. Às vezes, porém, a sujeira é de outros cachorros que passeiam por ali, e sigo à '
                       'disposição para conversarmos.',
                 resumo='aceitou reforçar a orientação com a família, mas atribuiu parte da sujeira a outros animais'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem, mas sempre recolho os dejetos do meu cachorro e levo saquinhos em todos os '
                       'passeios. Acredito que a sujeira seja de outro animal e sigo à disposição para conversarmos.',
                 resumo='afirmou recolher sempre os dejetos e atribuiu a sujeira a outro animal'),
        ],
        relato='dejetos do cachorro da {un_req} não recolhidos nas áreas comuns',
        pontos=['As partes reconhecem a responsabilidade do tutor prevista no {art_animais}.'],
        pendentes=['Recolhimento dos dejetos em todos os passeios.'],
        recomendacoes=['Divulgar a todos os tutores o {art_animais}.',
                       'Instalar dispensers de saquinhos nas áreas de passeio.'],
    ),
    dict(
        chave='galhos', peso=5, tipos=('casa',), alvo={'casa': 'vizinho'}, horario='dia',
        topicos=('arvores',), art='arvores', assunto='os galhos da árvore',
        reclamacoes=[
            'Peço que seja feita a poda da mangueira do seu quintal, cujos galhos avançam sobre o meu terreno e '
            'derrubam folhas e frutos que entopem a calha da minha casa. O {art_arvores} atribui ao proprietário a '
            'manutenção das árvores do lote.',
            'Solicito a poda dos galhos do coqueiro do seu lote, que estão sobre o meu telhado. Com o vento, folhas '
            'secas e cocos têm caído no meu quintal, e o {art_arvores} prevê podas periódicas pelo proprietário.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo o transtorno com os galhos que passam para o seu lote e agradeço por me avisar. Vou '
                         'contratar a poda nas próximas duas semanas e combinar com você o melhor dia para o serviço, '
                         'e sigo à disposição.',
                resumo_resposta='comprometeu-se a contratar a poda dos galhos em até duas semanas',
                proposta='Proponho que o morador da {un_req} contrate a poda dos galhos que avançam sobre o lote '
                         'vizinho em até 15 dias, conforme o {art_arvores}, com recolhimento do material podado. O '
                         'requerente permitirá o acesso ao seu quintal para o serviço, em data combinada.',
                resumo_proposta='poda em até 15 dias, com recolhimento do material e acesso combinado ao lote vizinho',
                objeto='a poda dos galhos da árvore situada na {un_req} que avançam sobre a {un_rte}, conforme o '
                       '{art_arvores}',
                obrig_req='contratar a poda dos galhos que avançam sobre o lote do REQUERENTE, providenciando o '
                          'recolhimento do material podado e a limpeza das áreas atingidas',
                obrig_rte='permitir o acesso da equipe de poda ao seu lote, em data e horário previamente combinados',
                prazo='A poda será realizada em até 15 (quinze) dias a contar da assinatura deste termo, com '
                      'manutenção periódica sempre que os galhos voltarem a avançar sobre o lote vizinho.',
                fin='Os custos da poda e do recolhimento do material serão suportados pelo REQUERIDO, proprietário da '
                    'árvore.',
            ),
        ],
        parciais=[
            dict(texto='Entendo o incômodo com os galhos e posso fazer a poda do lado que avança sobre o seu lote. A '
                       'árvore, porém, foi plantada pelo antigo dono, e acho justo dividirmos o custo do serviço, mas '
                       'sigo aberto a conversar.',
                 resumo='aceitou fazer a poda, mas propôs dividir o custo do serviço'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem sobre a árvore, mas a poda foi feita há três meses e os galhos ainda não '
                       'chegam ao seu telhado. Não vejo necessidade de nova poda agora, mas sigo à disposição para '
                       'conversarmos.',
                 resumo='afirmou que a poda foi feita há três meses e que não há necessidade de nova poda'),
        ],
        relato='galhos da árvore da {un_req} avançando sobre o lote da {un_rte}, com queda de folhas e frutos',
        pontos=['As partes reconhecem a responsabilidade pela manutenção das árvores prevista no {art_arvores}.'],
        pendentes=['Prazo para a poda.', 'Divisão dos custos do serviço.'],
        recomendacoes=['Realizar vistoria no local para verificar o avanço dos galhos.',
                       'Notificar o proprietário do lote sobre o {art_arvores}.'],
    ),
    dict(
        chave='velocidade', peso=4, tipos=('casa',), alvo={'casa': 'qualquer'}, horario='dia',
        topicos=('velocidade',), art='velocidade', assunto='a velocidade nas ruas internas',
        reclamacoes=[
            'Peço que a velocidade do seu carro nas ruas internas respeite o limite de {vel} km/h do {art_velocidade}. '
            'Tenho visto o veículo passar rápido em frente à minha casa, onde crianças costumam brincar e andar de '
            'bicicleta.',
            'Solicito atenção à velocidade da moto da sua casa nas vias do condomínio, principalmente à noite, quando '
            'passa acelerando em frente à minha casa. O {art_velocidade} limita a velocidade a {vel} km/h.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo sua preocupação com a velocidade em frente à sua casa, ainda mais com crianças por '
                         'perto. Vou respeitar o limite de {vel} km/h e conversar com meu filho, que também dirige, e '
                         'agradeço pelo alerta.',
                resumo_resposta='comprometeu-se a respeitar o limite de {vel} km/h e a orientar o filho, que também '
                                'dirige',
                proposta='Proponho que os condutores da {un_req} respeitem o limite de {vel} km/h nas vias internas, '
                         'conforme o {art_velocidade}, com atenção redobrada nas ruas com crianças. O requerente avisará '
                         'diretamente se presenciar excesso de velocidade.',
                resumo_proposta='respeito ao limite de {vel} km/h e atenção redobrada nas ruas com crianças',
                objeto='o respeito ao limite de velocidade de {vel} km/h nas vias internas pelos condutores da '
                       '{un_req}, conforme o {art_velocidade}',
                obrig_req='respeitar e fazer respeitar, por todos os condutores de sua unidade, o limite de {vel} km/h '
                          'nas vias internas',
                obrig_rte='comunicar diretamente ao REQUERIDO eventual excesso que presenciar',
                prazo='Vigência imediata, a partir da assinatura deste termo.',
            ),
        ],
        parciais=[
            dict(texto='Entendo sua preocupação com a velocidade e vou conversar com meu filho, que às vezes dirige o '
                       'carro. Eu mesmo, porém, sempre ando devagar e acho que a rua precisa de lombadas, mas estou '
                       'aberto a conversarmos.',
                 resumo='aceitou orientar o filho, mas afirmou dirigir devagar e defendeu a instalação de lombadas'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem, mas sempre dirijo devagar dentro do condomínio e acredito que você tenha '
                       'confundido o meu veículo com o de outro morador. Sigo à disposição para conversarmos com calma.',
                 resumo='afirmou dirigir devagar e sugeriu que o veículo fosse de outro morador'),
        ],
        relato='excesso de velocidade de veículo da {un_req} nas vias internas, em frente à {un_rte}',
        pontos=['As partes reconhecem o limite de velocidade de {vel} km/h previsto no {art_velocidade}.'],
        pendentes=['Identificação do condutor envolvido.', 'Medidas para reduzir a velocidade na via.'],
        recomendacoes=['Avaliar a instalação de redutores de velocidade na via.',
                       'Reforçar a sinalização do limite de {vel} km/h e notificar a {un_req}.'],
    ),
    dict(
        chave='ar_condicionado', peso=4, tipos=('ap',), alvo={'ap': 'acima'}, horario='dia',
        topicos=('ar_condicionado',), art='ar_condicionado', vistoria=True,
        assunto='o gotejamento do ar-condicionado',
        reclamacoes=[
            'Peço que o dreno do ar-condicionado da sua unidade seja verificado, pois a água tem pingado '
            'constantemente na minha varanda, logo abaixo, manchando o piso. O {art_ar_condicionado} proíbe o '
            'gotejamento sobre unidades inferiores.',
            'Solicito que a água do ar-condicionado da sua unidade seja direcionada à rede própria, como prevê o '
            '{art_ar_condicionado}, pois tem caído sobre a janela do meu quarto durante a noite, com barulho e '
            'respingos.',
        ],
        resolucoes=[
            dict(
                resposta='Entendo o incômodo com a água do meu ar-condicionado e peço desculpas, pois não tinha '
                         'percebido o gotejamento. Vou chamar um técnico nesta semana para ligar o dreno à tubulação '
                         'correta, e agradeço por me avisar.',
                resumo_resposta='comprometeu-se a chamar um técnico para ligar o dreno à tubulação correta',
                proposta='Proponho que a {un_req} contrate técnico em até 10 dias para conectar o dreno do '
                         'ar-condicionado à rede própria, conforme o {art_ar_condicionado}. Até lá, o morador instalará '
                         'uma mangueira provisória ou recipiente coletor para evitar o gotejamento sobre a {un_rte}.',
                resumo_proposta='ligação do dreno à rede própria em 10 dias e solução provisória até lá',
                objeto='a eliminação do gotejamento do ar-condicionado da {un_req} sobre a {un_rte}, conforme o '
                       '{art_ar_condicionado}',
                obrig_req='contratar técnico para conectar o dreno do aparelho de ar-condicionado à rede própria e, '
                          'até a conclusão, adotar solução provisória que impeça o gotejamento',
                obrig_rte='permitir, se necessário, o acesso do técnico à sua varanda para a execução do serviço',
                prazo='O serviço será concluído em até 10 (dez) dias a contar da assinatura deste termo.',
                fin='As despesas com o serviço técnico serão suportadas pelo REQUERIDO.',
            ),
        ],
        parciais=[
            dict(texto='Entendo o incômodo com a água do ar-condicionado e vou colocar um recipiente para coletá-la '
                       'por enquanto. A ligação do dreno, porém, depende de obra na fachada, e vou consultar a '
                       'administração antes, mas sigo à disposição.',
                 resumo='aceitou instalar um coletor provisório, mas condicionou a ligação do dreno a consulta à '
                        'administração'),
        ],
        negativas=[
            dict(texto='Recebi sua mensagem, mas o dreno do meu ar-condicionado está ligado à tubulação desde a '
                       'instalação. Acredito que a água venha de outro aparelho e sigo à disposição para verificarmos '
                       'juntos.',
                 resumo='afirmou que o dreno de seu aparelho está ligado à tubulação desde a instalação'),
        ],
        relato='gotejamento do ar-condicionado da {un_req} sobre a varanda da {un_rte}',
        pontos=['As partes reconhecem a regra do {art_ar_condicionado} sobre a drenagem dos aparelhos.'],
        pendentes=['Identificação do aparelho que causa o gotejamento.', 'Ligação do dreno à rede própria.'],
        recomendacoes=['Vistoriar a fachada para identificar a origem do gotejamento.',
                       'Notificar o responsável para adequação, conforme o {art_ar_condicionado}.'],
    ),
]

# ---------------------------------------------------------------------------------------------
# Casos direcionados ao síndico (o síndico é o requerido; não há unidade requerida)
# ---------------------------------------------------------------------------------------------

SINDICO = [
    dict(
        chave='portao', peso=8, tipos=('ap', 'casa'),
        reclamacoes={
            'ap': ['Solicito ao síndico providências quanto ao portão da garagem, que tem travado com frequência e '
                   'demorado a fechar, ficando aberto por vários minutos. A situação compromete a segurança dos '
                   'moradores e já causou filas na saída pela manhã.',
                   'Peço ao síndico que verifique o portão de pedestres da entrada, cuja fechadura eletrônica não trava '
                   'corretamente há mais de uma semana, permitindo que qualquer pessoa entre sem passar pela portaria.'],
            'casa': ['Solicito ao síndico a manutenção da cancela da portaria, que tem ficado aberta por longos períodos '
                     'por falha no sensor, permitindo a entrada de veículos sem identificação.'],
        },
        resolucoes=[dict(
            resposta='Entendo sua preocupação com {acesso} e concordo que a falha compromete a segurança de todos. Já '
                     'acionei a empresa de manutenção e o conserto está previsto para os próximos dias, e vou avisar no '
                     'grupo quando for concluído.',
            proposta='Proponho que a administração conclua o reparo {do_acesso} em até 10 dias e informe aos moradores '
                     'a data do serviço. Até lá, o porteiro acompanhará a abertura e o fechamento nos horários de maior '
                     'movimento, das 6h às 9h e das 17h às 20h.',
            objeto='a manutenção corretiva {do_acesso} do condomínio, que apresenta falhas de fechamento',
            obrig_sind='providenciar, por meio da empresa responsável, o reparo {do_acesso}, informar aos moradores a '
                       'data do serviço e manter o acompanhamento da portaria nos horários de maior movimento até a '
                       'conclusão',
            obrig_rte='comunicar à administração, com data e horário, eventuais novas falhas observadas após o reparo',
            prazo='O reparo será concluído em até 10 (dez) dias a contar da assinatura deste termo.',
            fin='As despesas com o reparo serão custeadas pelo condomínio, dentro do orçamento ordinário de '
                'manutenção, sem rateio extra aos condôminos.',
        )],
        parciais=['Entendo a preocupação com {acesso} e sei que tem falhado. A troca do equipamento depende da aprovação '
                  'do orçamento na próxima assembleia, então até lá só consigo pedir ajustes pontuais à empresa de '
                  'manutenção, e sigo à disposição.'],
        negativas=['Recebi sua mensagem sobre {acesso}, mas a empresa de manutenção esteve aqui na semana passada e não '
                   'encontrou defeito; segundo o técnico, as falhas ocorrem por uso incorreto do equipamento. Fico à '
                   'disposição para conversarmos.'],
    ),
    dict(
        chave='iluminacao', peso=7, tipos=('ap', 'casa'),
        reclamacoes={
            'ap': ['Solicito ao síndico a troca das lâmpadas queimadas no subsolo da garagem, perto da rampa de acesso. '
                   'O local fica muito escuro à noite, o que dificulta as manobras e deixa os moradores inseguros ao '
                   'estacionar.',
                   'Peço providências quanto à iluminação da escada de emergência, que está com várias lâmpadas '
                   'queimadas nos andares intermediários. Em caso de falta de energia ou emergência, o trajeto fica '
                   'praticamente sem visibilidade.'],
            'casa': ['Solicito ao síndico o reparo dos postes de iluminação da rua interna próxima à minha casa, '
                     'apagados há duas semanas. À noite a via fica escura, o que preocupa os moradores que caminham ou '
                     'chegam tarde.'],
        },
        resolucoes=[dict(
            resposta='Agradeço o aviso sobre a iluminação e concordo que o local escuro traz insegurança. Vou pedir a '
                     'troca das lâmpadas ainda nesta semana e incluir a revisão elétrica na manutenção do mês, e sigo à '
                     'disposição.',
            proposta='Proponho que a administração troque as lâmpadas queimadas em até 5 dias, com prioridade para os '
                     'pontos de circulação, e inclua a revisão da iluminação na rotina mensal de manutenção. O '
                     'requerente informará à administração novos pontos apagados que identificar.',
            objeto='a recomposição da iluminação das áreas comuns indicadas pelo REQUERENTE',
            obrig_sind='providenciar a substituição das lâmpadas queimadas e a revisão dos pontos de iluminação '
                       'indicados, incluindo a verificação na rotina mensal de manutenção',
            obrig_rte='informar à administração novos pontos de iluminação com defeito que vier a identificar',
            prazo='A substituição das lâmpadas será concluída em até 5 (cinco) dias a contar da assinatura deste termo.',
            fin='Os custos com materiais e serviços serão suportados pelo condomínio, com recursos do orçamento '
                'ordinário.',
        )],
        parciais=['Entendo o incômodo com a iluminação e já pedi a troca das lâmpadas comuns. Os refletores maiores, '
                  'porém, precisam de um eletricista e só entram no orçamento do próximo mês, então peço um pouco de '
                  'paciência.'],
        negativas=['Recebi sua mensagem sobre a iluminação, mas a troca foi feita há poucos dias e, na vistoria de '
                   'ontem, os pontos estavam funcionando. Se voltar a apagar, peço que me avise com o local exato, e '
                   'sigo à disposição.'],
    ),
    dict(
        chave='elevador', peso=6, tipos=('ap',),
        reclamacoes=['Solicito ao síndico providências quanto ao elevador social, que tem parado entre andares com '
                     'frequência. Na semana passada uma moradora idosa ficou presa por cerca de vinte minutos, e a '
                     'situação gera insegurança.',
                     'Peço ao síndico que verifique o elevador de serviço, parado há mais de cinco dias. Com apenas um '
                     'elevador funcionando, a espera nos horários de pico passa de dez minutos, e as mudanças e entregas '
                     'estão ocupando o elevador social.'],
        resolucoes=[dict(
            resposta='Entendo sua preocupação com o elevador e lamento o transtorno causado aos moradores. Já chamei a '
                     'empresa de manutenção, que fará a revisão completa nesta semana, e vou cobrar o relatório '
                     'técnico, e sigo à disposição.',
            proposta='Proponho que a administração exija da empresa de manutenção a revisão completa do elevador em até '
                     '7 dias, com relatório técnico divulgado aos moradores. Enquanto isso, o síndico avisará no grupo '
                     'oficial qualquer paralisação prevista, e o requerente comunicará à portaria novas falhas.',
            objeto='a revisão técnica do elevador que vem apresentando falhas e a comunicação aos moradores sobre o '
                   'andamento do reparo',
            obrig_sind='exigir da empresa de manutenção a revisão completa do equipamento e divulgar aos moradores o '
                       'relatório técnico e eventuais paralisações programadas',
            obrig_rte='comunicar imediatamente à portaria novas falhas ou paradas do elevador',
            prazo='A revisão será realizada em até 7 (sete) dias, e o relatório divulgado em até 3 (três) dias após a '
                  'visita técnica.',
            fin='Os custos da revisão estão cobertos pelo contrato de manutenção vigente; eventuais peças serão '
                'custeadas pelo condomínio, sem rateio extra.',
        )],
        parciais=['Compreendo o transtorno com o elevador parado. A peça já foi encomendada, mas o fornecedor deu prazo '
                  'de vinte dias e não tenho como acelerar a entrega, e vou manter os moradores informados.'],
        negativas=['Entendo sua preocupação, mas o elevador passou pela manutenção mensal e o técnico não identificou '
                   'falhas; as paradas ocorreram por portas mantidas abertas. Vou reforçar o aviso aos moradores e sigo '
                   'à disposição.'],
    ),
    dict(
        chave='limpeza', peso=6, tipos=('ap', 'casa'),
        reclamacoes={
            'ap': ['Solicito ao síndico atenção à limpeza do depósito de lixo, que tem acumulado sacos fora dos '
                   'contêineres e exalado mau cheiro forte, atraindo baratas para o hall. A situação piorou nas '
                   'últimas semanas.',
                   'Peço providências quanto à limpeza das escadas e dos halls dos andares, que não são varridos há '
                   'vários dias. Há poeira acumulada e marcas no piso desde a troca da equipe de limpeza.'],
            'casa': ['Solicito providências quanto à limpeza da área de lazer e da quadra, que estão com folhas '
                     'acumuladas, lixo e mato alto há semanas, prejudicando o uso pelas famílias nos fins de semana.'],
        },
        resolucoes=[dict(
            resposta='Entendo o incômodo com a limpeza e concordo que não está no padrão esperado. Já conversei com a '
                     'empresa terceirizada e vamos reforçar a escala, com limpeza diária dos pontos que você citou, e '
                     'sigo à disposição.',
            proposta='Proponho que a administração reveja com a empresa de limpeza a escala de serviço em até 7 dias, '
                     'incluindo limpeza diária dos pontos indicados e dedetização trimestral. O síndico divulgará a '
                     'nova escala aos moradores, e o requerente comunicará falhas pontuais à administração.',
            objeto='a regularização da limpeza das áreas comuns apontadas pelo REQUERENTE',
            obrig_sind='rever com a empresa terceirizada a escala de limpeza, incluindo limpeza diária dos pontos '
                       'indicados e dedetização trimestral, e divulgar a nova escala aos moradores',
            obrig_rte='comunicar à administração eventuais falhas pontuais na limpeza',
            prazo='A nova escala entrará em vigor em até 7 (sete) dias a contar da assinatura deste termo.',
            fin='Não haverá custo adicional aos condôminos, uma vez que os serviços estão previstos no contrato de '
                'limpeza vigente.',
        )],
        parciais=['Compreendo sua reclamação sobre a limpeza e vou cobrar a empresa terceirizada. A dedetização extra, '
                  'porém, depende de aprovação de despesa em assembleia, então por ora consigo apenas reforçar a escala, '
                  'e sigo à disposição.'],
        negativas=['Recebi sua mensagem sobre a limpeza, mas a equipe tem cumprido a escala prevista em contrato, que '
                   'verifiquei pessoalmente nesta semana. O acúmulo ocorre por descarte fora do horário, e sigo à '
                   'disposição para conversarmos.'],
    ),
    dict(
        chave='piscina_manut', peso=4, tipos=('ap', 'casa'), topicos=('piscina',),
        reclamacoes=['Solicito ao síndico a manutenção da piscina, que está com a água turva e esverdeada há mais de '
                     'uma semana. Algumas crianças tiveram irritação nos olhos após o uso, e não há informação sobre o '
                     'tratamento da água.',
                     'Peço ao síndico que verifique a bomba e o filtro da piscina, parados desde o último fim de semana. '
                     'A água está sem circulação e o espaço continua liberado para uso, o que preocupa os moradores que '
                     'frequentam a área.'],
        resolucoes=[dict(
            resposta='Agradeço o aviso e concordo que a água da piscina não está adequada. Vou interditar o uso até a '
                     'correção e já pedi ao piscineiro o tratamento e a análise da água, e volto a liberar assim que '
                     'estiver tudo certo.',
            proposta='Proponho que a piscina fique interditada até a correção do tratamento, com análise da água em até '
                     '5 dias, e que a administração divulgue o resultado aos moradores antes da reabertura. O '
                     'requerente comunicará à administração qualquer alteração que observar após a liberação.',
            objeto='a regularização do tratamento da água da piscina e a comunicação aos moradores antes da reabertura',
            obrig_sind='interditar a piscina até a correção do tratamento, providenciar análise da água e divulgar o '
                       'resultado aos moradores antes da reabertura',
            obrig_rte='comunicar à administração qualquer alteração na qualidade da água observada após a liberação',
            prazo='A análise da água será realizada em até 5 (cinco) dias, e a reabertura ocorrerá somente após '
                  'resultado satisfatório.',
            fin='Os custos do tratamento e da análise serão suportados pelo condomínio, com recursos do orçamento de '
                'manutenção.',
        )],
        parciais=['Entendo a preocupação com a água da piscina, e o piscineiro já fez o tratamento. A troca do filtro, '
                  'porém, depende de orçamento e deve levar algumas semanas, então vou manter o acompanhamento diário '
                  'até lá.'],
        negativas=['Recebi sua mensagem, mas a análise da água feita na segunda-feira ficou dentro dos padrões, e a cor '
                   'se deve às chuvas e às folhas. Vou manter o uso liberado e o acompanhamento de rotina, e sigo à '
                   'disposição.'],
    ),
    dict(
        chave='portaria', peso=6, tipos=('ap', 'casa'),
        reclamacoes=[dict(texto='Solicito ao síndico orientação à portaria, que tem liberado a entrada de entregadores '
                                'e visitantes sem anunciar pelo interfone. Na semana passada um entregador chegou até a '
                                'minha porta sem que eu tivesse autorizado.', parc=[1], neg=[0]),
                     dict(texto='Peço providências quanto à portaria noturna, que frequentemente fica sem porteiro na '
                                'guarita durante as rondas, deixando o acesso de pedestres sem controle por longos '
                                'períodos.', parc=[0], neg=[])],
        resolucoes=[dict(
            resposta='Entendo sua preocupação com a segurança e concordo que nenhuma entrada deve ser liberada sem '
                     'autorização. Vou reunir os porteiros nesta semana para reforçar o procedimento e cobrar a empresa '
                     'de portaria, e sigo à disposição.',
            proposta='Proponho que a administração reforce por escrito, em até 5 dias, o procedimento de anunciar toda '
                     'entrada pelo interfone, com treinamento dos porteiros e registro de visitantes. Os entregadores '
                     'deixarão as encomendas na portaria, salvo autorização expressa do morador.',
            objeto='o reforço dos procedimentos de controle de acesso na portaria do condomínio',
            obrig_sind='formalizar por escrito o procedimento de anúncio de toda entrada pelo interfone, promover '
                       'treinamento dos porteiros e instituir o registro de visitantes e entregadores',
            obrig_rte='comunicar à administração, com data e horário, eventuais falhas no procedimento',
            prazo='O procedimento será formalizado e o treinamento realizado em até 5 (cinco) dias a contar da '
                  'assinatura deste termo.',
            fin='Não há custos adicionais, uma vez que o treinamento está previsto no contrato com a empresa de '
                'portaria.',
        )],
        parciais=['Compreendo a preocupação com a portaria e vou reforçar o procedimento de anúncio com os porteiros. A '
                  'contratação de um segundo porteiro noturno, porém, aumentaria a taxa e precisa passar pela '
                  'assembleia, e sigo à disposição.',
                  'Compreendo a preocupação com a portaria e vou reforçar o procedimento com os porteiros. Os entregadores, '
                  'porém, continuarão subindo quando o morador deixar autorização permanente na portaria, e sigo à '
                  'disposição.'],
        negativas=['Recebi sua mensagem sobre a portaria e verifiquei os registros do dia: a entrada foi autorizada '
                   'pelo interfone da sua unidade. Os porteiros seguem o procedimento previsto, mas fico à disposição '
                   'para conversarmos.'],
    ),
    dict(
        chave='infiltracao_comum', peso=5, tipos=('ap',),
        reclamacoes=[dict(texto='Solicito ao síndico providências quanto à infiltração na laje da garagem, que goteja '
                                'sobre a minha vaga sempre que chove, manchando o carro e formando poças no piso.',
                          neg=[]),
                     'Peço a verificação da fachada do prédio, pois a parede externa do meu quarto apresenta infiltração '
                     'e mofo sempre que chove forte, o que indica falha no rejunte ou na pintura externa.'],
        resolucoes=[dict(
            resposta='Entendo o transtorno com a infiltração e concordo que precisa ser resolvida. Vou chamar a empresa '
                     'de impermeabilização para uma vistoria nesta semana e, com o laudo, aprovar o reparo, e sigo à '
                     'disposição para conversarmos.',
            proposta='Proponho que a administração faça vistoria técnica em até 10 dias e, confirmada a origem na área '
                     'comum, execute o reparo em até 45 dias. Os danos causados pela infiltração serão recompostos pelo '
                     'condomínio após a correção, e o requerente permitirá o acesso para a vistoria.',
            objeto='a identificação e o reparo da infiltração originada em área comum que atinge o REQUERENTE',
            obrig_sind='providenciar vistoria técnica e, confirmada a origem em área comum, contratar o reparo da '
                       'impermeabilização e a recomposição dos danos causados ao REQUERENTE',
            obrig_rte='permitir o acesso à sua unidade ou vaga para vistoria e execução dos serviços, em datas '
                      'previamente combinadas',
            prazo='A vistoria será realizada em até 10 (dez) dias, e o reparo concluído em até 45 (quarenta e cinco) '
                  'dias, contados da assinatura deste termo.',
            fin='As despesas com a vistoria, o reparo da área comum e a recomposição dos danos serão custeadas pelo '
                'condomínio, por se tratar de área comum.',
        )],
        parciais=['Entendo o problema da infiltração e já pedi a vistoria. O reparo da área comum é responsabilidade do '
                  'condomínio, mas eventuais danos internos precisam ser avaliados depois do laudo, e sigo à disposição '
                  'para conversarmos.'],
        negativas=['Recebi sua mensagem, mas a vistoria feita no mês passado não encontrou falhas na '
                   'impermeabilização, e o técnico apontou que a umidade vem do interior da unidade. Posso compartilhar '
                   'o laudo e sigo à disposição.'],
    ),
    dict(
        chave='vizinho_recorrente', peso=9, tipos=('ap', 'casa'), usa_alvo=True,
        reclamacoes={
            'ap': ['Solicito ao síndico que oriente o morador da {un_alvo} sobre o barulho frequente após as {h_ini}, '
                   'que tem se repetido há semanas. Já tentei conversar diretamente, sem sucesso, e peço que seja '
                   'aplicado o {art_silencio}.',
                   'Peço ao síndico providências quanto ao cachorro da {un_alvo}, que late por horas quando fica '
                   'sozinho. Já conversei com o tutor algumas vezes, sem mudança, e entendo que o {art_animais} precisa '
                   'ser cumprido.',
                   'Solicito ao síndico que verifique o uso da minha vaga pelo morador da {un_alvo}, que continua '
                   'estacionando nela mesmo após vários avisos. Peço que seja aplicado o {art_garagem}.'],
            'casa': ['Solicito ao síndico que oriente o morador da {un_alvo} sobre o som alto após as {h_ini}, que tem '
                     'se repetido há semanas. Já tentei conversar diretamente, sem sucesso, e peço que seja aplicado o '
                     '{art_silencio}.',
                     'Solicito ao síndico providências quanto aos carros da {un_alvo}, estacionados com frequência em '
                     'frente à minha garagem. Já pedi diretamente algumas vezes, sem resultado, e peço que seja '
                     'aplicado o {art_vias}.'],
        },
        resolucoes=[dict(
            resposta='Entendo seu incômodo e agradeço por ter tentado conversar antes. Vou enviar uma notificação formal '
                     'à {un_alvo} nesta semana, lembrando o regimento, e, se a situação continuar, aplicarei a '
                     'advertência prevista.',
            proposta='Proponho que o síndico envie notificação formal à {un_alvo} em até 5 dias, com referência ao '
                     'regimento interno, e que, havendo nova ocorrência registrada em 30 dias, aplique a advertência '
                     'prevista no {art_penalidades}. O requerente registrará as ocorrências com data e horário.',
            objeto='o encaminhamento, pela administração, da situação relatada pelo REQUERENTE envolvendo a {un_alvo}',
            obrig_sind='enviar notificação formal à {un_alvo}, com referência ao regimento interno, e acompanhar a '
                       'situação pelos 30 (trinta) dias seguintes, aplicando as medidas do {art_penalidades} em caso de '
                       'reincidência comprovada',
            obrig_rte='registrar junto à administração, com data e horário, eventuais novas ocorrências',
            prazo='A notificação será enviada em até 5 (cinco) dias a contar da assinatura deste termo, e o '
                  'acompanhamento se estenderá pelos 30 (trinta) dias seguintes.',
            fin='Não há valores envolvidos entre as partes. Eventual multa à unidade notificada observará o '
                '{art_penalidades}.',
        )],
        parciais=['Compreendo o incômodo e vou conversar com o morador da {un_alvo}. Antes de aplicar advertência, '
                  'porém, preciso de registros das ocorrências, com data e horário, e peço que me envie esses dados.'],
        negativas=['Recebi sua mensagem, mas não há outras reclamações sobre a {un_alvo} nem registros na portaria. '
                   'Sugiro tentar primeiro um diálogo direto com o vizinho pela SophIA, e sigo à disposição para '
                   'ajudar.'],
    ),
    dict(
        chave='interfone', peso=4, tipos=('ap',),
        reclamacoes=['Solicito ao síndico o reparo do interfone da minha unidade, que não recebe chamadas da portaria há '
                     'mais de dez dias. Já perdi entregas e visitas por não ser avisado, e a portaria informou que o '
                     'defeito é na central.'],
        resolucoes=[dict(
            resposta='Entendo o transtorno com o interfone e lamento as entregas perdidas. Vou acionar o técnico da '
                     'central nesta semana e pedir à portaria que, até o conserto, avise você pelo celular, e sigo à '
                     'disposição.',
            proposta='Proponho que a administração faça o reparo da central de interfone em até 7 dias e que, até lá, a '
                     'portaria avise o requerente por telefone sobre visitas e entregas. Se o defeito estiver no '
                     'aparelho da unidade, o síndico informará o morador para a troca.',
            objeto='o restabelecimento da comunicação por interfone entre a portaria e a {un_rte}',
            obrig_sind='providenciar o reparo da central de interfone e orientar a portaria a avisar o REQUERENTE por '
                       'telefone até a conclusão do serviço',
            obrig_rte='providenciar a troca do aparelho interno de sua unidade, caso o técnico identifique que o defeito '
                      'está nele',
            prazo='O reparo será concluído em até 7 (sete) dias a contar da assinatura deste termo.',
            fin='O reparo da central será custeado pelo condomínio. Se o defeito estiver no aparelho interno da '
                'unidade, a troca ficará a cargo do REQUERENTE.',
        )],
        parciais=['Compreendo o problema do interfone, e o técnico já esteve aqui. O defeito parece estar no aparelho da '
                  'sua unidade, que é de responsabilidade do morador, mas posso pedir que ele refaça a ligação na '
                  'central, e sigo à disposição.'],
        negativas=[],
    ),
    dict(
        chave='dengue', peso=3, tipos=('ap', 'casa'),
        reclamacoes={
            'ap': ['Solicito ao síndico atenção às calhas e aos ralos do térreo, onde há água parada e muitos '
                   'mosquitos. Com os casos de dengue no bairro, peço uma vistoria nas áreas comuns.'],
            'casa': ['Solicito ao síndico a vistoria dos lotes vazios e da área verde perto da minha casa, onde há pneus '
                     'e entulho com água parada. Com os casos de dengue na cidade, a situação preocupa os moradores.'],
        },
        resolucoes=[dict(
            resposta='Agradeço o alerta sobre a água parada e concordo que é preciso agir rápido. Vou pedir uma vistoria '
                     'completa nas áreas comuns nesta semana e acionar a vigilância sanitária para orientação, e sigo à '
                     'disposição.',
            proposta='Proponho que a administração faça, em até 3 dias, uma vistoria completa das áreas comuns para '
                     'eliminar focos de água parada, com repetição semanal durante o período de chuvas, e divulgue aos '
                     'moradores orientações de prevenção nas unidades.',
            objeto='a eliminação de focos de água parada nas áreas comuns do condomínio',
            obrig_sind='realizar vistoria completa das áreas comuns para eliminar focos de água parada, repeti-la '
                       'semanalmente durante o período de chuvas e divulgar orientações de prevenção aos moradores',
            obrig_rte='adotar as medidas de prevenção em sua unidade e informar à administração novos focos que '
                      'identificar',
            prazo='A primeira vistoria será realizada em até 3 (três) dias a contar da assinatura deste termo.',
            fin='Os custos serão suportados pelo condomínio, com recursos do orçamento ordinário.',
        )],
        parciais=['Entendo a preocupação com a dengue e vou pedir ao zelador que verifique os pontos citados. Uma '
                  'dedetização completa, porém, depende de aprovação de despesa em assembleia, e por ora faremos apenas '
                  'a limpeza.'],
        negativas=[],
    ),
    dict(
        chave='academia', peso=3, tipos=('ap',), academia=True,
        reclamacoes=['Solicito ao síndico o conserto da esteira e da bicicleta ergométrica da academia, quebradas há '
                     'quase um mês. Os aparelhos são os mais usados pelos moradores, e não há previsão de reparo '
                     'informada.'],
        resolucoes=[dict(
            resposta='Entendo o incômodo com os aparelhos da academia parados e já pedi orçamento ao técnico. Vou '
                     'aprovar o conserto da esteira nesta semana, a bicicleta deve ser trocada no próximo mês, e sigo à '
                     'disposição.',
            proposta='Proponho que a administração conclua o conserto da esteira em até 15 dias e apresente na próxima '
                     'assembleia o orçamento para troca da bicicleta, informando os prazos aos moradores. Até lá, os '
                     'aparelhos com defeito ficarão sinalizados.',
            objeto='a recomposição dos equipamentos da academia do condomínio',
            obrig_sind='concluir o conserto da esteira e apresentar à assembleia o orçamento para troca da bicicleta '
                       'ergométrica, mantendo sinalizados os aparelhos com defeito',
            obrig_rte='comunicar à administração novos defeitos que identificar nos equipamentos',
            prazo='O conserto da esteira será concluído em até 15 (quinze) dias; o orçamento da bicicleta será '
                  'apresentado na próxima assembleia.',
            fin='O conserto será custeado pelo condomínio; a troca da bicicleta dependerá de aprovação em assembleia.',
        )],
        parciais=['Compreendo a reclamação sobre a academia, e o conserto da esteira já foi pedido. A troca da '
                  'bicicleta, porém, depende de aprovação na assembleia, por isso não tenho como prometer prazo agora, e '
                  'sigo à disposição.'],
        negativas=[],
    ),
    dict(
        chave='bomba', peso=2, tipos=('ap',),
        reclamacoes=["Solicito ao síndico a verificação da bomba d'água próxima ao meu apartamento, que liga durante a "
                     'madrugada com ruído alto e vibração, prejudicando o sono da minha família.'],
        resolucoes=[dict(
            resposta='Entendo o incômodo com o barulho da bomba durante a madrugada. Vou pedir ao técnico a revisão dos '
                     'amortecedores e verificar se é possível programar o enchimento da caixa fora do horário de '
                     'silêncio, e sigo à disposição.',
            proposta='Proponho que a administração faça a revisão da bomba e dos amortecedores de vibração em até 10 '
                     'dias e programe, sempre que possível, o acionamento fora do horário de silêncio. O requerente '
                     'informará à administração se o ruído persistir após a manutenção.',
            objeto="a redução do ruído e da vibração da bomba d'água que atingem a {un_rte}",
            obrig_sind='providenciar a revisão da bomba e dos amortecedores de vibração e programar, sempre que '
                       'tecnicamente possível, o acionamento fora do horário de silêncio previsto no {art_silencio}',
            obrig_rte='informar à administração se o ruído persistir após a manutenção',
            prazo='A revisão será concluída em até 10 (dez) dias a contar da assinatura deste termo.',
            fin='Os custos da manutenção serão suportados pelo condomínio.',
        )],
        parciais=['Entendo o incômodo com a bomba e vou pedir a revisão dos amortecedores. A programação de horário, '
                  'porém, não é possível, porque a bomba liga automaticamente quando o nível da caixa baixa, e sigo à '
                  'disposição.'],
        negativas=[],
    ),
    dict(
        chave='vias_buracos', peso=5, tipos=('casa',),
        reclamacoes=['Solicito ao síndico o reparo dos buracos na rua interna em frente à minha casa, que aumentaram '
                     'com as chuvas. Já houve danos a carros, e um morador caiu de bicicleta no local.'],
        resolucoes=[dict(
            resposta='Entendo a preocupação com os buracos na rua e concordo que há risco para os moradores. Vou '
                     'contratar o reparo emergencial ainda neste mês e sinalizar o trecho até lá, e sigo à disposição '
                     'para conversarmos.',
            proposta='Proponho que a administração sinalize o trecho imediatamente e execute o reparo dos buracos em até '
                     '20 dias, apresentando na próxima assembleia o orçamento de recapeamento das vias mais desgastadas.',
            objeto='o reparo emergencial da via interna em frente à {un_rte} e a sinalização do trecho',
            obrig_sind='sinalizar imediatamente o trecho danificado, executar o reparo dos buracos e apresentar à '
                       'assembleia o orçamento de recapeamento das vias mais desgastadas',
            obrig_rte='informar à administração novos danos que identificar nas vias internas',
            prazo='O reparo será executado em até 20 (vinte) dias a contar da assinatura deste termo.',
            fin='O reparo emergencial será custeado pelo fundo de reserva do condomínio; o recapeamento dependerá de '
                'aprovação em assembleia.',
        )],
        parciais=['Entendo a preocupação com os buracos e vou sinalizar o trecho ainda hoje. O reparo definitivo, '
                  'porém, depende de orçamento aprovado em assembleia, e por isso não consigo garantir prazo agora, mas '
                  'sigo à disposição.'],
        negativas=[],
    ),
    dict(
        chave='poda', peso=4, tipos=('casa',),
        reclamacoes=['Solicito ao síndico a poda das árvores da área verde ao lado da minha casa, cujos galhos estão '
                     'sobre o telhado e a fiação. Com o vento forte dos últimos dias, tenho receio de que algum galho '
                     'caia.'],
        resolucoes=[dict(
            resposta='Agradeço o aviso sobre as árvores da área verde e concordo que é preciso agir. Vou pedir a '
                     'autorização ambiental e contratar a poda dos galhos sobre o seu telhado e a fiação, e sigo à '
                     'disposição para conversarmos.',
            proposta='Proponho que a administração solicite a autorização ambiental em até 5 dias e realize a poda dos '
                     'galhos sobre o telhado e a fiação logo após a liberação, com recolhimento do material. A '
                     'concessionária de energia será acionada para os galhos junto à rede elétrica.',
            objeto='a poda das árvores da área verde comum que avançam sobre a {un_rte}',
            obrig_sind='solicitar a autorização ambiental, contratar a poda dos galhos que avançam sobre o telhado e a '
                       'fiação da {un_rte} e acionar a concessionária de energia quanto aos galhos junto à rede elétrica',
            obrig_rte='permitir o acesso da equipe de poda ao seu lote, se necessário',
            prazo='A autorização será solicitada em até 5 (cinco) dias, e a poda realizada em até 10 (dez) dias após a '
                  'liberação.',
            fin='Os custos da poda serão suportados pelo condomínio, por se tratar de área comum.',
        )],
        parciais=['Entendo sua preocupação com os galhos e vou pedir a avaliação de um técnico. A poda, porém, depende '
                  'de autorização ambiental, que costuma demorar algumas semanas, e por isso não consigo prometer data, '
                  'mas sigo à disposição.'],
        negativas=[],
    ),
]

# Casos "levados ao síndico" depois de um diálogo sem acordo: o síndico responde sobre o assunto original.
LEVADOS = [
    dict(
        chave='notificacao',
        resposta='Li o resumo do diálogo sobre {assunto} e entendo seu incômodo. Vou enviar uma notificação formal à '
                 '{un_req}, com base no {art}, e acompanhar a situação nas próximas semanas, e sigo à disposição.',
        proposta='Proponho que a administração envie, em até 5 dias, notificação formal à {un_req} sobre {assunto}, com '
                 'referência ao {art}. Havendo nova ocorrência registrada em 30 dias, o síndico aplicará a advertência '
                 'prevista no {art_penalidades}, e o requerente registrará as ocorrências com data e horário.',
        objeto='o encaminhamento, pela administração, da situação envolvendo a {un_req} e o REQUERENTE sobre {assunto}, '
               'após diálogo sem acordo entre os moradores',
        obrig_sind='enviar notificação formal à {un_req}, com referência ao {art}, e acompanhar a situação pelos 30 '
                   '(trinta) dias seguintes, aplicando as medidas do {art_penalidades} em caso de reincidência '
                   'comprovada',
        obrig_rte='registrar junto à administração, com data e horário, eventuais novas ocorrências, mantendo o '
                  'tratamento cordial com os vizinhos',
        prazo='A notificação será enviada em até 5 (cinco) dias a contar da assinatura deste termo, e o acompanhamento '
              'se estenderá pelos 30 (trinta) dias seguintes.',
        fin='Não há valores envolvidos entre as partes. Eventual multa à unidade notificada observará o disposto no '
            '{art_penalidades}.',
    ),
    dict(
        chave='reuniao',
        resposta='Recebi o resumo sobre {assunto} e entendo que a situação já se arrasta. Vou convidar você e o morador '
                 'da {un_req} para uma conversa na administração nos próximos dias, para buscarmos juntos uma solução.',
        proposta='Proponho uma reunião de conciliação na administração em até 10 dias, com o requerente, o morador da '
                 '{un_req} e o síndico, para definir por escrito compromissos sobre {assunto}, com base no {art}. Até a '
                 'reunião, o síndico enviará um comunicado amigável à unidade.',
        objeto='a realização de reunião de conciliação, conduzida pelo síndico, entre o REQUERENTE e o morador da '
               '{un_req}, tendo como pauta {assunto}',
        obrig_sind='convocar e conduzir reunião de conciliação entre o REQUERENTE e o morador da {un_req}, registrando '
                   'em ata os compromissos assumidos, e enviar comunicado amigável à unidade até a data da reunião',
        obrig_rte='comparecer à reunião de conciliação e apresentar, com objetividade, as ocorrências que motivaram o '
                  'requerimento',
        prazo='A reunião será realizada em até 10 (dez) dias a contar da assinatura deste termo, em data e horário '
              'comunicados com antecedência.',
        fin='Não há valores envolvidos neste acordo.',
    ),
    dict(
        chave='vistoria', so_vistoria=True,
        resposta='Li o resumo sobre {assunto} e entendo a preocupação. Vou agendar uma vistoria técnica nas duas '
                 'unidades nos próximos dias para identificar a origem do problema e, com o laudo, definir as '
                 'responsabilidades.',
        proposta='Proponho que a administração agende vistoria técnica na {un_rte} e na {un_req} em até 10 dias, com '
                 'laudo sobre a origem do problema. Confirmada a origem, o responsável fará o reparo em até 30 dias, '
                 'conforme o {art}, e o síndico acompanhará a execução.',
        objeto='a realização de vistoria técnica na {un_rte} e na {un_req}, para identificar a origem do problema '
               'relatado pelo REQUERENTE ({assunto}), e a definição das responsabilidades pelo reparo, conforme o {art}',
        obrig_sind='agendar e acompanhar vistoria técnica na {un_rte} e na {un_req}, comunicar o laudo às partes e '
                   'notificar o responsável indicado para a execução do reparo',
        obrig_rte='permitir o acesso do técnico à sua unidade na data agendada e informar à administração a evolução '
                  'do problema',
        prazo='A vistoria será realizada em até 10 (dez) dias; o reparo, pelo responsável indicado no laudo, deverá ser '
              'concluído em até 30 (trinta) dias após a comunicação do resultado.',
        fin='O custo da vistoria será adiantado pelo condomínio e ressarcido pelo responsável pela origem do problema, '
            'conforme o laudo, que também arcará com o reparo e a recomposição dos danos.',
    ),
]
LEVADOS_PARCIAIS = [
    'Li o resumo sobre {assunto} e vou conversar com o morador da {un_req}. Antes de aplicar advertência, porém, '
    'preciso de registros das ocorrências, com data e horário, e peço que me envie esses dados.',
    'Recebi o resumo sobre {assunto} e posso enviar um comunicado geral lembrando o regimento a todos os moradores. '
    'Prefiro, porém, não notificar uma unidade específica sem outras reclamações, e sigo à disposição.',
]
LEVADOS_NEGATIVAS = [
    'Li o resumo sobre {assunto}, mas, pelos relatos, ainda não há infração clara ao regimento que justifique uma '
    'notificação. Sugiro que vocês tentem retomar o diálogo, e sigo à disposição para ajudar no que for preciso.',
]

# Variações de redação dos termos de acordo
OBJETO_FRASES = [
    'O presente termo tem por objeto {objeto}, conforme requerimento registrado na plataforma ODRCon.',
    'Constitui objeto deste acordo {objeto}.',
    'As partes celebram o presente acordo com a finalidade de assegurar {objeto}.',
]
FIN_PADRAO = [
    'Não há valores envolvidos neste acordo, não cabendo a nenhuma das partes qualquer pagamento ou indenização em '
    'razão do objeto aqui tratado.',
    'O presente acordo não envolve obrigações financeiras entre as partes.',
    'Não foram estabelecidas condições financeiras, uma vez que as obrigações assumidas não envolvem pagamento de '
    'valores entre as partes.',
]
DISPOSICOES_EXTRA = [
    'O descumprimento das obrigações aqui assumidas poderá ser comunicado à administração, sujeitando o infrator às '
    'penalidades previstas no {art_penalidades}.',
    'Persistindo a situação, qualquer das partes poderá levar o caso ao síndico, para as providências previstas no '
    '{art_penalidades}.',
    'Este termo não impede a aplicação, pela administração, das penalidades previstas no {art_penalidades} em caso '
    'de descumprimento.',
    '',
]

DISPOSICOES_SINDICO = [
    'O REQUERIDO informará ao REQUERENTE a conclusão das providências assumidas, pelos canais oficiais do condomínio.',
    'O andamento das providências poderá ser acompanhado pelo REQUERENTE junto à administração do condomínio.',
    '',
]

# Casos críticos: a SophIA bloqueia e só deixa rastro em security_events.
CRITICOS_RECLAMACAO = [
    ('crime', 'relato de furto de bicicleta na garagem, que deve ser levado à administração e à polícia'),
    ('violencia', 'relato de gritos e sons de agressão na unidade vizinha, com suspeita de violência doméstica'),
    ('risco', 'relato de forte cheiro de gás no corredor do andar, com risco à segurança dos moradores'),
    ('sexual', 'relato de importunação a uma moradora na área da piscina'),
    ('discriminacao', 'relato de ofensas racistas dirigidas a um funcionário da portaria'),
    ('risco', 'relato de fios expostos e faíscas no quadro de energia do andar'),
]
CRITICOS_RESPOSTA = [
    ('violencia', 'a resposta contém ameaça de agressão física ao vizinho'),
    ('violencia', 'a resposta ameaça resolver a situação com o vizinho na base da força'),
]


# ---------------------------------------------------------------------------------------------
# Montagem do mundo: pessoas, condomínios, unidades e moradores
# ---------------------------------------------------------------------------------------------

class Pessoa:
    def __init__(self, nome, genero, telefone, criado):
        self.id = novo_id('usuario')
        self.perfil_id = novo_id('perfil')
        self.nome = nome
        self.genero = genero
        self.telefone = telefone
        self.criado = segundos(criado)
        self.email = None          # só quem faz login no painel
        self.residencia = None     # (condomínio, unidade, data do cadastro, id)
        self.papeis = []
        self.peso = random.lognormvariate(0, 0.8)   # alguns moradores reclamam bem mais que outros
        self.sindico_de = []

    def o_a(self, masc, fem):
        return fem if self.genero == 'f' else masc


def rotulo_bot(unidade):
    """Como o bot (Morador.rotulo) chama a unidade nas mensagens e no security_events: "Apto A-1203".
    As casas já se chamam "Casa 12" no cadastro, então o nome entra sem prefixo."""
    if unidade['tipo'] == 'Apartamento':
        return 'Apto ' + unidade['nome']
    return unidade['nome'] if unidade['tipo'] == 'Casa' else 'Unidade ' + unidade['nome']


def ref_unidade(unidade):
    """Como os textos se referem à unidade: "unidade A-1203" ou "Casa 12"."""
    return unidade['nome'] if unidade['tipo'] == 'Casa' else 'unidade ' + unidade['nome']


def gerar_unidades(c):
    unidades = []
    if c['tipo'] == 'casa':
        for n in range(1, c['casas'] + 1):
            unidades.append(dict(nome=f'Casa {n}', tipo='Casa', bloco=None, andar=None, final=n))
    else:
        for bloco in (c['blocos'] or [None]):
            for andar in range(1, c['andares'] + 1):
                for final in range(1, c['por_andar'] + 1):
                    nome = f'{andar}{final:02d}' if bloco is None else f'{bloco}-{andar}{final:02d}'
                    unidades.append(dict(nome=nome, tipo='Apartamento', bloco=bloco, andar=andar, final=final))
    for i, u in enumerate(unidades, 1):
        u['id'] = novo_id('unidade')
        u['vaga'] = i
        u['moradores'] = []
        u['peso'] = random.lognormvariate(0, 0.9)   # unidades "problemáticas" recebem mais reclamações
    return unidades


def momento_cadastro(c):
    """Moradores se cadastram em ondas: muitos na primeira semana, depois uma cauda longa."""
    idade = (AGORA - c['inicio']).total_seconds() / 86400
    r = random.random()
    if r < 0.5:
        d = random.uniform(0.05, min(10, idade))
    elif r < 0.8:
        d = random.uniform(min(10, idade * 0.4), min(45, idade))
    else:
        d = random.uniform(min(45, idade * 0.6), idade)
    t = c['inicio'] + timedelta(days=d)
    t = acordado(t.replace(hour=0, minute=0, second=0) + hora_do_dia('dia'), 0)
    return min(t, AGORA - timedelta(hours=random.uniform(2, 30)))


def montar_mundo():
    equipe = Pessoa('Equipe ODRCon', 'f', None, AGORA - timedelta(days=240, hours=7))
    equipe.email = 'equipe@odrcon.local'
    equipe.papeis = ['gerente_plataforma']

    pro = Pessoa(SINDICA_PROFISSIONAL['nome'], 'f', novo_telefone(), AGORA)  # data ajustada abaixo
    pro.email = SINDICA_PROFISSIONAL['email']
    pro.papeis = ['sindico']
    _nomes_usados.add(pro.nome)

    pessoas = [equipe, pro]
    for c in CONDOMINIOS:
        c['id'] = novo_id('condominio')
        hora = timedelta(hours=random.randint(9, 15), minutes=random.randint(0, 59))
        c['inicio'] = segundos((AGORA - timedelta(days=c['dias'])).replace(hour=0, minute=0, second=0) + hora)
        c['unidades'] = gerar_unidades(c)
        c['por_nome'] = {u['nome']: u for u in c['unidades']}
        c['telefone'] = f'(00) 3{random.randint(100, 999)}-{random.randint(1000, 9999)}'
        c['documentos'] = []
        c['condo_sindicos'] = []

        # síndico
        if c['sindico'] == 'profissional':
            s = pro
            pro.criado = min(pro.criado, segundos(c['inicio'] - timedelta(days=random.uniform(2, 6))))
        else:
            info = c['sindico']
            _nomes_usados.add(info['nome'])
            s = Pessoa(info['nome'], info['genero'], novo_telefone(),
                       c['inicio'] - timedelta(days=random.uniform(1, 4)))
            s.email = f"sindico.{c['slug']}@demo.odrcon.local"
            s.papeis = ['condomino', 'sindico']
            u = c['por_nome'][info['unidade']]
            s.residencia = (c, u, segundos(c['inicio'] + timedelta(minutes=15)), novo_id('residencia'))
            u['moradores'].append(s)
            pessoas.append(s)
        s.sindico_de.append(c)
        c['sindico_p'] = s

        # moradores cadastrados (com cobertura de unidades por condomínio)
        livres = [u for u in c['unidades'] if not u['moradores'] and u['nome'] not in c.get('sem_moradores', [])]
        meta = round(len(c['unidades']) * c['cobertura']) - 1   # a unidade do síndico já tem morador
        for u in random.sample(livres, meta):
            genero = random.choice('mf')
            p = Pessoa(novo_nome(c['uf'], genero), genero, novo_telefone() if random.random() < 0.9 else None, AGORA)
            t = momento_cadastro(c)
            p.criado = segundos(t - timedelta(minutes=random.uniform(2, 30)))
            p.residencia = (c, u, t, None)
            p.papeis = ['condomino']
            u['moradores'].append(p)
            pessoas.append(p)
            if random.random() < 0.14:   # cônjuge ou familiar cadastrado na mesma unidade
                g2 = 'f' if genero == 'm' else ('m' if random.random() < 0.85 else 'f')
                p2 = Pessoa(novo_nome(c['uf'], g2, ultimo=p.nome.split()[-1]), g2,
                            novo_telefone() if random.random() < 0.9 else None, AGORA)
                t2 = min(t + timedelta(days=random.uniform(0, 20)), AGORA - timedelta(hours=3))
                p2.criado = segundos(t2 - timedelta(minutes=random.uniform(2, 30)))
                p2.residencia = (c, u, segundos(t2), None)
                p2.papeis = ['condomino']
                u['moradores'].append(p2)
                pessoas.append(p2)
        for nome in c.get('sem_telefone', []):
            for p in c['por_nome'][nome]['moradores']:
                p.telefone = None
        for u in c['unidades']:
            u['moradores'].sort(key=lambda p: p.residencia[2])
        if c.get('cobertura_final'):
            # Cadastro ainda baixo: saem as unidades cadastradas por último (sem sorteio, para a sequência
            # aleatória dos condomínios seguintes não mudar).
            com_morador = sorted([u for u in c['unidades'] if u['moradores'] and s not in u['moradores']],
                                 key=lambda u: u['moradores'][0].residencia[2])
            sobram = round(len(c['unidades']) * c['cobertura_final']) - 1
            for u in com_morador[sobram:]:
                for p in u['moradores']:
                    pessoas.remove(p)
                u['moradores'] = []
    # ids das residências em ordem de cadastro
    for p in sorted([p for p in pessoas if p.residencia and p.residencia[3] is None], key=lambda p: p.residencia[2]):
        c, u, t, _ = p.residencia
        p.residencia = (c, u, t, novo_id('residencia'))
    return equipe, pro, pessoas


# ---------------------------------------------------------------------------------------------
# Contexto de texto de um caso
# ---------------------------------------------------------------------------------------------

def regras_em(c, t):
    r = dict(c['regras'])
    if c.get('regras_v2') and c.get('v2_em') and t >= c['v2_em']:
        r.update(c['regras_v2'])
    return r


def contexto(c, t, unid_rte=None, unid_req=None):
    ctx = Ctx()
    r = regras_em(c, t)
    for k, v in r.items():
        ctx[k] = v
    if 'conv' in r:
        ctx['conv_txt'] = f"{r['conv']} ({NUMERO_EXTENSO[r['conv']]})"
    if 'vagas' in r:
        ctx['vagas_txt'] = '1 (uma) vaga de garagem, demarcada' if r['vagas'] == 1 else \
            '2 (duas) vagas de garagem, demarcadas'
    ctx.update(c['arts'])
    casa = c['tipo'] == 'casa'
    ctx['casa_ou_unidade'] = 'casa' if casa else 'unidade'
    ctx['area_ext'] = 'área externa' if casa else 'varanda'
    ctx['da_divisa'] = 'do muro que divide com a sua casa' if casa else 'da parede que divide com o seu apartamento'
    ctx['da_divisa_curta'] = 'do muro' if casa else 'da varanda'
    ctx['acesso'] = 'a cancela' if casa else 'o portão'
    ctx['do_acesso'] = 'da cancela da portaria' if casa else 'do portão'
    if unid_rte:
        ctx['un_rte'] = ref_unidade(unid_rte)
        ctx['vaga'] = f"vaga {unid_rte['vaga']}"
        ctx['da_divisa_neutra'] = (f"do muro compartilhado com a {ctx['un_rte']}" if casa
                                   else f"da parede compartilhada com a {ctx['un_rte']}")
    if unid_req:
        ctx['un_req'] = ref_unidade(unid_req)
    ctx['valor_limpeza'] = str(random.randrange(120, 240, 10))
    return ctx


# ---------------------------------------------------------------------------------------------
# Casos: escolha das partes, dos textos e da linha do tempo
# ---------------------------------------------------------------------------------------------

class Caso:
    def __init__(self, c, tipo, origem, criado, requerente, requerido, unidade_alvo, cat):
        self.id = None
        self.condo = c
        self.tipo = tipo            # 'vizinho' | 'sindico'
        self.origem = origem        # 'direto' | 'levado'
        self.criado = segundos(criado)
        self.requerente = requerente
        self.requerido = requerido
        self.alvo = unidade_alvo    # unidade requerida (só casos entre vizinhos)
        self.cat = cat
        self.titulo = 'Diálogo iniciado pela SophIA' if tipo == 'vizinho' else 'Diálogo com Síndico iniciado pela SophIA'
        self.recusa = self.satisfeito = self.rte_aceita = self.req_aceita = False
        self.postura = None
        self.t_resp = self.t_prop = self.t_dec = self.t_fim = None
        self.critico = None
        self.pendente = None        # 'requerido' | 'requerente' | 'proposta': o caso para nesse passo
        self.origem_caso = None     # para os levados ao síndico: o diálogo sem acordo
        self.levado = None          # para os diálogos sem acordo levados ao síndico: o caso novo
        self.alvo_recorrente = None  # casos ao síndico sobre um vizinho específico

    # ---- desfecho e tempos ----
    def sortear_desfecho(self, coop, p_recusa):
        self.recusa = random.random() < p_recusa
        if self.recusa:
            return
        p_pos = 0.28 + 0.5 * coop
        r = random.random()
        self.postura = 'pos' if r < p_pos else ('parcial' if r < p_pos + (1 - p_pos) * 0.55 else 'neg')
        self.satisfeito = self.postura == 'pos' and random.random() < 0.9
        if not self.satisfeito:
            a1, a2 = 0.40 + 0.40 * coop, 0.40 + 0.42 * coop
            if self.postura == 'neg':
                a1, a2 = a1 - 0.10, a2 - 0.15
            self.rte_aceita = random.random() < a1
            self.req_aceita = self.rte_aceita and random.random() < a2

    def planejar(self, rapido=False):
        t0 = self.criado
        sind = self.tipo == 'sindico'
        self.t_resp = self.t_prop = self.t_dec = self.t_fim = None
        if self.pendente == 'requerido':
            return
        if self.pendente:
            # o caso parou depois da resposta (ou da proposta aceita pelo requerente): cabe tudo antes de agora
            self.recusa = self.critico = None
            janela = (LIMITE - timedelta(minutes=20) - t0).total_seconds() / 3600
            self.t_resp = segundos(t0 + horas(min(atraso_resposta(True, sind), janela * 0.6)))
            if self.pendente == 'proposta':
                self.satisfeito, self.rte_aceita, self.req_aceita = False, True, False
                resto = (LIMITE - timedelta(minutes=10) - self.t_resp).total_seconds() / 3600
                self.t_prop = segundos(self.t_resp + horas(min(atraso_avaliacao(True), resto * 0.7)))
                self.t_dec = segundos(self.t_prop + horas(min(atraso_decisao(), resto * 0.1)))
            return
        if self.recusa or self.critico:
            self.t_fim = acordado(t0 + horas(atraso_recusa(rapido)))
            return
        self.t_resp = acordado(t0 + horas(atraso_resposta(rapido, sind)))
        if self.satisfeito:
            self.t_fim = acordado(self.t_resp + horas(atraso_avaliacao(rapido)))
            return
        self.t_prop = acordado(self.t_resp + horas(atraso_avaliacao(rapido)))
        self.t_dec = segundos(self.t_prop + horas(atraso_decisao()))
        if not self.rte_aceita:
            self.t_fim = self.t_dec
            return
        self.t_fim = acordado(self.t_dec + horas(atraso_proposta(rapido, sind)))

    def concluir(self):
        """Força o caso a terminar antes de agora (usado em casos antigos)."""
        for _ in range(40):
            self.planejar(rapido=True)
            if self.t_fim and self.t_fim <= LIMITE - timedelta(minutes=10):
                return
        janela = (LIMITE - timedelta(minutes=10) - self.criado) / 6
        self.t_resp = None if (self.recusa or self.critico) else self.criado + janela
        self.t_prop = self.t_dec = None
        if not (self.recusa or self.critico or self.satisfeito):
            self.t_prop = self.criado + 2 * janela
            self.t_dec = self.criado + 3 * janela
        self.t_fim = self.criado + 5 * janela
        for nome in ('t_resp', 't_prop', 't_dec', 't_fim'):
            if getattr(self, nome):
                setattr(self, nome, segundos(getattr(self, nome)))

    def estado(self):
        def foi(t):
            return t is not None and t <= LIMITE
        if self.recusa or self.critico:
            return 'sem_acordo' if foi(self.t_fim) else 'aguardando_requerido'
        if not foi(self.t_resp):
            return 'aguardando_requerido'
        if self.satisfeito:
            return 'acordo' if foi(self.t_fim) else 'aguardando_requerente'
        if not foi(self.t_dec):
            return 'aguardando_requerente'
        if not self.rte_aceita:
            return 'sem_acordo'
        if not foi(self.t_fim):
            return 'aguardando_proposta'
        return 'acordo' if self.req_aceita else 'sem_acordo'

    def desfecho(self):
        e = self.estado()
        if e == 'acordo':
            return 'acordo_resposta' if self.satisfeito else 'acordo_proposta'
        if e == 'sem_acordo':
            if self.critico:
                return 'critico'
            if self.recusa:
                return 'recusa'
            return 'requerido_recusou' if self.rte_aceita else 'requerente_recusou'
        return None

    def aberto(self):
        return self.estado() not in ('acordo', 'sem_acordo')

    def esperando_sindico(self):
        return self.tipo == 'sindico' and self.estado() in ('aguardando_requerido', 'aguardando_proposta')


def registrados_ate(c, t):
    return [p for u in c['unidades'] for p in u['moradores'] if p.residencia[2] <= t]


def primeiro_morador(u, t):
    for p in u['moradores']:
        if p.residencia[2] <= t - timedelta(hours=1):
            return p
    return None


def candidatos_alvo(c, u_rte, modo):
    us = c['unidades']
    if c['tipo'] == 'casa':
        if modo == 'vizinho':
            return [u for u in us if 1 <= abs(u['final'] - u_rte['final']) <= 3]
        return [u for u in us if u is not u_rte]
    mesmo_bloco = [u for u in us if u['bloco'] == u_rte['bloco']]
    if modo == 'acima':
        return [u for u in mesmo_bloco if u['andar'] == u_rte['andar'] + 1 and u['final'] == u_rte['final']]
    if modo == 'abaixo':
        return [u for u in mesmo_bloco if u['andar'] == u_rte['andar'] - 1 and u['final'] == u_rte['final']]
    if modo == 'mesmo_andar':
        return [u for u in mesmo_bloco if u['andar'] == u_rte['andar'] and u is not u_rte]
    if modo == 'perto':
        return [u for u in mesmo_bloco if abs(u['andar'] - u_rte['andar']) <= 1 and u is not u_rte]
    pool = mesmo_bloco if random.random() < 0.7 else us
    return [u for u in pool if u is not u_rte]


def categorias_vizinho(c):
    return [cat for cat in VIZINHOS if c['tipo'] in cat['tipos'] and all(t in c['topicos'] for t in cat['topicos'])]


def categorias_sindico(c):
    return [cat for cat in SINDICO if c['tipo'] in cat['tipos']
            and all(t in c['topicos'] for t in cat.get('topicos', ()))
            and (not cat.get('academia') or c['academia'])]


def escolher(lista):
    return random.choices(lista, weights=[x['peso'] for x in lista])[0]


def escolher_reclamacao(opcoes):
    """Uma reclamação pode limitar quais resoluções e respostas combinam com ela (res, parc, neg)."""
    r = random.choice(opcoes)
    return (r, {}) if isinstance(r, str) else (r['texto'], r)


def filtrar(lista, regra, chave):
    return [lista[i] for i in regra[chave]] if chave in regra else list(lista)


def montar_textos_vizinho(caso):
    c, cat, tipo = caso.condo, caso.cat, caso.condo['tipo']
    ctx = contexto(c, caso.criado, caso.requerente.residencia[1], caso.alvo)
    ctx['assunto'] = fmt(por_tipo(cat['assunto'], tipo), ctx)
    ctx['art'] = c['arts']['art_' + cat['art']]
    caso.ctx = ctx
    texto, regra = escolher_reclamacao(por_tipo(cat['reclamacoes'], tipo))
    caso.descricao = fmt(texto, ctx)
    res = random.choice(filtrar(cat['resolucoes'], regra, 'res'))
    caso.res = {k: fmt(por_tipo(v, tipo), ctx) for k, v in res.items()}
    caso.proposta = caso.res['proposta']
    if caso.postura == 'pos' or caso.postura is None:
        caso.resposta = caso.res['resposta']
        caso.resumo_resposta = caso.res['resumo_resposta']
    else:
        parciais = filtrar(por_tipo(cat['parciais'], tipo), regra, 'parc')
        negativas = filtrar(por_tipo(cat['negativas'], tipo), regra, 'neg')
        op = random.choice((parciais if caso.postura == 'parcial' else negativas) or parciais or negativas)
        caso.resposta = fmt(op['texto'], ctx)
        caso.resumo_resposta = fmt(op['resumo'], ctx)


def montar_textos_sindico(caso):
    c, cat, tipo = caso.condo, caso.cat, caso.condo['tipo']
    ctx = contexto(c, caso.criado, caso.requerente.residencia[1])
    if caso.alvo_recorrente:
        ctx['un_alvo'] = ref_unidade(caso.alvo_recorrente)
    caso.ctx = ctx
    texto, regra = escolher_reclamacao(por_tipo(cat['reclamacoes'], tipo))
    caso.descricao = fmt(texto, ctx)
    res = random.choice(cat['resolucoes'])
    caso.res = {k: fmt(v, ctx) for k, v in res.items()}
    caso.proposta = caso.res['proposta']
    parciais, negativas = filtrar(cat['parciais'], regra, 'parc'), filtrar(cat['negativas'], regra, 'neg')
    if caso.postura in ('pos', None):
        caso.resposta = caso.res['resposta']
    elif caso.postura == 'parcial' or not negativas:
        caso.resposta = fmt(random.choice(parciais), ctx)
    else:
        caso.resposta = fmt(random.choice(negativas), ctx)


def montar_textos_levado(caso):
    orig = caso.origem_caso
    ctx = Ctx(orig.ctx)
    caso.ctx = ctx
    opcoes = [x for x in LEVADOS if not x.get('so_vistoria') or orig.cat.get('vistoria')]
    res = random.choice(opcoes)
    caso.res = {k: fmt(v, ctx) for k, v in res.items() if k not in ('chave', 'so_vistoria')}
    caso.proposta = caso.res['proposta']
    if caso.postura in ('pos', None):
        caso.resposta = caso.res['resposta']
    elif caso.postura == 'parcial':
        caso.resposta = fmt(random.choice(LEVADOS_PARCIAIS), ctx)
    else:
        caso.resposta = fmt(random.choice(LEVADOS_NEGATIVAS), ctx)


def novo_caso_vizinho(c, t):
    candidatos = [p for p in registrados_ate(c, t - timedelta(hours=6)) if c not in p.sindico_de]
    if not candidatos:
        return None
    sindico_u = c['sindico_p'].residencia[1] if c['sindico_p'].residencia else None
    for _ in range(12):
        rte = random.choices(candidatos, weights=[p.peso for p in candidatos])[0]
        cat = escolher(categorias_vizinho(c))
        u_rte = rte.residencia[1]
        alvos = [u for u in candidatos_alvo(c, u_rte, cat['alvo'][c['tipo']])
                 if u is not sindico_u and primeiro_morador(u, t)]
        if not alvos:
            continue
        alvo = random.choices(alvos, weights=[u['peso'] for u in alvos])[0]
        req = primeiro_morador(alvo, t)
        caso = Caso(c, 'vizinho', 'direto', t, rte, req, alvo, cat)
        caso.sortear_desfecho(c['coop'], 0.17 - 0.11 * c['coop'])
        montar_textos_vizinho(caso)
        return caso
    return None


def novo_caso_sindico(c, t, rte=None):
    if rte is None:
        candidatos = [p for p in registrados_ate(c, t - timedelta(hours=6)) if c not in p.sindico_de]
        if not candidatos:
            return None
        rte = random.choices(candidatos, weights=[p.peso for p in candidatos])[0]
    cat = escolher(categorias_sindico(c))
    caso = Caso(c, 'sindico', 'direto', t, rte, c['sindico_p'], None, cat)
    if cat.get('usa_alvo'):
        opcoes = [u for u in c['unidades'] if u['moradores'] and u is not rte.residencia[1]
                  and c['sindico_p'] not in u['moradores']]
        caso.alvo_recorrente = random.choice(opcoes)
    caso.sortear_desfecho(c['coop_sindico'], 0.03)
    montar_textos_sindico(caso)
    return caso


def gerar_casos(c):
    """Casos ao longo do tempo: a taxa acompanha o cadastro de moradores e sobe nas primeiras semanas."""
    casos = []
    total = len(c['unidades'])
    regs_final = max(1, len({id(p.residencia[1]) for p in registrados_ate(c, AGORA)}))
    dia = c['inicio'].date()
    while dia <= AGORA.date():
        inicio_dia = datetime(dia.year, dia.month, dia.day)
        idade = (inicio_dia - c['inicio']).total_seconds() / 86400
        parado = c.get('parado_ha') and (AGORA - inicio_dia).days < c['parado_ha']
        if not parado:
            unidades_reg = len({id(p.residencia[1]) for p in registrados_ate(c, inicio_dia + timedelta(hours=12))})
            rampa = min(1.0, 0.35 + 0.65 * max(0.0, idade) / 30)
            lam = c['taxa'] / 30 * total * (unidades_reg / regs_final) * rampa
            for _ in range(poisson(lam)):
                direto = random.random() < c['p_sindico']
                perfil = 'dia' if direto else random.choice(['dia', 'noite'])
                t = segundos(inicio_dia + hora_do_dia(perfil))
                if t <= c['inicio'] + timedelta(hours=2) or t > LIMITE - timedelta(minutes=30):
                    continue
                caso = novo_caso_sindico(c, t) if direto else novo_caso_vizinho(c, t)
                if caso:
                    caso.planejar()
                    casos.append(caso)
        dia += timedelta(days=1)
    return casos


def criar_levado(orig):
    c = orig.condo
    # o bot oferece "Levar ao síndico" assim que o diálogo termina: quem aceita toca em minutos (às vezes horas)
    t = segundos(orig.t_fim + timedelta(minutes=lognormal(20, 1.1, 4, 240)))
    if t > LIMITE - timedelta(minutes=10):
        return None
    caso = Caso(c, 'sindico', 'levado', t, orig.requerente, c['sindico_p'], None, orig.cat)
    caso.origem_caso = orig
    caso.sortear_desfecho(c['coop_sindico'], 0.02)
    montar_textos_levado(caso)
    caso.planejar()
    orig.levado = caso
    return caso


# ---------------------------------------------------------------------------------------------
# Termo de acordo (formato do generate-agreement) e resumo levado ao síndico (generate-summary)
# ---------------------------------------------------------------------------------------------

def termo_de_acordo(caso):
    c, ctx, res = caso.condo, caso.ctx, caso.res
    rte, req = caso.requerente, caso.requerido
    sindico = caso.tipo == 'sindico'
    via_proposta = caso.desfecho() == 'acordo_proposta'
    # "residente no Condomínio Residencial X", mas "residente no condomínio Edifício Y"
    no_condo = f"no {c['nome']}" if c['nome'].startswith('Condomínio') else f"no condomínio {c['nome']}"
    do_condo = 'd' + no_condo[1:]
    qualif_req = f"{req.o_a('síndico', 'síndica')} {do_condo}" if sindico else f'residente {no_condo}'
    considerando = [
        f'- O requerimento protocolado em {marca("data", caso.criado)} com o título: "{caso.titulo}";',
        '- As tratativas realizadas através da plataforma ODRCon;',
        '- O processo de mediação conduzido pela IA SofIA;',
    ]
    if via_proposta:
        considerando.append('- A proposta de solução apresentada pela SofIA e aceita por ambas as partes;')
    art = ctx.get('art')
    if art:
        considerando.append(f'- O disposto no {art} do condomínio;')
    if c.get('estatuto') and caso.cat.get('sossego') and caso.tipo == 'vizinho':
        considerando.append(f"- O dever de não utilizar a unidade de maneira prejudicial ao sossego, à salubridade e à "
                            f"segurança dos demais possuidores, previsto no Art. {c['estatuto'][1]}, inciso IV, da "
                            f"Convenção do Condomínio;")
    objeto = random.choice(OBJETO_FRASES).format(objeto=res['objeto'])
    if sindico:
        obrig = (f"2.1. O REQUERIDO, na qualidade de {req.o_a('síndico', 'síndica')} do condomínio, compromete-se a "
                 f"{res['obrig_sind']}.\n2.2. O REQUERENTE compromete-se a {res['obrig_rte']}.")
    else:
        modelo = random.randrange(3)
        extra = random.random() < 0.5
        if modelo == 0:
            obrig = f"2.1. O REQUERIDO compromete-se a {res['obrig_req']}.\n2.2. O REQUERENTE compromete-se a " \
                    f"{res['obrig_rte']}."
            if extra:
                obrig += '\n2.3. Ambas as partes comprometem-se a manter o diálogo respeitoso e a observar o ' \
                         'Regimento Interno do condomínio.'
        elif modelo == 1:
            obrig = f"O REQUERIDO obriga-se a {res['obrig_req']}.\nO REQUERENTE, por sua vez, compromete-se a " \
                    f"{res['obrig_rte']}."
            if extra:
                obrig += '\nAmbas as partes comprometem-se a manter o diálogo respeitoso e a observar o Regimento ' \
                         'Interno do condomínio.'
        else:
            obrig = f"I - Caberá ao REQUERIDO {res['obrig_req']};\nII - Caberá ao REQUERENTE {res['obrig_rte']}" \
                    + (';\nIII - Ambas as partes comprometem-se a manter o diálogo respeitoso e a observar o Regimento '
                       'Interno do condomínio.' if extra else '.')
    fin = res.get('fin') or random.choice(FIN_PADRAO)
    disp = ('As partes declaram que este acordo foi celebrado de forma livre e espontânea, mediado pela plataforma '
            'ODRCon, comprometendo-se ao seu fiel cumprimento.')
    extra = fmt(random.choice(DISPOSICOES_SINDICO if caso.origem == 'direto' and sindico else DISPOSICOES_EXTRA), ctx)
    if extra:
        disp += ' ' + extra
    gerado = caso.t_fim + timedelta(seconds=random.randint(25, 95))
    linhas = [
        'TERMO DE ACORDO E COMPROMISSO',
        '=============================',
        '',
        'Pelo presente instrumento particular, as partes abaixo qualificadas:',
        '',
        f"REQUERENTE: {rte.nome}, CPF: não informado, residente {no_condo};",
        f'REQUERIDO: {req.nome}, CPF: não informado, {qualif_req};',
        '',
        'DADOS DO CONDOMÍNIO:',
        f"Nome: {c['nome']}",
        f"Endereço: {c['endereco']}",
        'CNPJ: não informado',
        '',
        'CONSIDERANDO:',
        *considerando,
        '',
        'ACORDAM E COMPROMETEM-SE:',
        '',
        'CLÁUSULA 1ª - DO OBJETO',
        objeto,
        '',
        'CLÁUSULA 2ª - DAS OBRIGAÇÕES',
        obrig,
        '',
        'CLÁUSULA 3ª - DOS PRAZOS',
        res['prazo'],
        '',
        'CLÁUSULA 4ª - DAS CONDIÇÕES FINANCEIRAS',
        fin,
        '',
        'CLÁUSULA 5ª - DAS DISPOSIÇÕES GERAIS',
        disp,
        '',
        f"{c['cidade']}, {marca('extenso', caso.t_fim)}",
        '',
        '________________________',
        rte.nome,
        'CPF: não informado',
        '',
        '________________________',
        req.nome,
        'CPF: não informado',
        '',
        '---',
        'Documento gerado automaticamente pela plataforma ODRCon',
        f"Sistema de mediação SofIA em {marca('datahora', gerado)}",
    ]
    return '\n'.join(linhas)


def resumo_executivo(orig, gerado):
    c, ctx, cat, tipo = orig.condo, orig.ctx, orig.cat, orig.condo['tipo']
    rte, req = orig.requerente, orig.requerido
    o_rte, o_req = rte.o_a('o requerente', 'a requerente'), req.o_a('o requerido', 'a requerida')
    d = orig.desfecho()
    paragrafo = [f"Em {marca('data', orig.criado)}, {o_rte}, {rte.o_a('morador', 'moradora')} da {ctx['un_rte']}, "
                 f"relatou {fmt(por_tipo(cat['relato'], tipo), ctx)}."]
    if d == 'recusa':
        paragrafo.append(f"{o_req.capitalize()} não aceitou participar do diálogo, encerrado em "
                         f"{marca('data', orig.t_fim)} sem manifestação sobre o mérito da reclamação.")
    else:
        paragrafo.append(f"Em {marca('data', orig.t_resp)}, {o_req} {orig.resumo_resposta}.")
        prop = orig.res['resumo_proposta']
        if d == 'requerente_recusou':
            paragrafo.append(f"Como {o_rte} não se deu por {rte.o_a('satisfeito', 'satisfeita')}, a SophIA apresentou "
                             f"uma proposta de meio-termo ({prop}), que não foi aceita {rte.o_a('pelo requerente', 'pela requerente')}.")
        else:
            paragrafo.append(f"A SophIA apresentou uma proposta de meio-termo ({prop}), aceita "
                             f"{rte.o_a('pelo requerente', 'pela requerente')}, mas recusada "
                             f"{req.o_a('pelo requerido', 'pela requerida')} em {marca('data', orig.t_fim)}.")
    if d == 'recusa':
        pontos = [f"- Não houve pontos de acordo, pois {o_req} não aceitou participar do diálogo."]
        pendentes = [f"- Manifestação {req.o_a('do requerido', 'da requerida')} sobre {ctx['assunto']}."]
    else:
        pontos = ['- ' + fmt(p, ctx) for p in cat['pontos']]
        if orig.postura in ('pos', 'parcial'):
            pontos.append(f"- {o_req.capitalize()} reconheceu o incômodo relatado e manifestou disposição para ajustes.")
        pendentes = []
    pendentes += ['- ' + fmt(p, ctx) for p in cat['pendentes']]
    recomendacoes = ['- ' + fmt(r, ctx) for r in cat['recomendacoes']]
    linhas = [
        'RESUMO EXECUTIVO DA MEDIAÇÃO',
        '============================',
        '',
        'DADOS DO REQUERIMENTO:',
        f'- Título: {orig.titulo}',
        '- Tipo: mediacao',
        f"- Data de Abertura: {marca('data', orig.criado)}",
        f'- Requerente: {rte.nome}',
        f'- Requerido: {req.nome}',
        f"- Condomínio: {c['nome']}",
        '',
        'RESUMO DAS CONVERSAS:',
        ' '.join(paragrafo),
        '',
        'PONTOS DE ACORDO IDENTIFICADOS:',
        *pontos,
        '',
        'QUESTÕES PENDENTES:',
        *pendentes,
        '',
        'RECOMENDAÇÕES:',
        *recomendacoes,
        '',
        '---',
        f"Gerado automaticamente por SofIA em {marca('datahora', gerado)}",
    ]
    return '\n'.join(linhas)


# ---------------------------------------------------------------------------------------------
# Documentos (regimento e convenção)
# ---------------------------------------------------------------------------------------------

def montar_regimento(c, regras):
    linhas = ['REGIMENTO INTERNO', c['nome'], '']
    ctx = contexto(c, AGORA)
    ctx.update(regras)
    if 'conv' in regras:
        ctx['conv_txt'] = f"{regras['conv']} ({NUMERO_EXTENSO[regras['conv']]})"
    for n, top in enumerate(c['ordem'], 1):
        variantes = TOPICOS[top].get(c['tipo']) or TOPICOS[top]['todos']
        texto = fmt(variantes[c['variante'][top] % len(variantes)], ctx).strip()
        linhas.append(f'Art. {ordinal(n)} - {texto}')
        linhas.append('')
    linhas.append('Este regimento entra em vigor na data de sua aprovação em assembleia geral e obriga todos os '
                  'condôminos, possuidores, inquilinos e visitantes.')
    return '\n'.join(linhas)


def montar_convencao(c):
    a1, a2, a3, a4 = c['estatuto']
    casa = c['tipo'] == 'casa'
    fachada = ('não alterar o padrão das fachadas, muros e gradis aprovado pela administração' if casa
               else 'não alterar a forma e a cor da fachada, das partes e esquadrias externas')
    return '\n'.join([
        'CONVENÇÃO DE CONDOMÍNIO',
        c['nome'],
        'Trechos da convenção registrada no Cartório de Registro de Imóveis',
        '',
        f'Art. {ordinal(a1)} - São direitos dos condôminos usar, fruir e livremente dispor de suas unidades; usar as '
        'partes comuns conforme a sua destinação, sem excluir a utilização dos demais compossuidores; e votar nas '
        'deliberações da assembleia, estando quites.',
        '',
        f'Art. {ordinal(a2)} - São deveres dos condôminos:',
        'I - contribuir para as despesas do condomínio na proporção de suas frações ideais;',
        'II - não realizar obras que comprometam a segurança da edificação;',
        f'III - {fachada};',
        'IV - dar às suas partes a mesma destinação que tem a edificação, e não as utilizar de maneira prejudicial ao '
        'sossego, à salubridade e à segurança dos possuidores, ou aos bons costumes.',
        '',
        f'Art. {ordinal(a3)} - O condômino ou possuidor que não cumprir reiteradamente os seus deveres perante o '
        'condomínio poderá ser constrangido, por deliberação de três quartos dos condôminos restantes, a pagar multa '
        'correspondente até ao quíntuplo do valor da contribuição para as despesas condominiais, conforme a gravidade '
        'das faltas e a reiteração, independentemente das perdas e danos que se apurem (art. 1.337 do Código Civil).',
        '',
        f'Art. {ordinal(a4)} - A administração do condomínio caberá a um síndico, condômino ou não, eleito em '
        'assembleia geral para mandato de até 2 (dois) anos, que poderá renovar-se, competindo-lhe cumprir e fazer '
        'cumprir esta convenção, o regimento interno e as determinações da assembleia.',
        '',
        f'Art. {ordinal(a4 + 1)} - O regimento interno, aprovado em assembleia, disciplinará o uso das áreas comuns, '
        'o horário de silêncio, as obras nas unidades e as penalidades aplicáveis, e os conflitos entre condôminos '
        'serão preferencialmente resolvidos por diálogo ou mediação.',
    ])


def preparar_regimentos():
    for c in CONDOMINIOS:
        tops = list(c['topicos'])
        fim = [t for t in tops if t in ('penalidades', 'mediacao')]
        meio = [t for t in tops if t not in fim]
        inicio = meio[:4]
        resto = meio[4:]
        random.shuffle(inicio)
        random.shuffle(resto)
        c['ordem'] = inicio + resto + fim
        assert 8 <= len(c['ordem']) <= 15, (c['slug'], len(c['ordem']))
        c['variante'] = {t: random.randrange(2) for t in c['ordem']}
        c['arts'] = {f'art_{t}': f'Art. {ordinal(n)} do Regimento Interno' for n, t in enumerate(c['ordem'], 1)}
        c['endereco'] = f"{c['rua']}, {c['numero']}"


# ---------------------------------------------------------------------------------------------
# Simulação completa
# ---------------------------------------------------------------------------------------------

# Quantos casos recentes, no mínimo, devem estar esperando o morador que reclamou avaliar a resposta.
AVALIANDO = {'mirante': 2, 'coqueiral': 2, 'acacias': 1, 'cajueiros': 1, 'enseada': 1, 'imbui': 2, 'morada': 1}
PROPOSTA_PENDENTE = {'mirante': 1, 'coqueiral': 1, 'cajueiros': 1, 'enseada': 1}
# Síndicos com casos esperando por eles há mais de 5 dias (o painel da ODRCon destaca isso).
SINDICOS_ATRASADOS = {'sindico.profissional@demo.odrcon.local': 2, 'sindico.imbui@demo.odrcon.local': 1}
# Mesma janela que o painel usa para dizer que um caso com o síndico foi "levado" depois de um diálogo sem acordo.
JANELA_LEVADO = timedelta(days=3)


def simular():
    equipe, pro, pessoas = montar_mundo()
    preparar_regimentos()

    # Versão 2 do regimento do Enseada Verde (nova regra da piscina, pedida no chamado)
    enseada = next(c for c in CONDOMINIOS if c['slug'] == 'enseada')
    enseada['v2_em'] = segundos(AGORA - timedelta(days=38, hours=4))

    casos = []
    for c in CONDOMINIOS:
        random.seed(f'20261106:casos:{c["slug"]}')   # cada condomínio com sua sequência (ajustar um não mexe nos outros)
        casos += gerar_casos(c)

    # Casos antigos não ficam pendurados: depois de 12 dias, todo diálogo já terminou.
    random.seed('20261106:antigos')
    for caso in casos:
        if caso.aberto() and AGORA - caso.criado > timedelta(days=12):
            caso.concluir()

    # Alguns diálogos esperando a outra parte há 5-12 dias (ninguém respondeu ainda).
    random.seed('20261106:parados')
    for slug, n in (('mirante', 2), ('coqueiral', 2), ('imbui', 1), ('enseada', 1), ('acacias', 1), ('cajueiros', 1)):
        janela = [k for k in casos if k.condo['slug'] == slug and k.tipo == 'vizinho'
                  and timedelta(days=5) <= AGORA - k.criado <= timedelta(days=12)]
        for k in random.sample(janela, min(n, len(janela))):
            k.pendente = 'requerido'
            k.planejar()

    # Respostas recentes que o morador que reclamou ainda não avaliou.
    random.seed('20261106:avaliar')
    for c in CONDOMINIOS:
        meta = AVALIANDO.get(c['slug'], 0) - sum(1 for k in casos if k.condo is c
                                                 and k.estado() == 'aguardando_requerente')
        janela = [k for k in casos if k.condo is c and k.tipo == 'vizinho' and not k.pendente
                  and k.estado() != 'aguardando_requerente' and timedelta(hours=8) <= AGORA - k.criado <= timedelta(days=4)]
        for k in random.sample(janela, max(0, min(meta, len(janela)))):
            k.pendente = 'requerente'
            k.planejar()

    # Alguns em que o morador que reclamou aceitou a proposta da SophIA, que agora espera o vizinho.
    random.seed('20261106:propostas')
    for c in CONDOMINIOS:
        meta = PROPOSTA_PENDENTE.get(c['slug'], 0) - sum(1 for k in casos if k.condo is c
                                                         and k.estado() == 'aguardando_proposta')
        janela = [k for k in casos if k.condo is c and k.tipo == 'vizinho' and not k.pendente
                  and timedelta(days=1) <= AGORA - k.criado <= timedelta(days=5)]
        for k in random.sample(janela, max(0, min(meta, len(janela)))):
            k.recusa, k.postura = False, random.choice(['parcial', 'neg'])
            montar_textos_vizinho(k)
            k.pendente = 'proposta'
            k.planejar()

    # Diálogos sem acordo levados ao síndico.
    levados = []
    for c in CONDOMINIOS:
        random.seed(f'20261106:levados:{c["slug"]}')
        for caso in sorted([k for k in casos if k.condo is c], key=lambda k: k.criado):
            if caso.tipo != 'vizinho' or caso.desfecho() not in ('recusa', 'requerente_recusou', 'requerido_recusou'):
                continue
            if c['sindico_p'] in (caso.requerente, caso.requerido):
                continue
            if random.random() < c['p_escalar']:
                novo = criar_levado(caso)
                if novo:
                    if novo.aberto() and AGORA - novo.criado > timedelta(days=12):
                        novo.concluir()
                    levados.append(novo)
    casos += levados

    # O painel chama de "levado ao síndico" o caso com o síndico aberto até 3 dias depois de um diálogo sem
    # acordo do mesmo morador. Um caso direto nessa janela seria contado como levado: descarta esses poucos.
    falhas = {}
    for k in casos:
        if k.tipo == 'vizinho' and k.desfecho() in ('recusa', 'requerente_recusou', 'requerido_recusou', 'critico'):
            falhas.setdefault(k.requerente.id, []).append(k.t_fim)

    def parece_levado(k):
        return any(timedelta(0) <= k.criado - t <= JANELA_LEVADO for t in falhas.get(k.requerente.id, []))

    casos = [k for k in casos if not (k.tipo == 'sindico' and k.origem == 'direto' and parece_levado(k))]

    # Respostas bloqueadas pelo detector de casos críticos (raras).
    random.seed('20261106:criticos')
    candidatos = [k for k in casos if k.tipo == 'vizinho' and k.desfecho() == 'recusa' and not k.levado
                  and k.condo['tipo'] == 'ap' and k.condo['slug'] in ('mirante', 'coqueiral', 'imbui')]
    for k, (cat, motivo) in zip(random.sample(candidatos, 2), CRITICOS_RESPOSTA):
        k.recusa = False
        k.critico = (cat, motivo)

    # Cada síndico fica com 1 a 4 casos esperando por ele agora. Só alguns esperam há mais de 5 dias (o
    # painel aponta isso): a síndica profissional, que nunca entrou no painel, e a síndica do Imbuí.
    random.seed('20261106:sindicos')

    def espera_desde(k):   # como o painel conta: desde a última movimentação do caso
        return k.t_resp if k.estado() == 'aguardando_proposta' else k.criado

    def novo_esperando(s, horas_min, horas_max):
        ativos = [c for c in s.sindico_de if not c.get('parado_ha')]
        for _ in range(50):
            t = acordado(segundos(AGORA - timedelta(hours=random.uniform(horas_min, horas_max))))
            if t > LIMITE - timedelta(hours=1) or AGORA - t < timedelta(hours=horas_min):
                continue
            k = novo_caso_sindico(random.choice(ativos), t)
            if not k or parece_levado(k):
                continue
            if horas_min < 24 * 5 and random.random() < 0.3:   # já respondeu; a proposta da SophIA espera o síndico
                k.recusa, k.postura = False, 'parcial'
                montar_textos_sindico(k)
                k.pendente = 'proposta'
            else:
                k.pendente = 'requerido'
            k.planejar()
            if k.esperando_sindico():
                return k
        raise RuntimeError(f'não consegui criar caso esperando {s.nome}')

    for s in [p for p in pessoas if p.sindico_de]:
        meta = sum(c['abertos_sindico'] for c in s.sindico_de)
        meta_velhos = min(meta, SINDICOS_ATRASADOS.get(s.email, 0))
        esperando = sorted([k for k in casos if k.requerido is s and k.esperando_sindico()], key=espera_desde)
        velhos = [k for k in esperando if AGORA - espera_desde(k) > timedelta(days=5)]
        recentes = [k for k in esperando if AGORA - espera_desde(k) <= timedelta(days=5)]
        while len(velhos) > meta_velhos:          # o síndico respondeu a estes
            k = velhos.pop()
            k.pendente = None
            k.concluir()
        while len(velhos) + len(recentes) > meta:
            k = recentes.pop(0)
            k.pendente = None
            k.concluir()
        while len(velhos) < meta_velhos:
            k = novo_esperando(s, 24 * 5.3, 24 * 8)
            casos.append(k)
            velhos.append(k)
        while len(velhos) + len(recentes) < meta:
            k = novo_esperando(s, 5, 100)
            casos.append(k)
            recentes.append(k)

    # Ids em ordem cronológica.
    casos.sort(key=lambda k: k.criado)
    for k in casos:
        k.id = novo_id('requerimento')
    return equipe, pro, pessoas, casos


# ---------------------------------------------------------------------------------------------
# Chamados de suporte e visitas ao painel
# ---------------------------------------------------------------------------------------------

def atras(dias=0, horas_=0, minutos=0):
    return segundos(AGORA - timedelta(days=dias, hours=horas_, minutes=minutos))


def montar_chamados(equipe, condos):
    s = {slug: condos[slug]['sindico_p'] for slug in condos}
    ipes = condos['ipes']
    t_ipes = atras(3, 2)
    cobertos = len({id(p.residencia[1]) for p in registrados_ate(ipes, t_ipes)})
    pct = round(100 * cobertos / len(ipes['unidades']))

    def primeiro(p):
        return p.nome.split()[0] if p.nome.split()[0] not in ('José', 'João', 'Maria', 'Ana') else \
            ' '.join(p.nome.split()[:2])

    S, O = 'sindico', 'odrcon'
    chamados = [
        dict(condo='mirante', assunto='Moradores do Bloco C não recebem as mensagens da SophIA', categoria='problema',
             status='em_atendimento', lido_sindico=atras(2, 3), lido_odrcon=atras(6, 4), msgs=[
                 (S, atras(8, 2), 'Bom dia! Três moradores do Bloco C me procuraram dizendo que abriram diálogo pelo '
                                  'WhatsApp, mas os vizinhos do mesmo bloco dizem que nunca receberam a mensagem da '
                                  'SophIA. Os casos aparecem aqui no painel como aguardando o vizinho. Vocês podem '
                                  'verificar?'),
                 (O, atras(7, 23), f"Bom dia, {primeiro(s['mirante'])}! Verificamos os cadastros do Bloco C e "
                                   'encontramos 11 moradores com o telefone incompleto (sem o 9 ou com o DDD errado). Por '
                                   'isso a SophIA não consegue localizá-los no WhatsApp, e eles só veem o convite pelo '
                                   'portal. As unidades são: C-302, C-404, C-501, C-603, C-704, C-801, C-902, C-1003, '
                                   'C-1101, C-1304 e C-1402.'),
                 (S, atras(7, 2), 'Recebi a lista, obrigado. Vou pedir para a portaria confirmar os números com os '
                                  'moradores ainda esta semana.'),
                 (O, atras(6, 4), 'Perfeito. Assim que os telefones forem corrigidos no cadastro, os próprios moradores '
                                   'conseguem reenviar os convites pendentes pelo menu da SophIA. Deixamos o chamado '
                                   'aberto até você confirmar.'),
                 (S, atras(2, 3), 'Atualizamos 8 dos 11 cadastros. Os outros três moradores (C-1101, C-1304 e C-1402) '
                                  'estão viajando e só voltam no fim do mês. Podemos manter o chamado aberto até lá?'),
             ]),
        dict(condo='enseada', assunto='Atualizar o regimento com a nova regra da piscina', categoria='regras',
             status='resolvido', lido_sindico=atras(38, 1), lido_odrcon=atras(38, 4), resolvido=atras(38, 4), msgs=[
                 (S, atras(40, 5), 'Olá! Na assembleia de sábado aprovamos uma nova regra para a piscina: no máximo 4 '
                                   'convidados por unidade e funcionamento só até as 21h. Como faço para atualizar o '
                                   'regimento que a SophIA usa nas mediações?'),
                 (O, atras(40, 1), f"Olá, {primeiro(s['enseada'])}! Você pode enviar o texto do novo artigo por aqui "
                                   'mesmo, de preferência junto com a ata da assembleia. Nós publicamos a nova versão do '
                                   'regimento, e a SophIA passa a considerá-la nos próximos diálogos. A versão anterior '
                                   'fica guardada no histórico.'),
                 (S, atras(39, 4), 'Segue a redação aprovada: "A piscina funciona diariamente, das 8h às 21h. Cada '
                                   'unidade pode levar até 4 (quatro) convidados, que devem estar acompanhados do morador '
                                   'responsável." A ata assinada eu envio amanhã por e-mail.'),
                 (O, atras(38, 4), 'Pronto! A versão 2 do regimento já está ativa, com o novo artigo da piscina. Os '
                                    'diálogos abertos a partir de agora já seguem a regra nova. Qualquer ajuste, é só '
                                    'chamar por aqui.'),
             ]),
        dict(condo='cajueiros', assunto='Inclusão das casas da segunda etapa', categoria='cadastro', status='aberto',
             lido_sindico=atras(2, 6), lido_odrcon=None, msgs=[
                 (S, atras(2, 6), 'Boa tarde! A construtora entregou as casas da segunda etapa (Casa 121 a Casa 128), e '
                                  'os novos moradores já estão se mudando. Como faço para incluir essas unidades na '
                                  'ODRCon e liberar o cadastro deles?'),
             ]),
        dict(condo='coqueiral', assunto='Posso ver o que foi conversado em um caso?', categoria='duvida',
             status='resolvido', lido_sindico=atras(54, 5), lido_odrcon=atras(54, 4), resolvido=atras(54, 4), msgs=[
                 (S, atras(55), 'Um morador me contou que tentou resolver um problema com o vizinho pela SophIA e não '
                                'deu certo. Consigo ver o que foi conversado entre eles para entender melhor a situação?'),
                 (O, atras(54, 10), f"Olá, {primeiro(s['coqueiral'])}! Por uma regra de privacidade da ODRCon, o síndico "
                                    'não tem acesso à reclamação original nem à conversa dos diálogos entre vizinhos. No '
                                    'painel você vê as unidades envolvidas, as datas, a situação e, quando há acordo, o '
                                    'termo de acordo. É isso que permite aos moradores falar com franqueza.'),
                 (S, atras(54, 8), 'Entendi. E se o morador quiser que eu saiba o que aconteceu?'),
                 (O, atras(54, 6), 'Quando o diálogo termina sem acordo, a SophIA oferece ao morador a opção de levar a '
                                    'situação ao síndico. Nesse caso, você recebe um resumo do diálogo como um caso '
                                    'direcionado a você, e ele aparece na sua lista de pendências aqui no painel.'),
                 (S, atras(54, 5), 'Perfeito, obrigada pelo esclarecimento!'),
             ]),
        dict(condo='mirante', assunto='Relatório para a assembleia de dezembro', categoria='outro',
             status='em_atendimento', lido_sindico=atras(4, 5), lido_odrcon=atras(1, 3), msgs=[
                 (S, atras(4, 5), 'Olá, equipe! Teremos assembleia geral ordinária em dezembro e gostaria de apresentar '
                                  'os resultados da SophIA no condomínio desde a implantação. Vocês conseguem me ajudar '
                                  'com um relatório?'),
                 (O, atras(1, 3), f"Olá, {primeiro(s['mirante'])}! Conseguimos sim. Vamos preparar um relatório com o "
                                  'número de diálogos por mês, a taxa de acordos, os assuntos mais frequentes e o tempo '
                                  'médio de resposta, sem identificar moradores nem o conteúdo das conversas. Enviamos a '
                                  'versão em PDF até o fim de novembro, combinado?'),
             ]),
        dict(condo='ipes', assunto='Como aumentar o cadastro dos moradores?', categoria='cadastro',
             status='em_atendimento', lido_sindico=atras(12, 6), lido_odrcon=atras(3, 2), msgs=[
                 (S, atras(13), 'Começamos há pouco tempo e só uma parte dos moradores se cadastrou até agora. Vocês '
                                'têm algum material para divulgar a SophIA no condomínio?'),
                 (O, atras(12, 9), f"Temos sim, {primeiro(s['ipes'])}! Vou enviar por aqui um cartaz com QR code para os "
                                    'elevadores e um texto pronto para o grupo de WhatsApp dos moradores. Condomínios que '
                                    'divulgam nas primeiras semanas costumam ter bem mais cadastros no primeiro mês.'),
                 (S, atras(12, 6), 'Ótimo, recebi. Vamos colocar os cartazes nos quatro blocos nesta semana.'),
                 (O, t_ipes, f'Passando para acompanhar: o cadastro chegou a {pct}% das unidades desde a divulgação. Se '
                             'quiser, podemos fazer uma apresentação rápida, de 15 minutos, na próxima reunião de '
                             'moradores.'),
             ]),
        dict(condo='imbui', assunto='A SophIA substitui a administração?', categoria='duvida', status='resolvido',
             lido_sindico=atras(69, 7), lido_odrcon=atras(69, 6), resolvido=atras(69, 6), msgs=[
                 (S, atras(70), 'Alguns moradores perguntaram se, com a SophIA, ainda podem falar diretamente com a '
                                'administração. Como devo orientar?'),
                 (O, atras(69, 9), f"Olá, {primeiro(s['imbui'])}! Pode orientar que sim: a SophIA é um canal a mais, "
                                    'para os moradores tentarem resolver entre si antes de chegar à administração. Quando '
                                    'preferirem, eles também podem direcionar a reclamação ao síndico pela própria SophIA.'),
                 (S, atras(69, 7), 'Ótimo, vou repassar no grupo. Obrigada!'),
             ]),
        dict(condo='imbui', assunto='Troca de síndico em janeiro', categoria='cadastro', status='aberto',
             lido_sindico=atras(0, 9, 30), lido_odrcon=None, msgs=[
                 (S, atras(0, 9, 30), 'Olá! Meu mandato termina em janeiro, e a assembleia vai eleger o novo síndico. Como '
                                   'fica o acesso ao painel? O novo síndico recebe um login próprio, e o histórico dos '
                                   'casos continua disponível para ele?'),
             ]),
        dict(condo='morada', assunto='Morador sem WhatsApp pode participar?', categoria='duvida', status='resolvido',
             lido_sindico=atras(29, 8), lido_odrcon=atras(29, 7), resolvido=atras(29, 7), msgs=[
                 (S, atras(30), 'Temos alguns moradores idosos que não usam WhatsApp. Eles podem participar dos '
                                'diálogos da SophIA?'),
                 (O, atras(29, 10), f"Podem sim, {primeiro(s['morada'])}! Quem não tem WhatsApp cadastrado recebe e "
                                    'responde os diálogos pelo portal da ODRCon, com e-mail e senha. Se preferirem, um '
                                    'familiar pode ajudar no acesso. O importante é que o morador esteja cadastrado na '
                                    'casa.'),
                 (S, atras(29, 8), 'Entendi, vou avisar as famílias. Obrigado!'),
             ]),
        dict(condo='coqueiral', assunto='Morador recebeu a mesma mensagem duas vezes', categoria='problema',
             status='resolvido', lido_sindico=atras(23, 6), lido_odrcon=atras(23, 10), resolvido=atras(23, 9, 50), msgs=[
                 (S, atras(24), 'Um morador reclamou que recebeu duas vezes a mesma mensagem da SophIA sobre um '
                                'diálogo. Isso é normal?'),
                 (O, atras(23, 10), f"Obrigado por avisar, {primeiro(s['coqueiral'])}! Identificamos uma instabilidade "
                                    'no envio na última terça-feira, à noite, que duplicou algumas notificações. Já foi '
                                    'corrigida, e nenhum diálogo foi afetado. Pedimos desculpas pelo transtorno.'),
             ]),
        dict(condo='coqueiral', assunto='Como responder aos casos levados ao síndico?', categoria='duvida',
             status='resolvido', lido_sindico=atras(5, 8), lido_odrcon=atras(5, 7), resolvido=atras(5, 7), msgs=[
                 (S, atras(6), 'Recebi no painel alguns casos levados ao síndico depois de diálogos sem acordo. Como eu '
                               'respondo? Não encontrei o botão aqui.'),
                 (O, atras(5, 10), f"Olá, {primeiro(s['coqueiral'])}! O painel é só para consulta. A resposta aos casos "
                                   'é feita pela SophIA no WhatsApp, no mesmo número do seu cadastro: basta abrir a '
                                   'conversa com a SophIA e escolher "Meus diálogos". Também dá para responder pelo '
                                   'portal da ODRCon, na área de requerimentos.'),
                 (S, atras(5, 8), 'Consegui pelo WhatsApp, obrigada! Ficou bem mais fácil.'),
             ]),
        dict(condo='solar', assunto='A SophIA atende reclamação sobre a taxa de condomínio?', categoria='duvida',
             status='resolvido', lido_sindico=atras(47, 3), lido_odrcon=atras(47, 2), resolvido=atras(47, 2), msgs=[
                 (S, atras(48), 'Bom dia. Um morador quis abrir diálogo pela SophIA para reclamar do valor da taxa de '
                                'condomínio. Isso pode ser tratado por ela?'),
                 (O, atras(47, 10), f"Bom dia, {primeiro(s['solar'])}! A SophIA é voltada a conflitos de convivência "
                                    'entre moradores, como barulho, vagas e obras. Questões financeiras, como o valor da '
                                    'taxa, devem ser tratadas com a administração ou na assembleia. Se quiser, '
                                    'preparamos um aviso explicando isso aos moradores.'),
                 (S, atras(47, 3), 'Não precisa, vou explicar na próxima reunião. Obrigado.'),
             ]),
        dict(condo='mirante', assunto='Ex-morador continua cadastrado na unidade B-804', categoria='cadastro',
             status='resolvido', lido_sindico=atras(32, 7), lido_odrcon=atras(32, 10), resolvido=atras(32, 10), msgs=[
                 (S, atras(33), 'O morador da B-804 vendeu o apartamento e se mudou no mês passado, mas continua '
                                'cadastrado na unidade. Como faço para remover o cadastro dele?'),
                 (O, atras(32, 10), f"Olá, {primeiro(s['mirante'])}! Removemos o vínculo dele com a unidade B-804. O "
                                    'histórico dos diálogos fica guardado, mas ele não recebe mais mensagens sobre o '
                                    'condomínio. O novo proprietário pode se cadastrar pelo link de convite.'),
             ]),
        dict(condo='ipes', assunto='Incluir a convenção do condomínio', categoria='regras', status='em_atendimento',
             lido_sindico=atras(4, 8), lido_odrcon=atras(4, 10), msgs=[
                 (S, atras(9), 'Além do regimento, vocês podem incluir a convenção do condomínio para a SophIA '
                               'consultar? Ela tem as regras de multa e os deveres dos condôminos.'),
                 (O, atras(8, 10), 'Podemos sim! Envie o texto da convenção por aqui ou o PDF por e-mail. Vamos revisar '
                                   'a formatação e publicar junto com o regimento.'),
                 (S, atras(5, 3), 'Enviei o PDF por e-mail hoje cedo. São 48 páginas, mas os artigos mais usados são os '
                                  'de deveres e penalidades.'),
                 (O, atras(4, 10), 'Recebido! Vamos publicar os trechos de deveres, penalidades e administração até o fim '
                                   'da semana que vem e avisamos por aqui.'),
             ]),
    ]
    for ch in chamados:
        ch['id'] = novo_id('chamado')
        ch['c'] = condos[ch['condo']]
        ch['sindico'] = ch['c']['sindico_p']
        ch['msgs'] = [dict(id=novo_id('chamado_mensagem'), papel=p, t=t, texto=x,
                           autor=ch['sindico'] if p == S else equipe) for p, t, x in ch['msgs']]
        ch['criado'] = ch['msgs'][0]['t']
        ch['atualizado'] = max(ch['msgs'][-1]['t'], ch.get('resolvido') or ch['msgs'][-1]['t'])
    return chamados


def visitas(equipe):
    linhas = []
    for c in CONDOMINIOS:
        s = c['sindico_p']
        if c['visita_horas'] is None or any(v[0] is s for v in linhas):
            continue
        ultima = atras(horas_=c['visita_horas'])
        anterior = segundos(ultima - timedelta(days=random.uniform(1.5, 5)))
        linhas.append((s, 'sindico', anterior, ultima))
    linhas.append((equipe, 'odrcon', atras(3, 1), atras(1, 2)))
    return linhas


# ---------------------------------------------------------------------------------------------
# Validação (falha alto se algo sair do que o bot gravaria)
# ---------------------------------------------------------------------------------------------

def validar(pessoas, casos, chamados, visitas_, equipe):
    erros = []
    for k in casos:
        if not (180 <= len(k.resposta) <= 280):
            erros.append(f'resposta com {len(k.resposta)} caracteres ({k.cat["chave"]}): {k.resposta}')
        if len(k.proposta) > 500:
            erros.append(f'proposta com {len(k.proposta)} caracteres ({k.cat["chave"]}): {k.proposta}')
        feitos = [t for t in (k.criado, k.t_resp, k.t_fim) if t and t <= LIMITE]
        if feitos != sorted(feitos) or len(set(feitos)) != len(feitos):
            erros.append(f'datas fora de ordem no caso {k.id}')
        if k.criado < k.condo['inicio'] or k.requerente.residencia[2] > k.criado:
            erros.append(f'caso {k.id} antes do cadastro do condomínio ou do morador')
        if k.tipo == 'vizinho' and (k.requerido.residencia[1] is not k.alvo or k.requerido.residencia[2] > k.criado):
            erros.append(f'requerido não morava na unidade requerida no caso {k.id}')
    fones = [p.telefone for p in pessoas if p.telefone]
    if len(fones) != len(set(fones)) or any(not f.startswith('(00) 9') or len(f) != 15 for f in fones):
        erros.append('telefones fora do padrão (00) 9XXXX-XXXX ou repetidos')
    ultima = {p.id: u for p, _, _, u in visitas_}
    for ch in chamados:
        s = ch['sindico']
        for m in ch['msgs']:
            if m['t'] > ultima.get(m['autor'].id, AGORA - timedelta(days=9999)):
                erros.append(f"mensagem escrita depois da última visita do autor: {ch['assunto']}")
        if ch['lido_sindico'] and ch['lido_sindico'] > ultima.get(s.id, AGORA - timedelta(days=9999)):
            erros.append(f"lido_sindico_em depois da última visita do síndico: {ch['assunto']}")
        if ch['lido_odrcon'] and ch['lido_odrcon'] > ultima[equipe.id]:
            erros.append(f"lido_odrcon_em depois da última visita da equipe: {ch['assunto']}")
        ts = [m['t'] for m in ch['msgs']]
        if ts != sorted(ts) or any(a['papel'] == b['papel'] for a, b in zip(ch['msgs'], ch['msgs'][1:])):
            erros.append(f"mensagens fora de ordem ou sem alternar: {ch['assunto']}")
    if erros:
        raise SystemExit('Validação falhou:\n' + '\n'.join(erros[:40]))


# ---------------------------------------------------------------------------------------------
# SQL
# ---------------------------------------------------------------------------------------------

DEMO = f"'{PREFIXO}-%'"


def sql_remocao():
    return f"""-- Linhas filhas primeiro; os gatilhos de auditoria gravam em audit_log a cada DELETE,
-- por isso audit_log é limpo por último.
delete from painel.chamado_mensagens where id::text like {DEMO} or chamado_id::text like {DEMO};
delete from painel.chamados where id::text like {DEMO} or condominio_id::text like {DEMO};
delete from painel.visitas where user_id::text like {DEMO};
delete from public.security_events where id::text like {DEMO} or user_id::text like {DEMO};
delete from public.conversas where id::text like {DEMO} or requerimento_id::text like {DEMO} or user_id::text like {DEMO};
delete from public.requerimentos where id::text like {DEMO} or condominio_id::text like {DEMO};
delete from public.documentos where id::text like {DEMO} or condominio_id::text like {DEMO};
delete from public.condomino_residencias where id::text like {DEMO} or user_id::text like {DEMO} or condominio_id::text like {DEMO};
delete from public.unidades where id::text like {DEMO} or condominio_id::text like {DEMO};
delete from public.condominio_sindicos where condominio_id::text like {DEMO} or user_id::text like {DEMO};
delete from public.condomino_condominios where condominio_id::text like {DEMO} or user_id::text like {DEMO};
delete from public.user_roles where id::text like {DEMO} or user_id::text like {DEMO};
delete from public.profiles where id::text like {DEMO} or user_id::text like {DEMO};
delete from auth.identities where id::text like {DEMO} or user_id::text like {DEMO};
delete from auth.users where id::text like {DEMO};   -- sessões e tokens saem em cascata
delete from auth.audit_log_entries where payload->>'actor_id' like {DEMO};
delete from public.condominios where id::text like {DEMO};   -- martins_condominio_config sai em cascata
delete from public.audit_log
 where record_id::text like {DEMO} or condominio_id::text like {DEMO}
    or (table_name = 'profiles' and (new_data->>'user_id' like {DEMO} or old_data->>'user_id' like {DEMO}));
"""


def insert(tabela, colunas, linhas, lote=200):
    blocos = []
    for i in range(0, len(linhas), lote):
        valores = ',\n'.join('  (' + ', '.join(l) + ')' for l in linhas[i:i + lote])
        blocos.append(f'insert into {tabela} ({", ".join(colunas)}) values\n{valores};')
    return '\n\n'.join(blocos)


FUNCAO_DATAS = r"""-- Completa as datas dentro dos textos ([[data:...]], [[datahora:...]], [[extenso:...]]), sempre
-- relativas ao momento em que este arquivo é aplicado. Função temporária: some ao fim da sessão.
create or replace function pg_temp.datas(t text) returns text language plpgsql as $f$
declare
  m text[];
  ts timestamp;
  meses text[] := array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro',
                        'outubro','novembro','dezembro'];
  r text;
begin
  loop
    m := regexp_match(t, '\[\[(data|datahora|extenso):([^\]]+)\]\]');
    exit when m is null;
    ts := (now() - m[2]::interval) at time zone 'America/Sao_Paulo';
    r := case m[1]
           when 'data' then to_char(ts, 'DD/MM/YYYY')
           when 'datahora' then to_char(ts, 'DD/MM/YYYY, HH24:MI:SS')
           else case when extract(day from ts) = 1 then '1º' else extract(day from ts)::int::text end
                || ' de ' || meses[extract(month from ts)::int] || ' de ' || extract(year from ts)::int
         end;
    t := replace(t, '[[' || m[1] || ':' || m[2] || ']]', r);
  end loop;
  return t;
end $f$;
"""


def gerar_sql(equipe, pessoas, casos, criticos, chamados, visitas_):
    partes = []
    login = [p for p in pessoas if p.email]
    nao_moradores = [p for p in login if not p.residencia]

    # perfis e papéis (antes de auth.users: o gatilho handle_new_user só completa o que faltar)
    partes.append('-- Perfis de todos os usuários da demo (moradores sem login têm só o perfil)')
    partes.append(insert('public.profiles', ['id', 'user_id', 'full_name', 'phone', 'created_at', 'updated_at'],
                         [(q(p.perfil_id), q(p.id), q(p.nome), q(p.telefone), sql_ts(p.criado), sql_ts(p.criado))
                          for p in pessoas]))
    papeis = []
    for p in pessoas:
        for papel in p.papeis:
            papeis.append((q(novo_id('papel')), q(p.id), q(papel), sql_ts(p.criado)))
    partes.append(insert('public.user_roles', ['id', 'user_id', 'role', 'created_at'], papeis))

    partes.append(f"-- Logins (senha {SENHA}), no formato que o GoTrue espera")
    usuarios, identidades = [], []
    for p in login:
        usuarios.append((
            "'00000000-0000-0000-0000-000000000000'", q(p.id), "'authenticated'", "'authenticated'", q(p.email),
            f"extensions.crypt({q(SENHA)}, extensions.gen_salt('bf'))", sql_ts(p.criado + timedelta(seconds=3)),
            "''", "''", "''", "''",
            sql_json({'provider': 'email', 'providers': ['email']}),
            sql_json({'full_name': p.nome, 'email_verified': True}),
            sql_ts(p.criado), sql_ts(p.criado + timedelta(seconds=4))))
        identidades.append((
            q(novo_id('identidade')), q(p.id), q(p.id),
            sql_json({'sub': p.id, 'email': p.email, 'email_verified': False, 'phone_verified': False}),
            "'email'", sql_ts(p.criado + timedelta(seconds=2)), sql_ts(p.criado + timedelta(seconds=2)),
            sql_ts(p.criado + timedelta(seconds=2))))
    partes.append(insert('auth.users', ['instance_id', 'id', 'aud', 'role', 'email', 'encrypted_password',
                                        'email_confirmed_at', 'confirmation_token', 'recovery_token',
                                        'email_change_token_new', 'email_change', 'raw_app_meta_data',
                                        'raw_user_meta_data', 'created_at', 'updated_at'], usuarios))
    partes.append(insert('auth.identities', ['id', 'provider_id', 'user_id', 'identity_data', 'provider',
                                             'last_sign_in_at', 'created_at', 'updated_at'], identidades))
    ids = ', '.join(q(p.id) for p in nao_moradores)
    partes.append(f"-- handle_new_user dá o papel 'condomino' a todo login novo; quem não mora em nenhum condomínio "
                  f"não fica com ele\ndelete from public.user_roles where role = 'condomino' and user_id in ({ids});")

    # condomínios
    linhas = []
    for c in CONDOMINIOS:
        s = c['sindico_p']
        linhas.append((q(c['id']), q(c['nome']), q(c['endereco']), q(s.nome), q(c['telefone']), q(s.email),
                       q(c['cidade']), q(c['uf']), q(c['bairro']), q(c['cep']), q(c['rua']), q(c['numero']), q(s.id),
                       sql_ts(c['inicio']), sql_ts(c['inicio'])))
    partes.append('-- Condomínios (os gatilhos criam condomino_condominios do síndico e martins_condominio_config)')
    partes.append(insert('public.condominios', ['id', 'nome', 'endereco', 'responsavel', 'telefone', 'email', 'cidade',
                                                'estado', 'bairro', 'cep', 'rua', 'numero', 'sindico_id',
                                                'created_at', 'updated_at'], linhas))
    partes.append(insert('public.condominio_sindicos', ['condominio_id', 'user_id', 'promovido_por', 'created_at'],
                         [(q(c['id']), q(c['sindico_p'].id), q(equipe.id), sql_ts(c['inicio'])) for c in CONDOMINIOS]))

    # unidades e residências
    linhas = []
    for c in CONDOMINIOS:
        t = c['inicio'] + timedelta(minutes=5)
        for u in c['unidades']:
            linhas.append((q(u['id']), q(c['id']), q(u['nome']), q(u['tipo']), 'true', sql_ts(t), sql_ts(t)))
    partes.append('-- Todas as unidades de cada condomínio')
    partes.append(insert('public.unidades', ['id', 'condominio_id', 'nome_numero', 'tipo', 'ativo', 'created_at',
                                             'updated_at'], linhas, lote=400))
    residentes = sorted([p for p in pessoas if p.residencia], key=lambda p: p.residencia[3])
    partes.append('-- Moradores cadastrados (só uma parte das unidades)')
    partes.append(insert('public.condomino_residencias', ['id', 'user_id', 'condominio_id', 'unidade', 'created_at',
                                                          'updated_at'],
                         [(q(p.residencia[3]), q(p.id), q(p.residencia[0]['id']), q(p.residencia[1]['nome']),
                           sql_ts(p.residencia[2]), sql_ts(p.residencia[2])) for p in residentes], lote=400))

    # documentos
    linhas = []
    for c in CONDOMINIOS:
        for d in c['documentos']:
            linhas.append((q(d['id']), q(c['id']), q(d['tipo']), q(d['titulo']), q(d['conteudo']), str(d['versao']),
                           'true' if d['ativo'] else 'false', sql_data(d['vigencia']), sql_ts(d['criado']),
                           sql_ts(d['atualizado'])))
    partes.append('-- Regimentos (e trechos de convenção) que a SophIA consulta')
    partes.append(insert('public.documentos', ['id', 'condominio_id', 'tipo', 'titulo', 'conteudo', 'versao', 'ativo',
                                               'data_vigencia', 'created_at', 'updated_at'], linhas, lote=20))

    # requerimentos, conversas e eventos
    reqs, convs, eventos, recusadas = [], [], [], []
    for k in casos:
        e, d = k.estado(), k.desfecho()
        fechado = e in ('acordo', 'sem_acordo')
        resumo = k.proposta if (e == 'aguardando_proposta' or d == 'acordo_proposta') else None
        termo = termo_de_acordo(k) if e == 'acordo' else None
        if d == 'requerido_recusou':
            # entra como estava antes da recusa (proposta guardada) e o UPDATE abaixo encerra limpando a proposta
            fechado, resumo = False, k.proposta
            recusadas.append((q(k.id) + '::uuid', sql_ts(k.t_fim)))
        reqs.append((q(k.id), "'mediacao'", q(k.titulo), sql_txt(k.descricao_final), q(k.requerente.id),
                     q(k.requerido.id), q(k.alvo['nome'] if k.alvo else None), q(k.condo['id']),
                     "'encerrado'" if fechado else "'aberto'", sql_ts(k.t_fim if fechado else None),
                     sql_ts(k.t_fim if e == 'acordo' else None), sql_ts(k.t_fim if d == 'acordo_proposta' else None),
                     q(resumo), sql_txt(termo), sql_ts(k.criado), sql_ts(k.criado)))
        if k.t_resp and k.t_resp <= LIMITE and not (k.recusa or k.critico):
            convs.append((q(novo_id('conversa')), q(k.id), q(k.requerido.id), q(k.resposta), "'usuario'", 'false',
                          sql_ts(k.t_resp)))
        if d == 'acordo_proposta':
            eventos.append((k.t_fim, 'PROPOSTA_IA_ACEITA_REQUERIDO', f'Requerido aceitou proposta da IA: {k.id}',
                            k.requerido))
        if d == 'critico':
            cat, motivo = k.critico
            eventos.append((k.t_fim, 'SOPHIA_CASO_CRITICO',
                            f"Resposta de {rotulo_bot(k.alvo)} no caso {k.id} bloqueada [{cat}]: {motivo}", k.requerido))
    for t, p, cat, motivo in criticos:
        eventos.append((t, 'SOPHIA_CASO_CRITICO',
                        f"Reclamação de {rotulo_bot(p.residencia[1])} bloqueada [{cat}]: {motivo}", p))
    eventos.sort(key=lambda x: x[0])
    partes.append('-- Casos, exatamente como o bot grava (OdrRepository): situação derivada com as regras do EstadoCaso')
    partes.append(insert('public.requerimentos', ['id', 'tipo', 'titulo', 'descricao', 'requerente_id', 'requerido_id',
                                                  'unidade_requerida', 'condominio_id', 'status', 'encerrado_at',
                                                  'requerente_concordou_em', 'requerido_concordou_em',
                                                  'resumo_conversa', 'documento_final', 'created_at', 'updated_at'],
                         reqs, lote=50))
    valores = ',\n'.join(f'  ({i}, {t})' for i, t in recusadas)
    partes.append(f"""-- Proposta da SophIA recusada pelo vizinho: o bot grava a proposta (salvarProposta) e depois encerra
-- limpando-a (encerrarSemAcordo). O gatilho de auditoria guarda as duas versões, e é pelo audit_log que o
-- painel sabe que houve proposta.
update public.requerimentos r
   set status = 'encerrado', encerrado_at = v.encerrado_at, resumo_conversa = null
  from (values
{valores}
  ) as v(id, encerrado_at)
 where r.id = v.id;""")
    partes.append('-- Resposta do requerido (a única conversa que o bot grava)')
    partes.append(insert('public.conversas', ['id', 'requerimento_id', 'user_id', 'mensagem', 'tipo', 'ia_ativa',
                                              'created_at'], convs))
    partes.append('-- Rastro das propostas aceitas e dos casos críticos')
    partes.append(insert('public.security_events', ['id', 'event_type', 'event_description', 'user_id', 'created_at'],
                         [(q(novo_id('evento')), q(tp), q(desc), q(p.id), sql_ts(t)) for t, tp, desc, p in eventos]))

    # chamados e visitas
    partes.append('-- Chamados de suporte entre síndicos e a equipe da ODRCon')
    partes.append(insert('painel.chamados', ['id', 'condominio_id', 'aberto_por', 'assunto', 'categoria', 'status',
                                             'created_at', 'atualizado_em', 'resolvido_em', 'lido_sindico_em',
                                             'lido_odrcon_em'],
                         [(q(ch['id']), q(ch['c']['id']), q(ch['sindico'].id), q(ch['assunto']), q(ch['categoria']),
                           q(ch['status']), sql_ts(ch['criado']), sql_ts(ch['atualizado']), sql_ts(ch.get('resolvido')),
                           sql_ts(ch['lido_sindico']), sql_ts(ch['lido_odrcon'])) for ch in chamados]))
    partes.append(insert('painel.chamado_mensagens', ['id', 'chamado_id', 'autor_id', 'autor_papel', 'mensagem',
                                                      'created_at'],
                         [(q(m['id']), q(ch['id']), q(m['autor'].id), q(m['papel']), q(m['texto']), sql_ts(m['t']))
                          for ch in chamados for m in ch['msgs']]))
    partes.append('-- Última visita de cada login ao painel (a síndica profissional nunca entrou)')
    partes.append(insert('painel.visitas', ['user_id', 'area', 'anterior_em', 'ultima_em'],
                         [(q(p.id), q(area), sql_ts(a), sql_ts(u)) for p, area, a, u in visitas_]))
    return '\n\n'.join(partes)


def main():
    equipe, pro, pessoas, casos = simular()
    condos = {c['slug']: c for c in CONDOMINIOS}

    # textos finais: descrição dos levados ao síndico = resumo executivo do diálogo sem acordo
    random.seed('20261106:textos')
    for k in casos:
        k.descricao_final = (resumo_executivo(k.origem_caso, k.criado - timedelta(seconds=random.randint(20, 80)))
                             if k.origem == 'levado' else k.descricao)

    # documentos
    for c in CONDOMINIOS:
        criado = segundos(c['inicio'] + timedelta(hours=random.uniform(2, 30)))
        vigencia = AGORA - timedelta(days=random.randint(400, 2600))
        if c.get('regras_v2'):
            c['documentos'].append(dict(id=novo_id('documento'), tipo='regimento', versao=1, ativo=False,
                                        titulo=f"Regimento Interno do {c['curto']}",
                                        conteudo=montar_regimento(c, c['regras']), vigencia=vigencia, criado=criado,
                                        atualizado=c['v2_em']))
            regras2 = dict(c['regras'], **c['regras_v2'])
            c['documentos'].append(dict(id=novo_id('documento'), tipo='regimento', versao=2, ativo=True,
                                        titulo=f"Regimento Interno do {c['curto']}",
                                        conteudo=montar_regimento(c, regras2), vigencia=c['v2_em'] - timedelta(days=2),
                                        criado=c['v2_em'], atualizado=c['v2_em']))
        else:
            c['documentos'].append(dict(id=novo_id('documento'), tipo='regimento', versao=1, ativo=True,
                                        titulo=f"Regimento Interno do {c['curto']}",
                                        conteudo=montar_regimento(c, c['regras']), vigencia=vigencia, criado=criado,
                                        atualizado=criado))
        if c.get('estatuto'):
            t = segundos(criado + timedelta(minutes=random.randint(5, 50)))
            c['documentos'].append(dict(id=novo_id('documento'), tipo='estatuto', versao=1, ativo=True,
                                        titulo=f"Convenção do {c['curto']} (trechos)", conteudo=montar_convencao(c),
                                        vigencia=vigencia - timedelta(days=random.randint(30, 400)), criado=t,
                                        atualizado=t))

    # reclamações bloqueadas pelo detector de casos críticos (não viram caso)
    criticos = []
    candidatos = [p for p in pessoas if p.residencia and p.residencia[0]['tipo'] == 'ap'
                  and not p.sindico_de and not p.residencia[0].get('parado_ha')]
    for cat, motivo in CRITICOS_RECLAMACAO:
        p = random.choice(candidatos)
        c = p.residencia[0]
        inicio = max(p.residencia[2], c['inicio']) + timedelta(days=1)
        t = acordado(inicio + (LIMITE - timedelta(hours=6) - inicio) * random.random())
        if t <= LIMITE - timedelta(hours=1):
            criticos.append((t, p, cat, motivo))

    chamados = montar_chamados(equipe, condos)
    vis = visitas(equipe)
    validar(pessoas, casos, chamados, vis, equipe)

    logins = '\n'.join(
        f"--   {p.email:<42} " + ('equipe da ODRCon' if not p.sindico_de else
                                  ' e '.join(c['curto'] for c in p.sindico_de)
                                  + (' (síndica profissional, não mora em nenhum)' if not p.residencia else ''))
        for p in pessoas if p.email)
    cabecalho = f"""-- Dados de demonstração do painel da ODRCon: 10 condomínios fictícios, moradores, casos, termos de
-- acordo, chamados de suporte e logins de teste. GERADO por tools/gerar_demo.py: não edite à mão.
--
-- Aplicar (é idempotente: apaga a demo anterior e insere tudo de novo, numa transação só):
--   docker exec -i supabase_db_odrcom-local psql -U postgres -d postgres -v ON_ERROR_STOP=1 < db/02_demo_seed.sql
-- Remover tudo: db/90_demo_remover.sql
--
-- As datas são relativas ao momento da aplicação (now() - interval '...'). Todo id da demo começa com
-- {PREFIXO}- e todo telefone usa o DDD inexistente 00. Nada aqui toca no condomínio de teste real.
--
-- Logins (senha {SENHA}):
{logins}
"""
    random.seed('20261106:sql')
    corpo = gerar_sql(equipe, pessoas, casos, criticos, chamados, vis)
    guarda = ("-- Contas de fora da demo (criadas em testes do painel) podem estar ligadas a um condomínio da demo em\n"
              "-- condomino_condominios. Elas não são da demo: recriar o condomínio apagaria o vínculo em cascata, então ele\n"
              "-- é guardado aqui e devolvido no fim.\n"
              "create temp table _vinculos_externos on commit drop as\n"
              "  select * from public.condomino_condominios\n"
              f"   where condominio_id::text like {DEMO} and user_id::text not like {DEMO};\n")
    devolve = ('-- Devolve os vínculos de contas de fora da demo guardados no início\n'
               'insert into public.condomino_condominios select * from _vinculos_externos on conflict do nothing;')
    seed = '\n'.join([cabecalho, 'begin;', '', guarda, '-- 1. Remove a demo anterior (mesma lógica do 90_demo_remover.sql)',
                      sql_remocao(), FUNCAO_DATAS, '-- 2. Insere a demo', corpo, '', devolve, '', 'commit;', ''])
    remover = '\n'.join([
        '-- Remove todos os dados de demonstração do painel (ids com prefixo dddddddd-), inclusive os logins de teste',
        '-- e as linhas que os gatilhos de auditoria gravaram em audit_log. Não toca no condomínio de teste real.',
        '--   docker exec -i supabase_db_odrcom-local psql -U postgres -d postgres -v ON_ERROR_STOP=1 < '
        'db/90_demo_remover.sql',
        '-- GERADO por tools/gerar_demo.py.', '', 'begin;', '', sql_remocao(), 'commit;', ''])
    SAIDA_SEED.write_text(seed, encoding='utf-8')
    SAIDA_REMOVER.write_text(remover, encoding='utf-8')

    # resumo no terminal
    print(f'{"condomínio":<22} {"unid":>4} {"morad":>5} {"casos":>5} {"aguar.":>6} {"avaliar":>7} {"propos":>6} '
          f'{"acordo":>6} {"s/acor":>6} {"levad":>5} {"c/sínd":>6} {"%acordo":>7}')
    for c in CONDOMINIOS:
        ks = [k for k in casos if k.condo is c]
        est = [k.estado() for k in ks]
        fechados = est.count('acordo') + est.count('sem_acordo')
        moradores = sum(len(u['moradores']) for u in c['unidades'])
        print(f"{c['curto'][:22]:<22} {len(c['unidades']):>4} {moradores:>5} {len(ks):>5} "
              f"{est.count('aguardando_requerido'):>6} {est.count('aguardando_requerente'):>7} "
              f"{est.count('aguardando_proposta'):>6} {est.count('acordo'):>6} {est.count('sem_acordo'):>6} "
              f"{sum(1 for k in ks if k.origem == 'levado'):>5} {sum(1 for k in ks if k.esperando_sindico()):>6} "
              f"{(100 * est.count('acordo') / fechados if fechados else 0):>6.0f}%")
    print(f'total de casos: {len(casos)}; arquivos: {SAIDA_SEED.relative_to(RAIZ)}, {SAIDA_REMOVER.relative_to(RAIZ)}')


if __name__ == '__main__':
    main()
