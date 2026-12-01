from html import escape

from fastapi.responses import HTMLResponse


def e(value):
    return escape(str(value), quote=True)


def link(url, title):
    return f'<a href="{e(url)}">{e(title)}</a>'


def details(items):
    return (
        "<dl>"
        + "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in items)
        + "</dl>"
    )


def page(section, title, content, account):
    return HTMLResponse(f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} · Bookstore</title><link rel="stylesheet" href="/assets/bookstore.css"></head>
<body><header><a href="/">Bookstore</a><span>{e(account)}</span></header><main><small>{e(section)}</small>
<h1>{e(title)}</h1>{content}</main></body></html>""")
