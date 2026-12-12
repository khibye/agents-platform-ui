"""Origin configuration shared by the dev launcher and isolated acceptance builds."""
from __future__ import annotations


def origins(offset: int) -> dict[str, str]:
    def url(port: int) -> str:
        return f"http://localhost:{port + offset}"

    web, book, core, issuer, workspace, gateway, mcp = map(url, (5173, 5174, 8000, 8100, 8101, 8102, 8103))
    return {
        "TACT_WEB_ORIGIN": web, "TACT_WEB_URL": web,
        "TACT_BOOKSTORE_ORIGIN": book, "TACT_BOOKSTORE_API_URL": book,
        "TACT_ISSUER": issuer, "TACT_GATEWAY_URL": gateway,
        "TACT_BOOKSTORE_MCP_URL": mcp + "/mcp",
        "TACT_OFFICE_MCP_URL": url(5180) + "/mcp",
        "TACT_CORE_PUBLIC_URL": core, "TACT_BROWSER_CONNECT_ORIGINS": " ".join((issuer, workspace, core)),
        "TACT_WORKSPACE_INTERNAL_URL": workspace,
        "VITE_OIDC_ISSUER": issuer, "VITE_EVIDENCE_ORIGINS": book,
        "VITE_WORKSPACE_URL": workspace, "VITE_CORE_URL": core,
    }
