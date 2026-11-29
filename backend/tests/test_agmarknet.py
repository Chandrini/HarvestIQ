from app.services.agmarknet import parse_record
from tests.conftest import row


def test_parses_dd_mm_yyyy_and_normalises_fields():
    r = parse_record(row(date="28/11/2026"))
    assert r["date"] == "2026-11-28" and r["modal_price"] == 2300.0


def test_accepts_old_style_field_names():
    raw = {"state": "Tamil Nadu", "district": "Salem", "market": "Salem", "commodity": "Tomato",
           "arrival_date": "2026-11-28", "Min_x0020_Price": "10", "Max_x0020_Price": "30",
           "Modal_x0020_Price": "20"}
    assert parse_record(raw)["market"] == "Salem"


def test_rejects_bad_rows():
    assert parse_record(row(modal="NR")) is None
    assert parse_record(row(modal="0")) is None
    assert parse_record(row(lo="3000", hi="2000")) is None
    assert parse_record(row(modal="9999")) is None  # modal outside min..max
    assert parse_record(row(date="garbage")) is None
