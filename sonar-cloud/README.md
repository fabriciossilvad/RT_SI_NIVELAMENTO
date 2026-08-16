# SonarCloud Export Script

Script para baixar issues do SonarCloud via Web API e gerar o arquivo `sonar-cloud/sonar-issues.json`.

## Arquivos

- `fetch_sonar_issues.py`: consulta a API `/api/issues/search` com paginação automática.
- `../.env.example`: exemplo de configuração local.

## Pré-requisitos

- Python 3.10+ (recomendado)
- Acesso ao SonarCloud
- Token de usuário gerado no SonarCloud

## Configuração

1. Na raiz do projeto, crie o arquivo `.env` com base no `.env.example`.
2. Preencha no mínimo:

```env
SONAR_HOST_URL=https://sonarcloud.io
SONAR_TOKEN=seu_token
SONAR_PROJECT_KEY=sua_project_key
SONAR_ORGANIZATION=sua_organizacao
SONAR_OUTPUT_FILE=sonar-cloud/sonar-issues.json
```

## Execução

Na raiz do workspace:

```bash
python sonar-cloud/fetch_sonar_issues.py
```

### Opções úteis

```bash
python sonar-cloud/fetch_sonar_issues.py --help
python sonar-cloud/fetch_sonar_issues.py --output sonar-cloud/sonar-issues.json
python sonar-cloud/fetch_sonar_issues.py --project-key minha-chave --organization minha-org
```

## Variáveis suportadas

Obrigatórias:

- `SONAR_TOKEN`
- `SONAR_PROJECT_KEY`

Opcionais:

- `SONAR_HOST_URL` (padrão: `https://sonarcloud.io`)
- `SONAR_ORGANIZATION`
- `SONAR_OUTPUT_FILE` (padrão: `sonar-cloud/sonar-issues.json`)
- `SONAR_BRANCH`
- `SONAR_PULL_REQUEST`
- `SONAR_TYPES`
- `SONAR_SEVERITIES`
- `SONAR_STATUSES`
- `SONAR_ASSIGNEES`
- `SONAR_CREATED_AFTER`
- `SONAR_RESOLVED`
- `SONAR_PAGE_SIZE` (máximo: 500)
- `SONAR_EXTRA_QUERY` (query string extra)

## Resultado

Ao final, o script gera/atualiza o arquivo definido em `SONAR_OUTPUT_FILE` com todas as issues encontradas.

## Segurança

- Nunca versionar `.env` com token real.
- O projeto já inclui `.gitignore` na raiz ignorando `.env`.
