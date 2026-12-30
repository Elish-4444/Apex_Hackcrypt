from pathlib import Path
from tests.conftest import should_write_reports, report_output_path


def test_default_test_run_does_not_write_tracked_reports(tmp_path, monkeypatch):
    monkeypatch.delenv("VANTAGE_WRITE_TEST_REPORTS", raising=False)
    assert should_write_reports() is False
    assert report_output_path(tmp_path) is None


def test_explicit_flag_enables_reports(tmp_path, monkeypatch):
    monkeypatch.setenv("VANTAGE_WRITE_TEST_REPORTS", "true")
    assert should_write_reports() is True
    assert report_output_path(tmp_path) == tmp_path
