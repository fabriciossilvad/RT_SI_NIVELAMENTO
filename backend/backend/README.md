# Squad-3
API de Despacho Policial e Análise Geoespacial em Python + FastAPI.

## Como executar

1. Crie um ambiente virtual Python.
2. Instale as dependências com `pip install -r requirements.txt`.
3. Inicie a API com `uvicorn app.main:app --reload`.

## Docker

1. Construa a imagem com `docker build -t squad-3-api .`.
2. Suba a aplicação e o PostgreSQL com `docker compose up --build`.
3. A API ficará disponível em `http://localhost:8000` e o banco em `localhost:5432`.

## Endpoints

- `POST /boletins` - registra um boletim de ocorrência.
- `GET /manchas-criminais` - consulta pontos de calor e análise sazonal.
- `POST /rotas/otimizar` - calcula rota otimizada de patrulhamento.
- `GET /health` - verificação simples de saúde.
- `GET /command-center` - snapshot de ocorrências, viaturas e pontos de calor para o frontend.
- `POST /incidents` - registra uma ocorrência no formato consumido pelo frontend.
- `PATCH /units/{id}/status` - atualiza o estado operacional de uma viatura.
- `PATCH /units/{id}/position` - persiste a posição atual enviada pelo simulador/GPS.
- `PATCH /units/{id}/patrol` - inicia e persiste uma rota de patrulhamento preventivo.
- `POST /incidents/{id}/dispatch` - seleciona e persiste as viaturas mais próximas para uma ocorrência.

Para conectar o dashboard, inicie o frontend com
`NEXT_PUBLIC_COMMAND_CENTER_API_URL=http://localhost:8000`.

Na primeira consulta ao command center, o backend inicializa 82 boletins e
22 viaturas de demonstração. Novos registros do seed são acrescentados de
forma incremental, sem sobrescrever alterações operacionais já persistidas.

As manchas contabilizam B.O.s abertos e fechados. O parâmetro opcional
`statusBo=aberto|fechado` filtra a análise; sem ele, todos os registros entram
no cálculo, inclusive ocorrências ainda não concluídas.

O despacho é decidido no backend: ocorrências de severidade alta recebem duas
viaturas; ocorrências de severidade média ou baixa recebem uma.

## Contrato da API

- Veja o documento OpenAPI em [openapi.yaml](openapi.yaml).

## Observações

- O banco usado no projeto inicial é SQLite local em `app.db`.
- O contrato foi ajustado para o Trabalho 01: ingestão de BOs, manchas criminais e rotas.
- No Docker, a aplicação usa PostgreSQL via `DATABASE_URL`.
