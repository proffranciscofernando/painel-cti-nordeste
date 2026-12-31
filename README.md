# Painel de CT&I do Nordeste

Indicadores comparáveis de ciência, tecnologia e inovação dos nove estados do Nordeste, de 2020 a 2025, calculados com o mesmo método a partir de fontes públicas.

**[Abrir o painel](https://proffranciscofernando.github.io/painel-cti-nordeste/)** · [Relatório](RELATORIO.md) · [Metodologia](METODOLOGIA.md)

## O que tem aqui

| Dimensão | Indicadores | Fonte |
|---|---|---|
| Orçamento | Gasto estadual na função Ciência e Tecnologia: real, por habitante e % da despesa | Siconfi, Tesouro Nacional |
| Produção científica | Artigos por habitante, coautoria internacional, especialização por área | OpenAlex |
| Formação | Bolsas CAPES por habitante | CAPES Dados Abertos |
| Apoio | População e inflação (IPCA) | IBGE |

## Como reproduzir

Requer Python 3.10 ou mais recente, sem bibliotecas externas.

```bash
python3 pipeline.py                      # coleta e calcula, cerca de 1 a 2 minutos
python3 -m unittest discover -s tests    # testes
python3 -m http.server -d docs           # painel em http://localhost:8000
```

Os resultados ficam em `dados/indicadores.csv` e `dados/areas.csv`. As fontes são atualizadas com o tempo, então uma nova coleta pode mudar os números. Esta versão foi coletada em 30/12/2026.

## Autor

Francisco Fernando Roberto Pereira. Projeto independente, sem vínculo com os órgãos citados.
