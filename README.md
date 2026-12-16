# AraraHQ · proposta de landing page

Proposta de nova landing page da AraraHQ: página escura, com linhas-guia de layout e cenas que avançam com o scroll (o dia em que o número para, os atalhos que custam o número, as regras da Meta, a operação da Arara, a escala, a contratação, os agentes de IA, os canais e o simulador de custo).

Site estático, sem build e sem dependências: HTML, CSS e JavaScript em módulos.

## Rodando localmente

Os scripts são módulos ES, então a página precisa ser servida por HTTP (abrir o arquivo direto no navegador não funciona). Qualquer servidor estático serve:

```bash
python3 -m http.server 8000
```

Depois é só abrir <http://localhost:8000>.

## Estrutura

```
index.html
assets/img/          logo, símbolo, arara e textura de plumagem
css/
  tokens.css         cores, tipografia, grid, curvas e camadas das linhas-guia
  base.css           reset, foco, movimento reduzido e utilitários de acessibilidade
  layout.css         container, linhas-guia, meio-tom e a seção dividida (texto + palco)
  utilities.css      tons compartilhados e fundo pontilhado
  components/        botão, tag, nav, superfície, mockups (janela, toast, painel), lista de passos, accordion, rodapé
  sections/          estilos próprios de cada seção, na ordem da página
js/
  main.js            ponto de entrada: registra cenas, componentes e efeitos
  core/              DOM, matemática, ambiente, loop de scroll e encaixe dos cards
  components/        nav, accordion, arara, toast, entrada ao aparecer e simulador de custo da Meta
  effects/           campo de ícones de mensagem (meio-tom e chamada final) e marca em pontos
  scenes/            uma cena por seção presa ao scroll
```

### Convenções

- CSS em BEM (`bloco__elemento--modificador`); estados com `is-*`.
- O JavaScript encontra os elementos por `data-*` (`data-scene`, `data-ref`), nunca por classes de estilo.
- No celular e com "reduzir movimento" ligado, as cenas não ficam presas: cada seção mostra o estado final e a página rola normalmente.

## Publicação

O workflow `.github/workflows/pages.yml` publica a raiz do repositório no GitHub Pages a cada push na `main`. No repositório, em **Settings → Pages**, a origem deve estar como **GitHub Actions**.
