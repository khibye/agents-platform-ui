import httpx

from services.core.tests.conftest import events


async def test_registered_agent_requires_user_credentials_then_streams_the_mcp_result(session):
    model = "e08b7d88-9ae2-4b76-9aa7-c09e6e2ef594"
    path = f"/v1/mcp-connections/{model}"
    calls = []
    connected = False

    def workspace(request):
        calls.append((request.method, request.url.path, request.headers["authorization"]))
        if request.url.path == path + "/access":
            return httpx.Response(200, json={
                "status": "ready" if connected else "credentials_required",
                "chatAvailable": True,
            })
        assert request.url.path == path + "/tools/list_offices"
        assert request.method == "POST" and request.content == b"{}"
        return httpx.Response(200, json={"result": ["Cedar", "Harbor"]})

    session.runtime.connections.transport = httpx.MockTransport(workspace)
    denied = await session.send("List offices", model=model)
    assert denied.status_code == 428
    assert (await session.http.get("/v1/threads/thread")).status_code == 404

    connected = True
    outcome = events(await session.send("List offices", model=model))[-1]["x_tact"]["payload"]
    assert outcome["sections"][0]["content"] == "The office directory lists Cedar, Harbor."
    assert (await session.snapshot())["agent_id"] == model
    assert calls == [
        ("GET", path + "/access", "Bearer exact-alice"),
        ("GET", path + "/access", "Bearer exact-alice"),
        ("POST", path + "/tools/list_offices", "Bearer exact-alice"),
    ]
    assert not session.gateway.calls


async def test_validated_final_progress_delta_and_replay(session):
    response = await session.send()
    items = events(response)
    assert items[0]["x_tact"]["type"] == "started"
    assert any("reasoning_content" in i["choices"][0]["delta"] for i in items)
    final = items[-1]["x_tact"]["payload"]
    answer = "".join(i["choices"][0]["delta"].get("content", "") for i in items)
    assert "\n\n".join(section["content"] for section in final["sections"]) == answer
    assert final["sections"][0]["evidences"][0]["link"].startswith("http://localhost:5174/")
    assert all(token == "exact-alice" for _, _, token in session.gateway.calls)
    thread = await session.snapshot()
    assert thread["messages"][1]["result"] == final
    assert items[-1]["x_tact"]["sent_at"] == thread["messages"][1]["sent_at"]
    r = await session.http.get(
        "/v1/threads/thread/events",
        params={"run_id": thread["run"]["id"], "after": items[-2]["x_tact"]["cursor"]},
    )
    assert [i["x_tact"]["type"] for i in events(r)] == ["final"]


async def test_idempotency_and_cross_principal_isolation(session):
    response = await session.send(request_id="repeat")
    replay = await session.send(request_id="repeat")
    assert events(response)[-1]["id"] == events(replay)[-1]["id"]
    assert len((await session.snapshot())["messages"]) == 2
    assert (await session.send("Another prompt", request_id="repeat")).status_code == 409
    foreign = await session.http.get("/v1/threads/thread", headers={"X-User": "other"})
    assert foreign.status_code == 404
    listing = await session.http.get("/v1/threads", headers={"X-User": "other"})
    assert listing.json() == {"threads": []}
    assert (await session.http.get("/v1/models")).json()["data"][0]["id"] == "bookstore"


async def test_unresolved_and_catalog(session):
    unresolved = events(await session.send("Email the inventory"))[-1]["x_tact"]["payload"]
    assert unresolved["unresolved"][0]["why_it_matters"] and not unresolved["sections"]
    catalog = events(await session.send("List books", locale="he"))[-1]["x_tact"]["payload"]
    assert "Piranesi מאת Susanna Clarke" in catalog["sections"][0]["content"]
    greeting = events(await session.send("hello"))[-1]["x_tact"]["payload"]
    assert "Which book" in greeting["sections"][0]["content"]


async def test_standard_client_can_submit_without_tact_extension(session):
    r = await session.http.post(
        "/v1/chat/completions",
        json={
            "model": "bookstore",
            "messages": [{"role": "user", "content": "hello"}],
            "stream": True,
        },
    )
    assert events(r)[-1]["x_tact"]["type"] == "final"


async def test_delayed_send_cannot_resurrect_deleted_thread(session):
    await session.send(request_id="sent")
    with session.runtime.store.write() as db:
        db.execute("INSERT INTO deleted_threads VALUES('alice','thread')")
        db.execute("DELETE FROM threads WHERE owner='alice' AND id='thread'")
    assert (await session.send(request_id="sent")).status_code == 410


async def test_conditional_owner_index_observes_state_metadata_and_delete(session):
    initial = await session.http.get("/v1/threads?view=summary")
    tag = initial.headers["etag"]
    assert (
        await session.http.get("/v1/threads?view=summary", headers={"If-None-Match": tag})
    ).status_code == 304
    await session.send("reserve Piranesi")
    index = await session.http.get("/v1/threads?view=summary", headers={"If-None-Match": tag})
    row = index.json()["threads"][0]
    assert row["revision"] == (await session.snapshot())["revision"]
    assert "messages" not in row and row["run"]["status"] == "approval"
    follow = await session.http.get(
        "/v1/threads?view=summary", headers={"If-None-Match": index.headers["etag"]}
    )
    assert follow.status_code == 304
    await session.http.patch(
        "/v1/threads/thread", json={"revision": row["metadataRevision"], "title": "Renamed"}
    )
    update = await session.http.get(
        "/v1/threads?view=summary", headers={"If-None-Match": index.headers["etag"]}
    )
    assert update.json()["threads"][0]["title"] == "Renamed"
    foreign = await session.http.get(
        "/v1/threads?view=summary",
        headers={"If-None-Match": index.headers["etag"], "X-User": "else"},
    )
    assert foreign.json() == {"threads": [], "folders": []}


async def test_assistant_turns_retain_activity_after_later_turns(session):
    initial = events(await session.send())
    progress = [
        c["x_tact"]["payload"]["text"] for c in initial if c["x_tact"]["type"] == "progress"
    ]
    await session.send("Email the result", locale="he")
    result = await session.snapshot()
    assert result["messages"][1]["progress"] == progress
    assert result["messages"][3]["progress"] == result["run"]["progress"]
    assert result["messages"][3]["progress"] != progress
