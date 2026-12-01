import asyncio


async def test_queue_edit_steer_reorder_remove_continue(session):
    session.runtime.step = 0.15
    pending = asyncio.create_task(session.send())
    run = (await session.until("running"))["run"]
    initial = await session.queue("add", text="check the North branch instead")
    key = initial.json()["queue"][0]["id"]
    second = (await session.queue("add", text="hello")).json()["queue"][1]["id"]
    (await session.queue("move", id=second, index=0)).raise_for_status()
    assert (await session.queue("remove", id=second)).json()["queue"][0]["id"] == key
    assert (await session.queue("edit", id=key)).json()["queue"][0]["editing"]
    (await session.queue("cancel", id=key)).raise_for_status()
    (await session.queue("edit", id=key)).raise_for_status()
    (await session.queue("save", id=key, text="Check the North branch instead")).raise_for_status()
    stopped = (await session.control("stop", run)).json()
    assert stopped["run"]["status"] == "stopped"
    await pending
    (await session.control("steer", run, queue_id=key)).raise_for_status()
    done = await session.until("completed")
    assert not done["queue"]
    assert "North branch" in done["messages"][-1]["content"]
    assert len(done["messages"]) == 3


async def test_restart_and_new_message_after_stop(session):
    session.runtime.step = 0.12
    pending = asyncio.create_task(session.send())
    await session.until("running")
    session.runtime.recover()
    await pending
    stopped = (await session.snapshot())["run"]
    assert stopped["status"] == "stopped"
    (await session.control("continue", stopped)).raise_for_status()
    (await session.control("stop", stopped)).raise_for_status()
    (await session.send("List books")).raise_for_status()
    assert len((await session.snapshot())["messages"]) == 3


async def test_automatic_fifo_drain_and_held_edit(session):
    session.runtime.step = 0.025
    pending = asyncio.create_task(session.send("Check Piranesi"))
    await session.until("running")
    key = (await session.queue("add", text="email someone")).json()["queue"][0]["id"]
    (await session.queue("edit", id=key)).raise_for_status()
    await pending
    assert (await session.snapshot())["run"]["status"] == "completed"
    (await session.queue("save", id=key, text="schedule something")).raise_for_status()
    final = await session.until("completed")
    assert not final["queue"]
    assert [m["role"] for m in final["messages"]] == ["user", "assistant", "user", "assistant"]
