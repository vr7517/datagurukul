import ast
import io
import time
from contextlib import redirect_stdout
from typing import Any
import duckdb
import pandas as pd

ALLOWED_SQL_PREFIXES = ("SELECT", "WITH", "DESCRIBE", "SHOW", "EXPLAIN")
FORBIDDEN_SQL_KEYWORDS = {
    "ATTACH",
    "COPY",
    "EXPORT",
    "IMPORT",
    "CREATE",
    "DROP",
    "ALTER",
    "INSERT",
    "UPDATE",
    "DELETE",
    "PRAGMA",
    "INSTALL",
    "LOAD",
    "CALL",
}

ALLOWED_PYTHON_MODULES = {"math", "statistics", "json", "pandas", "polars"}
FORBIDDEN_PYTHON_CALLS = {
    "eval",
    "exec",
    "compile",
    "open",
    "__import__",
    "getattr",
    "setattr",
    "delattr",
    "globals",
    "locals",
    "vars",
    "dir",
    "input",
}

MAX_ROWS = 200
MAX_STDOUT_CHARS = 8192

SAMPLE_ORDERS = [
    ("ORD-1001", "2026-09-01", "North", "Electronics", 420.0, 20.0, 400.0, "PAID"),
    ("ORD-1002", "2026-09-02", "West", "Apparel", 180.0, 45.0, 135.0, "PAID"),
    ("ORD-1003", "2026-09-03", "South", "Home", 250.0, 75.0, 175.0, "PAID"),
    ("ORD-1004", "2026-09-04", "East", "Apparel", 140.0, 56.0, 84.0, "REFUNDED"),
    ("ORD-1005", "2026-09-05", "West", "Electronics", 390.0, 117.0, 273.0, "PAID"),
]

SAMPLE_REFUNDS = [
    ("REF-201", "ORD-1004", "2026-09-06", 84.0, "SIZE_MISMATCH"),
    ("REF-202", "ORD-1002", "2026-09-08", 45.0, "DAMAGED_PACKAGING"),
]


def _seed_duckdb(conn: duckdb.DuckDBPyConnection) -> None:
    orders_df = pd.DataFrame(
        SAMPLE_ORDERS,
        columns=[
            "order_id",
            "order_date",
            "region",
            "category",
            "gross_amount",
            "discount_amount",
            "net_amount",
            "payment_status",
        ],
    )
    refunds_df = pd.DataFrame(
        SAMPLE_REFUNDS,
        columns=["refund_id", "order_id", "refund_date", "refund_amount", "reason"],
    )
    conn.register("orders", orders_df)
    conn.register("refunds", refunds_df)


def execute_sql(query: str) -> dict[str, Any]:
    start = time.perf_counter()
    cleaned = query.strip().rstrip(";").strip()
    if not cleaned:
        return {"status": "error", "durationMs": 0, "columns": [], "rows": [], "stdout": "", "error": "Empty SQL query"}

    first_token = cleaned.split()[0].upper()
    if first_token not in ALLOWED_SQL_PREFIXES:
        return {
            "status": "error",
            "durationMs": 0,
            "columns": [],
            "rows": [],
            "stdout": "",
            "error": f"Only read-only analytics queries ({', '.join(ALLOWED_SQL_PREFIXES)}) are permitted.",
        }

    tokens_upper = {tok.strip("();,").upper() for tok in cleaned.split()}
    blocked = tokens_upper.intersection(FORBIDDEN_SQL_KEYWORDS)
    if blocked:
        return {
            "status": "error",
            "durationMs": 0,
            "columns": [],
            "rows": [],
            "stdout": "",
            "error": f"Forbidden SQL keyword(s): {', '.join(sorted(blocked))}",
        }

    conn = duckdb.connect(database=":memory:")
    try:
        _seed_duckdb(conn)
        rel = conn.execute(cleaned)
        columns = [desc[0] for desc in (rel.description or [])]
        raw_rows = rel.fetchmany(MAX_ROWS)
        rows = [dict(zip(columns, row)) for row in raw_rows]
        duration_ms = int((time.perf_counter() - start) * 1000)
        return {
            "status": "ok",
            "durationMs": duration_ms,
            "columns": columns,
            "rows": rows,
            "stdout": f"Returned {len(rows)} row(s).",
            "error": None,
        }
    except Exception as exc:
        duration_ms = int((time.perf_counter() - start) * 1000)
        return {
            "status": "error",
            "durationMs": duration_ms,
            "columns": [],
            "rows": [],
            "stdout": "",
            "error": str(exc),
        }
    finally:
        conn.close()


def _validate_python_ast(code: str) -> str | None:
    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        return f"SyntaxError: {exc.msg} (line {exc.lineno})"

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                root = alias.name.split(".")[0]
                if root not in ALLOWED_PYTHON_MODULES:
                    return f"Import of module '{alias.name}' is not permitted in sandbox."
        elif isinstance(node, ast.ImportFrom):
            root = (node.module or "").split(".")[0]
            if root not in ALLOWED_PYTHON_MODULES:
                return f"Import from '{node.module}' is not permitted in sandbox."
        elif isinstance(node, ast.Attribute) and node.attr.startswith("__"):
            return f"Access to dunder attribute '{node.attr}' is not permitted."
        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            if node.func.id in FORBIDDEN_PYTHON_CALLS:
                return f"Call to '{node.func.id}' is not permitted in sandbox."
    return None


def _safe_import(name: str, globals_: Any = None, locals_: Any = None, fromlist: Any = (), level: int = 0) -> Any:
    root = name.split(".")[0]
    if root not in ALLOWED_PYTHON_MODULES:
        raise ImportError(f"Module '{name}' is not allowed.")
    return __import__(name, globals_, locals_, fromlist, level)


def execute_python(code: str) -> dict[str, Any]:
    start = time.perf_counter()
    violation = _validate_python_ast(code)
    if violation:
        return {
            "status": "error",
            "durationMs": 0,
            "columns": [],
            "rows": [],
            "stdout": "",
            "error": violation,
        }

    safe_builtins = {
        "__import__": _safe_import,
        "abs": abs,
        "all": all,
        "any": any,
        "bool": bool,
        "dict": dict,
        "enumerate": enumerate,
        "float": float,
        "int": int,
        "len": len,
        "list": list,
        "max": max,
        "min": min,
        "print": print,
        "range": range,
        "round": round,
        "set": set,
        "sorted": sorted,
        "str": str,
        "sum": sum,
        "tuple": tuple,
        "zip": zip,
    }

    orders_df = pd.DataFrame(
        SAMPLE_ORDERS,
        columns=[
            "order_id",
            "order_date",
            "region",
            "category",
            "gross_amount",
            "discount_amount",
            "net_amount",
            "payment_status",
        ],
    )
    refunds_df = pd.DataFrame(
        SAMPLE_REFUNDS,
        columns=["refund_id", "order_id", "refund_date", "refund_amount", "reason"],
    )

    env: dict[str, Any] = {
        "__builtins__": safe_builtins,
        "orders_df": orders_df,
        "refunds_df": refunds_df,
    }
    stdout_buf = io.StringIO()
    try:
        with redirect_stdout(stdout_buf):
            exec(compile(code, "<workspace>", "exec"), env, env)
        stdout = stdout_buf.getvalue()[:MAX_STDOUT_CHARS]
        duration_ms = int((time.perf_counter() - start) * 1000)
        return {
            "status": "ok",
            "durationMs": duration_ms,
            "columns": [],
            "rows": [],
            "stdout": stdout,
            "error": None,
        }
    except Exception as exc:
        duration_ms = int((time.perf_counter() - start) * 1000)
        return {
            "status": "error",
            "durationMs": duration_ms,
            "columns": [],
            "rows": [],
            "stdout": stdout_buf.getvalue()[:MAX_STDOUT_CHARS],
            "error": str(exc),
        }
