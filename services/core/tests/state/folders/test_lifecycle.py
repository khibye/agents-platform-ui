async def folder(http, name, parent=None):
    response = await http.post("/v1/folders", json={"name": name, "parent_id": parent})
    assert response.status_code == 201, response.text
    return response.json()


async def test_dissolve_preserves_chats_and_subfolders(session):
    http = session.http
    root = await folder(http, "Root")
    group = await folder(http, "Group", root["id"])
    child = await folder(http, "Group", group["id"])
    (await session.send()).raise_for_status()
    previous = await session.snapshot()
    patch = {"revision": previous["metadataRevision"], "folder_id": group["id"], "archived": True}
    (await http.patch("/v1/threads/thread", json=patch)).raise_for_status()
    before = await http.get("/v1/threads?view=summary")
    url = "/v1/folders/" + group["id"]
    assert (await http.delete(url, params={"revision": 0})).status_code == 204
    after = await http.get("/v1/threads?view=summary", headers={"If-None-Match": before.headers["etag"]})
    assert after.status_code == 200
    folders = {f["id"]: f for f in after.json()["folders"]}
    assert group["id"] not in folders
    assert folders[child["id"]]["parent_id"] == root["id"]
    assert folders[child["id"]]["revision"] == 1
    summary = after.json()["threads"][0]
    thread = await session.snapshot()
    assert summary["folder_id"] == thread["folder_id"] == root["id"]
    assert thread["metadataRevision"] == 2
    assert thread["messages"] == previous["messages"]
    assert summary["last_message_at"] == previous["last_message_at"]
    assert summary["archived"]
    (await http.patch("/v1/threads/thread", json={"revision": 2, "folder_id": None})).raise_for_status()
    assert (await session.snapshot())["folder_id"] is None


async def test_folder_edits_invalidate_empty_index(session):
    http = session.http
    initial = await http.get("/v1/threads?view=summary")
    team = await folder(http, "Team")
    report = await folder(http, "Notes")
    url = "/v1/folders/" + report["id"]
    response = await http.patch(url, json={"revision": 0, "name": "Reports", "parent_id": team["id"]})
    assert response.json() == {**report, "name": "Reports", "parent_id": team["id"], "revision": 1}
    assert (await http.delete(url, params={"revision": 0})).status_code == 409
    after = await http.get("/v1/threads?view=summary", headers={"If-None-Match": initial.headers["etag"]})
    assert after.status_code == 200
    assert len(after.json()["folders"]) == 2
    again = await http.get("/v1/threads?view=summary", headers={"If-None-Match": after.headers["etag"]})
    assert again.status_code == 304
