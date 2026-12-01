from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response

from .contracts import Folder, FolderCreate, FolderId, FolderPatch
from .storage.repository import FolderRepository


def folder_router(connect, auth):
    router = APIRouter(prefix="/v1/folders", tags=["Conversation management"])
    repository = FolderRepository(connect)

    @router.get("", response_model=list[Folder])
    def listing(user=Depends(auth)):
        return repository.list(user.subject)

    @router.post("", response_model=Folder, status_code=201)
    def create(data: FolderCreate, user=Depends(auth)):
        return repository.create(user.subject, data)

    @router.patch("/{folder_id}", response_model=Folder)
    def edit(folder_id: FolderId, data: FolderPatch, user=Depends(auth)):
        return repository.update(user.subject, folder_id, data)

    @router.delete("/{folder_id}", status_code=204)
    def dissolve(folder_id: FolderId, revision: Annotated[int, Query(ge=0)], user=Depends(auth)):
        repository.dissolve(user.subject, folder_id, revision)
        return Response(status_code=204)

    return router
