from services.core.api.contracts import Answer, Evidence, Section


def section(order, text, sources=()):
    return Section(
        order=order,
        content=text,
        evidences=[Evidence(**source, confidence_score=0.98) for source in sources],
    )


def result(sections, remaining=()):
    return Answer(sections=sections, unresolved=list(remaining)).model_dump(mode="json")


def answer(text, evidence=None):
    return result([section(1, text, evidence or [])])
