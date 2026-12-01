from collections.abc import Callable
from sqlite3 import Connection
from typing import Annotated, Protocol

from fastapi import APIRouter, Depends, Path, Query, Response

from .history.models import Metadata, MetadataPatch
from .history.repository import ThreadMetadataRepository


class Owner(Protocol):
    subject: str


def metadata_router(connect: Callable[[], Connection], principal_dependency: Callable) -> APIRouter:
    router = APIRouter(prefix="/v1/threads", tags=["Conversation management"])
    repository = ThreadMetadataRepository(connect)
    ThreadId = Annotated[str, Path(min_length=1, max_length=128)]

    @router.patch("/{thread_id}", response_model=Metadata)
    def update(thread_id: ThreadId, patch: MetadataPatch, user: Owner = Depends(principal_dependency)):
        return repository.update(user.subject, thread_id, patch)

    @router.delete("/{thread_id}", status_code=204)
    def delete(
        thread_id: ThreadId, revision: Annotated[int, Query(ge=0)],
        user: Owner = Depends(principal_dependency),
    ) -> Response:
        repository.delete(user.subject, thread_id, revision)
        return Response(status_code=204)

    return router
