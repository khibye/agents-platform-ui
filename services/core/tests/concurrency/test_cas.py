import asyncio


async def test_stale_stop_cannot_cancel_another_tabs_steered_phase(session):
    session.runtime.step = 0.1
    sending = asyncio.create_task(session.send())
    original = (await session.until("running"))["run"]
    version = original.get("version", 0)
    steered = await session.control(
        "steer", original, text="Check North instead", expected_run_version=version
    )
    steered.raise_for_status()
    stale = await session.control("stop", original, expected_run_version=version)
    assert stale.status_code == 409
    current = (await session.snapshot())["run"]
    assert current["status"] == "running" and current["version"] > version
    (
        await session.control("stop", current, expected_run_version=current["version"])
    ).raise_for_status()
    await sending


async def test_steer_checks_that_the_queued_wording_the_user_saw_is_current(session):
    session.runtime.step = 0.1
    sending = asyncio.create_task(session.send())
    run = (await session.until("running"))["run"]
    (await session.control("stop", run)).raise_for_status()
    await sending
    old = (await session.queue("add", text="Look up Piranesi")).json()
    key = old["queue"][0]["id"]
    (await session.queue("edit", id=key)).raise_for_status()
    (await session.queue("save", id=key, text="Reserve two copies")).raise_for_status()
    stale = await session.control(
        "steer", run, queue_id=key, expected_queue_revision=old["queue_revision"]
    )
    assert stale.status_code == 409
    snapshot = await session.snapshot()
    assert snapshot["queue"][0]["text"] == "Reserve two copies"
    assert snapshot["run"]["status"] == "stopped"


async def test_archiving_a_stopped_chat_blocks_delayed_continue(session):
    session.runtime.step = 0.1
    sending = asyncio.create_task(session.send())
    run = (await session.until("running"))["run"]
    (await session.control("stop", run)).raise_for_status()
    await sending
    archive = await session.http.patch("/v1/threads/thread", json={"revision": 0, "archived": True})
    archive.raise_for_status()
    assert (await session.control("continue", run)).status_code == 409
    assert (await session.snapshot())["run"]["status"] == "stopped"


async def test_reorder_uses_the_queue_revision_seen_when_the_drag_started(session):
    session.runtime.step = 0.1
    sending = asyncio.create_task(session.send())
    run = (await session.until("running"))["run"]
    (await session.control("stop", run)).raise_for_status()
    await sending

    for message in ("First", "Second", "Third", "Fourth"):
        (await session.queue("add", text=message)).raise_for_status()
    before = await session.snapshot()
    first, second, third, fourth = before["queue"]

    # Another tab moves the last item to the front while the first tab is dragging.
    (await session.queue("move", id=fourth["id"], index=0)).raise_for_status()
    stale = await session.queue("move", id=second["id"], index=3, revision=before["queue_revision"])
    assert stale.status_code == 409
    assert (await session.snapshot())["queue"] == [fourth, first, second, third]

    (await session.queue("move", id=first["id"], index=3)).raise_for_status()
    assert (await session.snapshot())["queue"] == [fourth, second, third, first]
