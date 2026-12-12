from typing import Annotated

from fastapi import APIRouter, Depends
from services.core.api.security.access import AgentAccess
from services.shared.auth import Principal

from .endpoints.commands import register_commands
from .endpoints.queries import register_queries


def routes(runtime, auth):
    router = APIRouter(prefix="/v1")
    access = AgentAccess(runtime.connections)
    user = Annotated[Principal, Depends(auth)]
    register_queries(router, runtime.store, access, user)
    register_commands(router, runtime, access, user)
    return router
