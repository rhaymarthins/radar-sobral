# Radar Sobral

**SIG de serviços públicos e ouvidoria georreferenciada de Sobral-CE.** Projeto final da disciplina de Sistemas de Informações Geográficas na Web (Pós-Graduação em Desenvolvimento Web e Mobile), professor José Rui.

O app mostra no mapa as escolas, os postos de saúde e os hospitais de Sobral e permite que o cidadão registre problemas (falta de atendimento, estrutura, foco de dengue, lixo, iluminação…) com **localização e foto**. Cada registro é vinculado automaticamente à **unidade pública mais próxima**.

## Telas

| Tela                         | O que faz                                                                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Mapa** (`/`)               | Camadas de educação 🏫, saúde 🏥 e ocorrências ⚠️ com filtros, busca por nome e painel com a tabela de atributos da unidade e as ocorrências no entorno (300 m)    |
| **Perto de mim** (`/perto`)  | 🚧 Em desenvolvimento. Vai listar, pelo GPS, as 3 escolas e as 3 unidades de saúde mais próximas, com distância (Haversine) e tempo a pé                           |
| **Registrar** (`/registrar`) | Categoria, descrição, foto (câmera do celular) e local por GPS, toque no mapa ou busca de endereço. Mostra a unidade mais próxima e bloqueia pontos fora de Sobral |
| **Minhas** (`/ocorrencias`)  | Lista das ocorrências salvas no aparelho, com exportação em GeoJSON                                                                                                |

## Conceitos de SIG usados

- **Vetor:** unidades e ocorrências são **pontos**; o limite municipal de Sobral é um **polígono**.
- **Coordenadas:** os dados chegam e são guardados em graus **WGS 84 (EPSG:4326)**; o Leaflet desenha em **Web Mercator (EPSG:3857)**.
- **Operações espaciais** (`lib/geodesia.js`): distância por **Haversine**, **vizinho mais próximo**, **busca por raio** (ocorrências a até 300 m) e **ponto dentro de polígono** (ray casting) para validar se a ocorrência está em Sobral.
- **Geocodificação:** busca de endereço com o Nominatim (OpenStreetMap), limitada à região de Sobral.
- **PWA:** `manifest.json` + Service Worker _network-first_; abre e registra ocorrências sem internet.

## Dados

| Arquivo                              | Origem                                                                                                                                                                                                          |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/dados/unidades.geojson`      | OpenStreetMap, exportado pelo Overpass Turbo e tratado pelo `scripts/preparar_dados.py` (polígonos viram pontos pelo centróide; atributos padronizados: tipo, grupo, rede, bairro, endereço, telefone, horário) |
| `public/dados/limite-sobral.geojson` | IBGE, Malha Municipal 2025 (Shapefile em SIRGAS 2000), convertido para GeoJSON em WGS 84 com o Mapshaper                                                                                                        |

As ocorrências ficam no **IndexedDB** do navegador (protótipo). Na versão completa, iriam para uma API com PostgreSQL + PostGIS.

## Como executar

```bash
npm install
npm run dev
```

Abra http://localhost:3000. Para testar o GPS no celular, publique na Vercel (a Geolocation API exige HTTPS).

## Estrutura

```
app/            telas (mapa, perto, registrar, ocorrencias) e layout com navegação
components/     Mapa.jsx (Leaflet), MapaDinamico.jsx (import sem SSR), NavInferior.jsx
lib/            geodesia.js, armazenamento.js (IndexedDB), imagem.js, categorias.js, useDados.js
public/         dados GeoJSON, manifest.json, sw.js, ícone
scripts/        preparar_dados.py (tratamento do export do OpenStreetMap)
```

## Autor

Antonio Ray Martins Vieira
