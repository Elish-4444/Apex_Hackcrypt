import os
import json
from datetime import datetime, timezone
from pathlib import Path
import pytest

from app.services.data_store import store
from app.core.audit import audit_ledger

RESULTS_DIR = Path(__file__).resolve().parent / "results"

def should_write_reports() -> bool:
    return os.environ.get("VANTAGE_WRITE_TEST_REPORTS", "").lower() in ("true", "1", "yes")

def report_output_path(base_dir: Path | None = None) -> Path | None:
    if not should_write_reports():
        return None
    return base_dir or RESULTS_DIR

def pytest_addoption(parser):
    parser.addoption(
        "--run-live",
        action="store_true",
        default=False,
        help="Run live provider tests marked with 'live'",
    )

_SESSION_RECORDS = []

@pytest.fixture(autouse=True)
def reset_store_and_audit():
    """Ensures each test runs with fresh, isolated in-memory state."""
    store.load_all()
    audit_ledger.clear()
    yield
    store.load_all()
    audit_ledger.clear()

@pytest.hookimpl(tryfirst=True, hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    report = outcome.get_result()
    if report.when == "call":
        _SESSION_RECORDS.append({
            "nodeid": report.nodeid,
            "name": item.name,
            "file": str(Path(str(item.fspath)).resolve().relative_to(Path(__file__).resolve().parent.parent)),
            "outcome": report.outcome.upper(),
            "duration": round(report.duration, 4),
            "stdout": report.capstdout.strip() if report.capstdout else None,
            "stderr": report.capstderr.strip() if report.capstderr else None,
            "error": str(report.longrepr) if report.failed else None,
        })

def pytest_sessionfinish(session, exitstatus):
    if not should_write_reports():
        return

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    total = len(_SESSION_RECORDS)
    passed = sum(1 for r in _SESSION_RECORDS if r["outcome"] == "PASSED")
    failed = sum(1 for r in _SESSION_RECORDS if r["outcome"] == "FAILED")
    skipped = sum(1 for r in _SESSION_RECORDS if r["outcome"] == "SKIPPED")
    now_ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    # 1. Save structured machine-readable JSON results
    json_path = RESULTS_DIR / "test_results.json"
    summary_data = {
        "timestamp": now_ts,
        "exit_code": exitstatus,
        "total_tests": total,
        "passed": passed,
        "failed": failed,
        "skipped": skipped,
        "tests": _SESSION_RECORDS,
    }
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary_data, f, indent=2)

    # 2. Save comprehensive human-readable Markdown report
    md_path = RESULTS_DIR / "LATEST_TEST_EXECUTION_RESULTS.md"
    lines = [
        "# Vantage Command — Test Execution & Verification Ledger",
        "",
        f"> **Generated**: `{now_ts}`  ",
        f"> **Total Executed**: `{total}` | **Passed**: `{passed}` | **Failed**: `{failed}` | **Skipped**: `{skipped}`  ",
        f"> **Final Status**: `{'100% GREEN (ALL PASSING)' if failed == 0 and total > 0 else 'TEST FAILURES DETECTED'}`",
        "",
        "---",
        "",
        "## Summary by Test Node",
        "",
        "| Status | Test Identifier | Duration | Details |",
        "|:---:|:---|:---:|:---|",
    ]

    for r in _SESSION_RECORDS:
        status_badge = "✅ PASS" if r["outcome"] == "PASSED" else "❌ FAIL"
        lines.append(f"| {status_badge} | `{r['nodeid']}` | `{r['duration']}s` | [View I/O](#{r['name'].lower().replace('_', '-')}) |")

    lines.extend([
        "",
        "---",
        "",
        "## Detailed Test Inputs & Outputs",
        ""
    ])

    for r in _SESSION_RECORDS:
        lines.append(f"### `{r['name']}`")
        lines.append(f"- **File**: `{r['file']}`")
        lines.append(f"- **Result**: `{'PASSED' if r['outcome'] == 'PASSED' else 'FAILED'}`")
        lines.append(f"- **Execution Time**: `{r['duration']}s`")
        
        if r["stdout"]:
            lines.append("- **Captured Inputs & Outputs**:")
            lines.append("```text")
            lines.append(r["stdout"])
            lines.append("```")
        else:
            lines.append("- **Captured I/O**: Executed with standard assertions.")

        if r["error"]:
            lines.append("- **Failure Diagnostics & Traceback**:")
            lines.append("```text")
            lines.append(r["error"])
            lines.append("```")

        lines.append("")

    with open(md_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
