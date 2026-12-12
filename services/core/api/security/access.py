from fastapi import HTTPException
from services.core.engine.connections.mcp import connection_id
from services.workspace.catalog.provider import AgentCatalog
from services.workspace.settings import Settings


class AgentAccess:
    """Apply the same registration and scope rules used by the workspace directory."""

    def __init__(self, connections):
        settings = Settings.from_environment()
        self.catalog = AgentCatalog(settings.catalog_file, settings.core_origin)
        self.connections = connections

    def allows(self, user, model):
        return any(
            agent.available and agent.id == model
            for agent in self.catalog.list_for(user.scopes).agents
        )

    def require(self, user, model="bookstore"):
        if not self.allows(user, model):
            raise HTTPException(403, "This agent is unavailable for your account")

    async def require_completion(self, user, model):
        if model == "bookstore":
            return self.require(user, model)
        if not connection_id(model):
            raise HTTPException(422, "Unknown agent model")
        if "workspace" not in user.scopes:
            raise HTTPException(403, "This agent is unavailable for your account")
        await self.connections.require_chat(model, user.token)
