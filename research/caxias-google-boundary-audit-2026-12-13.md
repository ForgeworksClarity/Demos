# Atlas Comercial — Investigação cartográfica: Caxias do Sul

**Data do corte:** 2026-12-13  
**Escopo:** comparação visual dos limites destacados no Google Maps com os polígonos usados no Atlas.  
**Estado:** diagnóstico concluído; nenhuma geometria do Atlas foi alterada nesta investigação.

## Referências verificadas

1. **Google Maps, busca `Caxias do Sul, RS`.** O navegador automatizado acessou a página, exibiu o cartão de localidade e capturou a linha pontilhada vermelha que delimita a área destacada. Evidência: GitHub Actions [run 49082003564](https://github.com/ForgeworksClarity/Demos/actions/runs/49082003564), artefato `google-maps-caxias-outline-research`. A captura é evidência de comparação, não fonte de dados cartográficos para reutilização.
2. **Município administrativo**: base geodata-br / IBGE, polígono publicado anteriormente no Atlas. A comparação estadual anterior identificou cerca de 97,45% de interseção/união (IoU) entre o Atlas histórico simplificado e a referência estadual de Caxias do Sul. Representa todo o território municipal, não a área destacada no Google.
3. **Perímetro urbano legal**: GeoCaxias / SEPLAN `MapViewerPerimetroUrbano/FeatureServer/164`, camada `Cidade`, ano 2026. Polígono multiparte oficialmente registrado, aproximadamente 217,3 km² em cálculo geodésico. O arquivo está em `docs/inteligencia-territorial/area-urbana-caxias.geojson`. O contorno não coincide com o destaque do Google, principalmente nos recortes ao norte e leste observados na comparação visual.
4. **Áreas urbanizadas 2022 do IBGE**: WFS `https://geoservicos.ibge.gov.br/geoserverCGEO/wfs`, `CGEO:AU_2026_AreasUrbanizadas2022_Brasil`, BBOX -51.32,-29.28,-51.02,-29.03. A consulta retornou 437 feições classificadas como área urbanizada, vazio intraurbano, loteamento vazio e outros equipamentos urbanos, não um único limite de localidade. Evidência: [run 49082398021](https://github.com/ForgeworksClarity/Demos/actions/runs/49082398021).
5. **OSM/Nominatim**: pesquisa `Caxias do Sul, Rio Grande do Sul, Brasil` retornou principalmente o limite administrativo (`osm_id 242450`), com área mais ampla do que o destaque do Google. Evidência: artefato do run 49082003564.

## Restrições técnicas e legais

- O Google Maps apresenta um limite de localidade em sua interface de busca, mas a API **Google Maps Data-Driven Styling for Boundaries** não oferece `LOCALITY` para o Brasil: https://developers.google.com/maps/documentation/javascript/dds-boundaries/coverage
- A própria documentação do Google não autoriza extrair ou digitalizar conteúdo cartográfico para utilização fora de seus serviços: https://developers.google.com/maps/faq e https://cloud.google.com/maps-platform/terms
- Não inferir que o Google usa o mesmo perímetro urbano oficial de Caxias do Sul ou que as manchas morfológicas do IBGE replicam sua camada.

## Resultado

**Divergência identificada:** existem três conceitos diferentes: limite administrativo municipal, perímetro urbano legal e destaque de localidade do Google Maps. A captura do Google não coincide com os dois primeiros e não há fonte vetorial pública autorizada verificada para copiar exatamente seu contorno para o MapLibre.

**Recomendação para produto:** não apresentar limite administrativo ou perímetro legal como se fosse equivalente à delimitação do Google. Se a prioridade for apresentação cartográfica confiável com Google-like familiarity, adotar **base cartográfica real + pontos/heatmap**, sem polígonos territoriais que induzam leitura equivocada; manter polígonos administrativos oficiais como opção claramente identificada, quando sua análise tiver sentido. Dados comerciais devem ser agregados de acordo com o recorte explicitado. Caso se exija coincidência estrita com a busca do Google, não prometer preenchimento da mesma geometria sem uma fonte licenciada/acesso suportado.

## Pendências

- Definir conceitualmente no portfólio se a visualização principal será densidade comercial por pontos ou um recorte territorial auditável (município/bairro/área urbana).
- Validar visualmente as soluções candidatas em protótipo separado antes de uma alteração na versão pública.

**Nenhuma mudança de geometria ou painel foi implementada neste ciclo.**
