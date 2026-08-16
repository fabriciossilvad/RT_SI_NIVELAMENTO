# Arquitetura de dados do Sentinela

O front-end depende de contratos, não da origem dos dados.

## Camadas

- `lib/types.ts`: entidades e tipos do domínio.
- `lib/tactical-data.ts`: dados mock e algoritmos puros de domínio. Os componentes não importam os mocks.
- `lib/repositories/command-center-repository.ts`: contrato de persistência usado pela aplicação.
- `lib/repositories/mock-command-center-repository.ts`: implementação em memória disponível para desenvolvimento.
- `lib/repositories/http-command-center-repository.ts`: implementação REST usada atualmente.
- `lib/services/routing-service.ts`: contrato e implementação do cálculo de rotas.
- `lib/dependencies.ts`: composition root; escolhe quais implementações serão usadas.
- `app/api/route/route.ts`: proxy de roteamento viário, mantendo credenciais e provedor fora da UI.

## Backend utilizado

Defina a URL pública do backend no ambiente:

```bash
NEXT_PUBLIC_COMMAND_CENTER_API_URL=https://api.exemplo.gov.br/api
```

Sem essa variável, o adaptador HTTP usa `http://localhost:8000`. A aplicação atual
não seleciona o mock automaticamente. `MockCommandCenterRepository` permanece no
repositório para desenvolvimento, mas seu uso exige trocar explicitamente a instância
exportada em `lib/dependencies.ts`.

Com o adaptador HTTP ativo, o snapshot vem de `GET /command-center`. O navegador
simula o avanço visual sobre as rotas e envia a posição mais recente das viaturas em
movimento ao backend a cada três segundos.

## Contrato REST esperado

### `GET /command-center`

```json
{
  "incidents": [],
  "units": [],
  "heatPoints": []
}
```

### `POST /incidents`

Recebe uma ocorrência no formato `Incident` e devolve o registro persistido.

### `PATCH /units/:unitId/status`

```json
{ "status": "deslocamento" }
```

Devolve a viatura atualizada. Os estados aceitos são `patrulhamento`, `deslocamento` e `disponivel`.

### `PATCH /units/:unitId/position`

```json
{ "position": [-16.6869, -49.2648] }
```

Devolve a viatura atualizada.

### `PATCH /units/:unitId/patrol`

```json
{ "route": [[-16.6869, -49.2648], [-16.684, -49.257]] }
```

Devolve a viatura atualizada e em patrulhamento.

### `POST /incidents/:incidentId/dispatch`

```json
{ "incidentId": "BO-2026-0912", "units": [] }
```

O backend seleciona as viaturas, marca-as em deslocamento e devolve os objetos
completos no campo `units`.

Cada item de `units` deve enviar `position` no formato `[latitude, longitude]`.

## Regras preservadas no front-end

- Algoritmos de distância, seleção da viatura mais próxima e ordenação de waypoints são funções puras.
- Persistência e transporte ficam atrás de classes abstratas.
- Falhas do backend são apresentadas ao operador sem alterar o estado local indevidamente.
- O adaptador mock clona entradas e saídas para simular a separação existente numa API real.
