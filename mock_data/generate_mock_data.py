from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.data import DATA_FILE, ensure_mock_data, load_records  # noqa: E402


if __name__ == "__main__":
    ensure_mock_data()
    rows = load_records()
    bad_rate = sum(row["default_flag"] for row in rows) / len(rows) * 100
    print(f"generated={DATA_FILE}")
    print(f"rows={len(rows)} default_rate={bad_rate:.2f}%")
