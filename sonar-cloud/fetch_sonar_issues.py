#!/usr/bin/env python3
"""Exporta issues do SonarCloud para JSON usando token em arquivo .env."""

from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any


def load_env_file(env_path: Path) -> None:
    """Carrega variaveis de um arquivo .env para o ambiente do processo."""
    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()

        if value.startswith(("\"", "'")) and value.endswith(("\"", "'")) and len(value) >= 2:
            value = value[1:-1]

        os.environ.setdefault(key, value)


def as_bool(value: str | None) -> str | None:
    if value is None:
        return None
    lowered = value.strip().lower()
    if lowered in {"1", "true", "yes", "y", "sim", "s"}:
        return "true"
    if lowered in {"0", "false", "no", "n", "nao"}:
        return "false"
    return None


def add_param_if(params: dict[str, str], key: str, value: str | None) -> None:
    if value is not None and value != "":
        params[key] = value


def fetch_page(
    *,
    host: str,
    token: str,
    query_params: dict[str, str],
    page: int,
    page_size: int,
) -> dict[str, Any]:
    params = dict(query_params)
    params["p"] = str(page)
    params["ps"] = str(page_size)
    query = urllib.parse.urlencode(params, doseq=True)
    url = f"{host.rstrip('/')}/api/issues/search?{query}"

    basic = base64.b64encode(f"{token}:".encode("utf-8")).decode("ascii")
    request = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Basic {basic}",
            "Accept": "application/json",
        },
        method="GET",
    )

    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            payload = response.read().decode("utf-8")
            return json.loads(payload)
    except urllib.error.HTTPError as exc:
        details = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(
            f"Erro HTTP ao consultar SonarCloud ({exc.code}): {details or exc.reason}"
        ) from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Erro de conexao ao consultar SonarCloud: {exc.reason}") from exc


def main() -> int:
    parser = argparse.ArgumentParser(description="Baixa issues do SonarCloud via Web API.")
    parser.add_argument("--env-file", default=".env", help="Caminho do arquivo .env (padrao: .env)")
    parser.add_argument("--host", default=None, help="Host do SonarCloud (ex.: https://sonarcloud.io)")
    parser.add_argument("--project-key", default=None, help="Project key (componentKeys)")
    parser.add_argument("--organization", default=None, help="Organization do SonarCloud")
    parser.add_argument("--output", default=None, help="Arquivo de saida JSON")
    parser.add_argument("--page-size", type=int, default=None, help="Tamanho da pagina (maximo: 500)")
    args = parser.parse_args()

    env_file = Path(args.env_file)
    load_env_file(env_file)

    host = args.host or os.getenv("SONAR_HOST_URL", "https://sonarcloud.io")
    token = os.getenv("SONAR_TOKEN")
    project_key = args.project_key or os.getenv("SONAR_PROJECT_KEY")
    organization = args.organization or os.getenv("SONAR_ORGANIZATION")
    output = args.output or os.getenv("SONAR_OUTPUT_FILE", "sonar-cloud/sonar-issues.json")

    if not token:
        print("Erro: SONAR_TOKEN nao definido no ambiente/.env.", file=sys.stderr)
        return 1
    if not project_key:
        print("Erro: SONAR_PROJECT_KEY nao definido no ambiente/.env.", file=sys.stderr)
        return 1

    page_size_env = os.getenv("SONAR_PAGE_SIZE")
    page_size = args.page_size or (int(page_size_env) if page_size_env else 100)
    if page_size < 1:
        page_size = 1
    if page_size > 500:
        page_size = 500

    query_params: dict[str, str] = {"componentKeys": project_key}
    add_param_if(query_params, "organizations", organization)
    add_param_if(query_params, "branch", os.getenv("SONAR_BRANCH"))
    add_param_if(query_params, "pullRequest", os.getenv("SONAR_PULL_REQUEST"))
    add_param_if(query_params, "types", os.getenv("SONAR_TYPES"))
    add_param_if(query_params, "severities", os.getenv("SONAR_SEVERITIES"))
    add_param_if(query_params, "statuses", os.getenv("SONAR_STATUSES"))
    add_param_if(query_params, "assignees", os.getenv("SONAR_ASSIGNEES"))
    add_param_if(query_params, "createdAfter", os.getenv("SONAR_CREATED_AFTER"))

    resolved = as_bool(os.getenv("SONAR_RESOLVED"))
    add_param_if(query_params, "resolved", resolved)

    extra_query = os.getenv("SONAR_EXTRA_QUERY")
    if extra_query:
        extra = urllib.parse.parse_qsl(extra_query, keep_blank_values=False)
        for key, value in extra:
            if key and value:
                query_params[key] = value

    all_issues: list[dict[str, Any]] = []
    first_page_payload: dict[str, Any] | None = None
    page = 1

    while True:
        payload = fetch_page(
            host=host,
            token=token,
            query_params=query_params,
            page=page,
            page_size=page_size,
        )

        if first_page_payload is None:
            first_page_payload = payload

        page_issues = payload.get("issues", [])
        if not isinstance(page_issues, list):
            raise RuntimeError("Resposta inesperada da API: campo 'issues' invalido.")

        all_issues.extend(page_issues)

        total = int(payload.get("total", 0))
        if len(all_issues) >= total or not page_issues:
            break

        page += 1

    if first_page_payload is None:
        print("Nenhum dado retornado pela API.", file=sys.stderr)
        return 1

    combined = dict(first_page_payload)
    combined["issues"] = all_issues
    combined["total"] = len(all_issues)
    combined["p"] = 1
    combined["ps"] = len(all_issues)

    paging = combined.get("paging")
    if isinstance(paging, dict):
        paging["pageIndex"] = 1
        paging["pageSize"] = len(all_issues)
        paging["total"] = len(all_issues)
    else:
        combined["paging"] = {"pageIndex": 1, "pageSize": len(all_issues), "total": len(all_issues)}

    output_path = Path(output)
    output_path.write_text(json.dumps(combined, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Arquivo gerado com sucesso: {output_path} ({len(all_issues)} issues)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
