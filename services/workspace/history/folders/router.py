from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import JSONResponse

from .contracts import Folder, FolderCreate, FolderDeletePreview, FolderDeleteResult, FolderId, FolderPatch
from .storage.repository import FolderRepository

Revision = Annotated[int, Query(ge=0)]
DeletionScope = Annotated[str | None, Query(pattern=r"^[a-f0-9]{64}$")]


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

    @router.get("/{folder_id}/delete-preview", response_model=FolderDeletePreview)
    def preview_delete(folder_id: FolderId, revision: Revision, response: Response, user=Depends(auth)):
        response.headers["Cache-Control"] = "no-store"
        return repository.preview_delete(user.subject, folder_id, revision)

    @router.delete("/{folder_id}", status_code=204, responses={200: {"model": FolderDeleteResult}})
    def remove(
        folder_id: FolderId, revision: Revision, recursive: bool = False,
        scope: DeletionScope = None, user=Depends(auth),
    ):
        if recursive:
            deleted = repository.delete_contents(user.subject, folder_id, revision, scope)
            return JSONResponse(deleted)
        if scope is not None:
            raise HTTPException(422, "A deletion scope requires recursive folder deletion.")
        repository.dissolve(user.subject, folder_id, revision)
        return Response(status_code=204)

    return router
