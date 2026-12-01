import pytest
from services.core.api.contracts import Completion
from services.core.deep.runtime.adapter import DeepRuntime
from services.core.store.database import Database
from services.core.store.runs.lifecycle import start
from services.core.store.threads.snapshot import Threads
from services.shared.auth import Principal


class Graph:
    def __init__(self):
        self.calls = []

    async def run(self, key, messages, resume, token, locale, progress):
        self.calls.append((key, messages, resume, token))
        await progress("Searching the bookstore.")
        return {
            "result": {
                "sections": [{"order": 1, "content": "Found.", "evidences": []}],
                "unresolved": [],
            }
        }

    async def close(self):
        pass


@pytest.fixture
def store(tmp_path):
    return Database(tmp_path / "core.sqlite")


async def test_graph_receives_durable_history_and_only_live_credentials(store):
    graph = Graph()
    runtime = DeepRuntime(store, graph)
    user = Principal("alice", "Alice", "alice", "private-token", frozenset())
    for prompt in ("First question", "Follow up"):
        body = Completion(
            model="bookstore",
            thread_id="chat",
            stream=True,
            messages=[{"role": "user", "content": prompt}],
        )
        with store.write() as db:
            run = start(db, user.subject, body)
        runtime.schedule(run, user)
        await next(iter(runtime.tasks.values()))
    assert graph.calls[0][0] != graph.calls[1][0]
    assert [m["content"] for m in graph.calls[1][1]] == ["First question", "Found.", "Follow up"]
    with store.read() as db:
        assert Threads.snapshot(db, user.subject, "chat")["run"]["status"] == "completed"
        assert all("private-token" not in row[0] for row in db.execute("SELECT state FROM runs"))
    await runtime.close()


async def test_fixture_mode_refuses_a_parked_deep_tool_call(session):
    from services.core.store.database import dump

    snapshot = await session.send("Reserve Piranesi at Central")
    snapshot.raise_for_status()
    run = (await session.snapshot())["run"]
    with session.runtime.store.write() as db:
        db.execute(
            "UPDATE runs SET state=?,status='stopped' WHERE id=?",
            (dump({"engine": "deep", "graph_key": "earlier", "stage": "approved"}), run["id"]),
        )
    (await session.control("continue", run)).raise_for_status()
    failed = await session.until("failed")
    assert "Deep Agent" in failed["run"]["error"]
    assert not session.gateway.receipts


def test_provider_errors_offer_a_safe_localized_recovery(store):
    import httpx
    from openai import AuthenticationError, PermissionDeniedError
    from services.core.deep.settings import MissingModelKey

    runtime = DeepRuntime(store, Graph())
    request = httpx.Request("POST", "https://api.z.ai")
    for kind, code in [(AuthenticationError, 401), (PermissionDeniedError, 403)]:
        error = kind(
            "private provider response",
            response=httpx.Response(code, request=request),
            body={"other": "private provider response"},
        )
        for locale in ("en", "he"):
            message = runtime.failure_message({"locale": locale}, error)
            assert "ZAI_API_KEY" in message and "private provider" not in message
    assert "services/core/.env" in runtime.failure_message({"locale": "he"}, MissingModelKey())


async def test_invalid_terminal_answer_after_approval_allows_a_new_turn(store):
    from services.core.deep.model.output import InvalidAnswer
    from services.core.store.database import dump

    class InvalidGraph(Graph):
        async def run(self, *args):
            raise InvalidAnswer("invalid citation")

    runtime = DeepRuntime(store, InvalidGraph())
    user = Principal("alice", "Alice", "alice", "token", frozenset())
    completion = Completion(
        model="bookstore",
        thread_id="chat",
        stream=True,
        messages=[{"role": "user", "content": "Check it"}],
    )
    with store.write() as db:
        rid = start(db, "alice", completion)
        state = {"engine": "deep", "graph_key": "id", "stage": "approved", "decision": "approved"}
        db.execute("UPDATE runs SET state=? WHERE id=?", (dump(state), rid))
    runtime.schedule(rid, user)
    await next(iter(runtime.tasks.values()))
    with store.write() as db:
        row = Threads.current(db, "alice", "chat")
        assert row["status"] == "failed" and "new message" in row["error"]
        assert start(db, "alice", completion) != rid
    await runtime.close()
