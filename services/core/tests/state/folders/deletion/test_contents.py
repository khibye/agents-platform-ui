import pytest

from services.core.tests.state.folders.test_lifecycle import folder


async def file_chat(session, thread_id, folder_id, archived=False):
    (await session.send(thread_id=thread_id)).raise_for_status()
    response = await session.http.patch(
        "/v1/threads/" + thread_id,
        json={"revision": 0, "folder_id": folder_id, "archived": archived},
    )
    response.raise_for_status()


async def preview(http, folder_id, revision=0):
    response = await http.get(
        f"/v1/folders/{folder_id}/delete-preview", params={"revision": revision}
    )
    response.raise_for_status()
    assert response.headers["cache-control"] == "no-store"
    return response.json()


async def delete_contents(http, folder_id, scope, revision=0, headers=None):
    return await http.delete(
        f"/v1/folders/{folder_id}",
        params={"revision": revision, "recursive": "true", "scope": scope},
        headers=headers,
    )


async def test_delete_branch_removes_nested_and_archived_chats_and_keeps_other_branches(session):
    http = session.http
    parent = await folder(http, "Parent")
    branch = await folder(http, "Branch", parent["id"])
    child = await folder(http, "Child", branch["id"])
    grandchild = await folder(http, "Grandchild", child["id"])
    sibling = await folder(http, "Sibling", parent["id"])
    await file_chat(session, "root-chat", branch["id"])
    await file_chat(session, "nested-chat", grandchild["id"], archived=True)
    await file_chat(session, "keep-chat", sibling["id"])
    # Include an unrelated owner's chat with the same ID in the isolation check.
    with session.runtime.store.write() as db:
        db.execute(
            """INSERT INTO threads(owner,id,title,agent,created_at,last_message_at)
               VALUES('bob','root-chat','Keep mine','bookstore',0,0)"""
        )
    before = await http.get("/v1/threads?view=summary")
    scope = await preview(http, branch["id"])
    assert {key: scope[key] for key in ("folders", "chats")} == {"folders": 3, "chats": 2}
    assert (await delete_contents(http, branch["id"], scope["scope"], headers={"X-User": "bob"})).status_code == 404
    result = await delete_contents(http, branch["id"], scope["scope"])
    assert result.status_code == 200
    assert set(result.json()["deleted_chat_ids"]) == {"root-chat", "nested-chat"}
    assert set(result.json()["deleted_folder_ids"]) == {branch["id"], child["id"], grandchild["id"]}
    after = await http.get("/v1/threads?view=summary", headers={"If-None-Match": before.headers["etag"]})
    assert after.status_code == 200
    assert {item["id"] for item in after.json()["folders"]} == {parent["id"], sibling["id"]}
    assert [item["id"] for item in after.json()["threads"]] == ["keep-chat"]
    assert (await http.get("/v1/threads/root-chat", headers={"X-User": "bob"})).status_code == 200
    assert (await session.send(thread_id="root-chat")).status_code == 410
    assert (await session.send(thread_id="nested-chat")).status_code == 410


async def test_recursive_delete_requires_preview_and_refuses_new_members(session):
    http = session.http
    branch = await folder(http, "Branch")
    first = await preview(http, branch["id"])
    await file_chat(session, "new-chat", branch["id"])
    url = f"/v1/folders/{branch['id']}"
    assert (await http.delete(url, params={"revision": 0, "recursive": "true"})).status_code == 409
    assert (await http.delete(url, params={"revision": 0, "scope": first["scope"]})).status_code == 422
    assert (await delete_contents(http, branch["id"], first["scope"])).status_code == 409
    assert (await http.get("/v1/threads/new-chat")).status_code == 200
    next_scope = await preview(http, branch["id"])
    assert next_scope["scope"] != first["scope"]
    assert (await delete_contents(http, branch["id"], next_scope["scope"])).status_code == 200


async def test_stale_descendant_and_root_metadata_block_deletion(session):
    http = session.http
    branch = await folder(http, "Branch")
    child = await folder(http, "Child", branch["id"])
    scope = await preview(http, branch["id"])
    (await http.patch(f"/v1/folders/{child['id']}", json={"revision": 0, "name": "Renamed"})).raise_for_status()
    assert (await delete_contents(http, branch["id"], scope["scope"])).status_code == 409
    scope = await preview(http, branch["id"])
    (await http.patch(f"/v1/folders/{branch['id']}", json={"revision": 0, "name": "New root"})).raise_for_status()
    assert (await delete_contents(http, branch["id"], scope["scope"])).status_code == 409
    latest = await preview(http, branch["id"], revision=1)
    assert (await delete_contents(http, branch["id"], latest["scope"], revision=1)).status_code == 200


@pytest.mark.parametrize("status,stage", [("running", "read"), ("approval", "read"), ("failed", "approved")])
async def test_protected_chat_blocks_entire_branch_deletion(session, status, stage):
    http = session.http
    branch = await folder(http, "Branch")
    child = await folder(http, "Child", branch["id"])
    await file_chat(session, "allowed", branch["id"])
    await file_chat(session, "protected", child["id"])
    with session.runtime.store.write() as db:
        db.execute(
            "UPDATE runs SET status=?,state=json_set(state,'$.stage',?) WHERE owner='alice' AND thread_id='protected'",
            (status, stage),
        )
    scope = await preview(http, branch["id"])
    response = await delete_contents(http, branch["id"], scope["scope"])
    assert response.status_code == 409
    assert "pending operation" in response.json()["detail"]
    index = (await http.get("/v1/threads?view=summary")).json()
    assert {item["id"] for item in index["folders"]} == {branch["id"], child["id"]}
    assert {item["id"] for item in index["threads"]} == {"allowed", "protected"}
    with session.runtime.store.read() as db:
        assert db.execute("SELECT count(*) FROM deleted_threads").fetchone()[0] == 0
