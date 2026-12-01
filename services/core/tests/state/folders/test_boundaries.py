from services.core.tests.state.folders.test_lifecycle import folder


async def test_cycles_sibling_collisions_and_stale_writes(session):
    http = session.http
    a = await folder(http, "A")
    b = await folder(http, "B", a["id"])
    c = await folder(http, "C", b["id"])
    url = "/v1/folders/" + a["id"]
    for parent in [a["id"], c["id"]]:
        assert (await http.patch(url, json={"revision": 0, "parent_id": parent})).status_code == 409
    assert (await http.post("/v1/folders", json={"name": " a "})).status_code == 409
    assert (await http.post("/v1/folders", json={"name": "  "})).status_code == 422
    await folder(http, "b")
    assert (await http.delete(url, params={"revision": 0})).status_code == 409
    tree = (await http.get("/v1/threads?view=summary")).json()["folders"]
    assert b in tree and a in tree
    (await http.patch(url, json={"revision": 0, "name": "Projects"})).raise_for_status()
    assert (await http.patch(url, json={"revision": 0, "name": "Stale"})).status_code == 409


async def test_cross_owner_folder_and_membership_isolation(session):
    http = session.http
    private = await folder(http, "Private")
    other = {"X-User": "bob"}
    index = (await http.get("/v1/threads?view=summary", headers=other)).json()
    assert not index["folders"]
    url = "/v1/folders/" + private["id"]
    assert (await http.patch(url, headers=other, json={"revision": 0, "name": "Mine"})).status_code == 404
    assert (await http.delete(url + "?revision=0", headers=other)).status_code == 404
    assert (await http.post("/v1/folders", headers=other, json={"parent_id": private["id"], "name": "X"})).status_code == 404
    (await session.send()).raise_for_status()
    bob_folder = (await http.post("/v1/folders", headers=other, json={"name": "B"})).json()
    patch = {"revision": 0, "folder_id": bob_folder["id"]}
    assert (await http.patch("/v1/threads/thread", json=patch)).status_code == 404
    assert (await session.snapshot())["folder_id"] is None
