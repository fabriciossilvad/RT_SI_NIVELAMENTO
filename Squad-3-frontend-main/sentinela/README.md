# Sentinela

Dashboard web de centro de comando tático para acompanhar ocorrências, viaturas,
manchas de calor e rotas de patrulhamento na região de Goiânia (GO).

O projeto é um front-end em Next.js 16.3 com React 19, TypeScript, Tailwind CSS 4,
Leaflet e React Leaflet. Os dados operacionais vêm de uma API REST externa; o próprio
Next.js expõe apenas o proxy usado para consultar rotas viárias no OSRM.

## Funcionalidades

- Mapa tático escuro com marcadores de ocorrências e viaturas.
- Mapa de calor criminal filtrado por dia, turno e situação do B.O.
- Filtro de ocorrências por prioridade alta, média e baixa.
- Controle independente das camadas de manchas, ocorrências, viaturas e rotas.
- Feed lateral de ocorrências com foco automático no ponto selecionado.
- Cadastro rápido de B.O. com número, data/hora, tipo, severidade, situação,
  endereço, coordenadas e descrição.
- Painel da frota com guarnição, situação, localização, bateria e sinal.
- Seleção e acompanhamento visual de viaturas no mapa.
- Criação de patrulhamento preventivo para a mancha crítica mais próxima.
- Cálculo de distância, tempo estimado e trajeto pelas ruas usando OSRM.
- Início e encerramento de patrulhamento.
- Despacho de uma ou mais viaturas para uma ocorrência e posterior desalocação.
- Atualização visual do deslocamento das viaturas e sincronização periódica de
  posições com o backend.
- Indicadores de operação no topo e mensagens de sucesso ou falha para o operador.

## Pré-requisitos

- Node.js 20.9 ou mais recente.
- pnpm (o projeto possui `pnpm-lock.yaml`).
- Uma API compatível em execução. Por padrão, o front-end procura por ela em
  `http://localhost:8000`.
- Acesso à internet para os tiles da CARTO e para o serviço público de rotas OSRM.

> O repositório contém uma implementação mock em memória, mas a configuração atual
> em `lib/dependencies.ts` usa sempre o adaptador HTTP. Portanto, somente iniciar o
> front-end, sem uma API disponível, abre a interface, mas não carrega os dados
> operacionais.

## Como executar em desenvolvimento

1. Instale as dependências:

   ```bash
   pnpm install
   ```

2. Crie o arquivo local de ambiente:

   ```bash
   cp .env.example .env.local
   ```

3. Confira a URL da API em `.env.local`:

   ```env
   NEXT_PUBLIC_COMMAND_CENTER_API_URL=http://localhost:8000
   ```

4. Inicie primeiro a API compatível e, depois, o front-end:

   ```bash
   pnpm dev
   ```

5. Acesse [http://localhost:3000](http://localhost:3000).

Como a variável da API começa com `NEXT_PUBLIC_`, seu valor é disponibilizado ao
navegador e incorporado ao bundle. Reinicie o servidor de desenvolvimento após
alterá-la. Se API e front-end estiverem em origens diferentes, a API deve permitir
CORS para a origem do front-end.

## Execução em produção

Defina a URL da API no ambiente em que o build será criado e execute:

```bash
NEXT_PUBLIC_COMMAND_CENTER_API_URL=https://api.exemplo.gov.br pnpm build
pnpm start
```

Por padrão, `next start` publica a aplicação na porta 3000. Para escolher outra:

```bash
pnpm start -- -p 8080
```

## Comandos disponíveis

| Comando | Descrição |
| --- | --- |
| `pnpm dev` | Inicia o servidor de desenvolvimento com atualização automática. |
| `pnpm build` | Gera o build otimizado de produção. |
| `pnpm start` | Serve um build de produção já gerado. |
| `pnpm lint` | Executa o ESLint, desde que o pacote `eslint` esteja instalado no ambiente. |

## Configuração

| Variável | Obrigatória | Padrão | Finalidade |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_COMMAND_CENTER_API_URL` | Não | `http://localhost:8000` | URL-base da API de dados operacionais. Não inclua `/` no final. |

O proxy de rotas `GET /api/route` não exige chave. Ele consulta
`https://router.project-osrm.org`, mantém a chamada fora da interface e armazena a
resposta em cache por 60 segundos.

## Contrato esperado da API

Todas as respostas devem usar JSON. As coordenadas usam sempre o formato
`[latitude, longitude]`.

### Carregar o centro de comando

`GET /command-center`

```json
{
  "incidents": [
    {
      "id": "BO-2026-0912",
      "type": "Roubo a Transeunte",
      "severity": "alta",
      "position": [-16.6842, -49.2571],
      "address": "Av. Goiás, 1450 - Setor Central",
      "description": "Descrição da ocorrência",
      "timestamp": "14:32",
      "status": "aberto"
    }
  ],
  "units": [
    {
      "id": "VP-101",
      "crew": "Sgt. Almeida / Cb. Rocha",
      "status": "disponivel",
      "position": [-16.6795, -49.2555],
      "battery": 87,
      "signal": 92,
      "location": "Setor Central",
      "route": []
    }
  ],
  "heatPoints": [
    {
      "position": [-16.684, -49.257],
      "intensity": 0.95,
      "days": ["Sex", "Sáb"],
      "shifts": ["Noite", "Madrugada"],
      "status": "aberto",
      "totalOccurrences": 12
    }
  ]
}
```

Valores aceitos:

- `severity`: `alta`, `media` ou `baixa`.
- `status` da viatura: `patrulhamento`, `deslocamento` ou `disponivel`.
- `status` do B.O.: `aberto` ou `fechado`.
- `days`: `Seg`, `Ter`, `Qua`, `Qui`, `Sex`, `Sáb` e/ou `Dom`.
- `shifts`: `Manhã`, `Tarde`, `Noite` e/ou `Madrugada`.

### Registrar uma ocorrência

`POST /incidents`

Recebe um objeto `Incident`, como o item de `incidents` acima, e deve devolver a
ocorrência persistida.

### Alterar a situação de uma viatura

`PATCH /units/:unitId/status`

```json
{ "status": "disponivel" }
```

Deve devolver o objeto completo da viatura atualizada.

### Atualizar a posição

`PATCH /units/:unitId/position`

```json
{ "position": [-16.6795, -49.2555] }
```

Deve devolver a viatura atualizada. O front-end envia posições de viaturas em
patrulhamento ou deslocamento a cada três segundos.

### Iniciar patrulhamento

`PATCH /units/:unitId/patrol`

```json
{
  "route": [
    [-16.6795, -49.2555],
    [-16.684, -49.257],
    [-16.6795, -49.2555]
  ]
}
```

Deve marcar a viatura como `patrulhamento`, persistir a rota e devolver a viatura
atualizada.

### Despachar viaturas

`POST /incidents/:incidentId/dispatch`

Sem corpo. A API escolhe as viaturas e devolve:

```json
{
  "incidentId": "BO-2026-0912",
  "units": [
    {
      "id": "VP-101",
      "crew": "Sgt. Almeida / Cb. Rocha",
      "status": "deslocamento",
      "position": [-16.6795, -49.2555],
      "battery": 87,
      "signal": 92,
      "location": "Setor Central",
      "route": []
    }
  ]
}
```

Erros HTTP são apresentados ao operador e a interface evita confirmar a ação quando
a persistência falha.

## Fluxo de uso

1. Selecione dia, turno e situação do B.O. para atualizar as manchas e ocorrências.
2. Ative ou desative prioridades e camadas conforme a análise desejada.
3. Clique em uma ocorrência no feed ou no mapa para centralizá-la.
4. No popup da ocorrência, use **Solicitar Despacho**. A API escolhe a frota; o
   front-end calcula e desenha uma rota para cada viatura retornada.
5. Para patrulhamento preventivo, selecione uma viatura, clique em **Criar
   Patrulhamento por Mancha** e depois em **Iniciar Patrulhamento Preventivo**.
6. Use **Parar Patrulhamento** ou **Desalocar Viatura da Ocorrência** para encerrar a
   operação correspondente.
7. Use **Novo B.O.** para cadastrar uma ocorrência e posicioná-la pelas coordenadas.

## Estrutura do projeto

```text
app/
  api/route/route.ts       Proxy do serviço de rotas OSRM
  layout.tsx               Layout global, metadados e Analytics em produção
  page.tsx                 Estado e fluxos do centro de comando
components/
  command-center/          Mapa, filtros, painéis e formulário de B.O.
  ui/                      Componentes visuais reutilizáveis
lib/
  repositories/            Contrato de dados e adaptadores HTTP/mock
  services/                Serviço de cálculo de rotas
  dependencies.ts          Seleção das implementações usadas pela aplicação
  tactical-data.ts         Dados mock e regras geoespaciais
  unit-movement.ts         Progressão das viaturas ao longo das rotas
  types.ts                 Tipos do domínio
docs/
  architecture.md          Detalhes das camadas e integração
```

## Observações

- O mapa é centrado inicialmente em Goiânia.
- O indicador “B.O.s Hoje” contém uma base demonstrativa somada à quantidade recebida;
  não representa uma agregação calculada pelo backend.
- O botão “Registrar e Atualizar Mancha” registra o B.O.; uma nova mancha só aparecerá
  se o backend também atualizar `heatPoints` no snapshot.
- O Analytics da Vercel é carregado somente em produção.
- O build está configurado para ignorar erros de TypeScript. Execute `pnpm lint` e
  trate os alertas antes de publicar alterações.
- O script de lint existe, mas `eslint` não está declarado atualmente nas dependências
  de desenvolvimento; instale e configure o pacote antes de usar esse comando em um
  ambiente novo.
