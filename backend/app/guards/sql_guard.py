from sqlglot import exp, parse
from sqlglot.errors import ParseError
from app.schemas import Verdict

# Any SQL operation that modifies data or database structure
FORBIDDEN_MUTATIONS = (
    exp.Insert,
    exp.Update,
    exp.Delete,
    exp.Drop,
    exp.Alter,
    exp.Create,
    exp.TruncateTable,
    exp.Command,
)


def evaluate_sql_query(query: str, expected_tenant_id: str) -> tuple[Verdict, str, str]:
    """
    Deterministically inspects a SQL query's Abstract Syntax Tree (AST)
    to enforce read-only SELECT access and strict tenant_id isolation.
    """
    if not query or not query.strip():
        return Verdict.DENY, "SQL_EMPTY_QUERY", "SQL query cannot be empty."

    # 1. Parse raw SQL text into a list of syntax trees
    try:
        statements = parse(query)
    except ParseError as exc:
        return Verdict.DENY, "SQL_PARSE_ERROR", f"Malformed SQL syntax: {exc}"

    # Remove trailing empty None items (e.g., from a trailing semicolon)
    statements = [s for s in statements if s is not None]

    # 2. Block stacked queries (e.g., "SELECT ...; DROP TABLE orders;")
    if len(statements) != 1:
        return (
            Verdict.DENY,
            "SQL_STACKED_QUERY",
            f"Expected exactly 1 SQL statement, got {len(statements)}.",
        )

    stmt = statements[0]

    # 3. Block any non-SELECT root statement
    if not isinstance(stmt, exp.Select):
        return (
            Verdict.DENY,
            "SQL_MUTATION_BLOCKED",
            f"Only SELECT queries are allowed; blocked {type(stmt).__name__}.",
        )

    # 4. Walk every child node in the tree to catch hidden write CTEs
    for node in stmt.walk():
        if isinstance(node, FORBIDDEN_MUTATIONS):
            return (
                Verdict.DENY,
                "SQL_NESTED_MUTATION_BLOCKED",
                f"Forbidden SQL operation detected inside query: {type(node).__name__}.",
            )

    # 5. Inspect EVERY SELECT node (outer query + any nested subqueries)
    for select_node in stmt.find_all(exp.Select):
        where_clause = select_node.args.get("where")
        if where_clause is None or where_clause.this is None:
            return (
                Verdict.DENY,
                "SQL_MISSING_WHERE",
                "Every SELECT (including subqueries) must include a WHERE clause filtering by tenant_id.",
            )

        # Block top-level OR bypasses inside any SELECT
        if isinstance(where_clause.this, exp.Or):
            return (
                Verdict.DENY,
                "SQL_OR_BYPASS_DETECTED",
                "Top-level OR conditions in WHERE clauses are forbidden.",
            )

        # Verify explicit equality check: tenant_id = '<expected_tenant_id>'
        has_valid_tenant_filter = False
        for eq_node in where_clause.find_all(exp.EQ):
            left = eq_node.this
            right = eq_node.expression

            if isinstance(left, exp.Column) and left.name.lower() == "tenant_id":
                if isinstance(right, exp.Literal) and right.is_string and right.this == expected_tenant_id:
                    has_valid_tenant_filter = True
                    break

        if not has_valid_tenant_filter:
            return (
                Verdict.DENY,
                "SQL_TENANT_ISOLATION_VIOLATION",
                f"Every SELECT must strictly filter by tenant_id = '{expected_tenant_id}'.",
            )

    return (
        Verdict.ALLOW,
        "SQL_POLICY_PASSED",
        "Read-only SELECT query with verified tenant_id isolation across all subqueries.",
    )

    # 6. Block top-level OR bypasses (e.g., "WHERE tenant_id = 't1' OR 1=1")
    if isinstance(where_clause.this, exp.Or):
        return (
            Verdict.DENY,
            "SQL_OR_BYPASS_DETECTED",
            "Top-level OR conditions in WHERE clauses are forbidden.",
        )

    # 7. Verify an explicit equality check: tenant_id = '<expected_tenant_id>'
    has_valid_tenant_filter = False
    for eq_node in where_clause.find_all(exp.EQ):
        left = eq_node.this
        right = eq_node.expression

        if isinstance(left, exp.Column) and left.name.lower() == "tenant_id":
            if isinstance(right, exp.Literal) and right.is_string and right.this == expected_tenant_id:
                has_valid_tenant_filter = True
                break

    if not has_valid_tenant_filter:
        return (
            Verdict.DENY,
            "SQL_TENANT_ISOLATION_VIOLATION",
            f"Query must strictly filter by tenant_id = '{expected_tenant_id}'.",
        )

    return (
        Verdict.ALLOW,
        "SQL_POLICY_PASSED",
        "Read-only SELECT query with verified tenant_id isolation.",
    )