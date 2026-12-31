# Metodologia

## Princípio

Cada indicador usa a mesma fonte, a mesma definição e o mesmo período para os nove estados. Quando um limite da fonte pode mudar a conclusão, ele aparece aqui.

## Indicadores

**Gasto estadual em C&T.** Despesa empenhada na função 19 (Ciência e Tecnologia), Anexo I-E da Declaração de Contas Anuais, governo do estado.
- *% da despesa:* dividido pela despesa empenhada total, exceto intraorçamentária.
- *Real:* corrigido para reais de 2025 pelo IPCA médio de cada ano.

**Artigos.** Trabalhos do tipo artigo na OpenAlex com ao menos um autor em instituição do estado. O estado vem da localização cadastrada da instituição.
- *Núcleo:* só revistas da lista núcleo do CWTS (Universidade de Leiden). É a medida principal.
- *Todas as fontes:* inclui anais e revistas locais.

**Coautoria internacional.** Parcela dos artigos do núcleo com instituições de mais de um país.

**Especialização.** Participação da área nos artigos do estado, dividida pela participação da mesma área nos artigos do Brasil. Acima de 1, o estado é relativamente mais especializado que o país. Usa artigos do núcleo de 2020 a 2025 e só áreas com 50 ou mais artigos.

**Bolsas CAPES.** Soma de bolsas concedidas a instituições do estado pela Diretoria de Programas e Bolsas no País.

**População.** Estimativas do IBGE para 2020, 2021, 2024 e 2025, e Censo para 2022. O ano de 2023 é a média entre 2022 e 2024.

## Relação com os manuais internacionais

- **Frascati (P&D).** A função 19 é uma classificação orçamentária, não uma medida de P&D. Ela pode incluir atividades que não são P&D e deixa de fora P&D registrada em outras funções, como a das universidades estaduais, em geral na Educação. Por isso o painel não chama esse valor de gasto em P&D.
- **Oslo (inovação).** O painel não mede inovação nas empresas. Isso exige pesquisa própria, como a PINTEC do IBGE. É a principal lacuna desta versão.

## Limites

1. **Registro contábil.** Mudanças bruscas na função 19 podem refletir reclassificação de despesas, e não mudança de política. Cada salto precisa ser conferido com o estado.
2. **Contagem inteira.** Um artigo com autores de dois estados conta nos dois. Somar os estados duplica artigos.
3. **Cobertura da OpenAlex.** Há erros de afiliação e de localização. Os anos recentes ainda podem crescer.
4. **Quebra na população.** As estimativas de 2020 e 2021 são anteriores ao Censo 2022 e ficaram acima dele na Paraíba. Isso reduz um pouco os valores por habitante desses anos.
5. **Bolsas.** Contam só a CAPES. CNPq e fundações estaduais ficam de fora.

## Teste de robustez

O filtro de revistas muda a conclusão. Artigos por 100 mil habitantes, 2025:

| | Paraíba | Rio Grande do Norte | 1º lugar |
|---|---|---|---|
| Todas as fontes | 178,0 | 159,3 | Paraíba |
| Revistas do núcleo | 59,7 | 61,8 | Rio Grande do Norte |

Por isso a medida principal usa o núcleo, e o painel mostra as duas.
