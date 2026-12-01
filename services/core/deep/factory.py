import os

from services.core.engine.bookstore.gateway import Gateway


def make_runtime(database_path):
    engine = os.getenv("TACT_CORE_ENGINE", "deep")
    if engine == "fixture":
        from services.core.engine.runtime import Runtime
        from services.core.store.database import Database

        return Runtime(Database(database_path, initialize=False), Gateway())

    if engine != "deep":
        raise ValueError("TACT_CORE_ENGINE must be deep or fixture.")

    from .graph.runner import BookstoreGraph
    from .runtime.adapter import DeepRuntime
    from .storage.database import DeepDatabase

    store = DeepDatabase(database_path, initialize=False)
    return DeepRuntime(store, BookstoreGraph(Gateway(), store.path))
