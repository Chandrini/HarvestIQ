from app.services.agmarknet import clean_market, parse_record
from tests.conftest import row


def test_clean_market_fixes_the_feeds_inconsistent_spacing():
    assert clean_market("Tenkasi(Uzhavar Sandhai )") == "Tenkasi(Uzhavar Sandhai)"
    assert clean_market("Devakottai (Uzhavar Sandhai )") == "Devakottai(Uzhavar Sandhai)"
    assert clean_market("Valakom  VFPCK Market") == "Valakom VFPCK Market"


def test_parse_record_uses_the_cleaned_market_name():
    assert parse_record(row(market="Tenkasi(Uzhavar Sandhai )"))["market"] == "Tenkasi(Uzhavar Sandhai)"

def test_gooseberry_aliases():
    from app.services.commodity_names import commodity_key

    assert commodity_key("gooseberry") == commodity_key("Amla(Nelli Kai)")
    assert commodity_key("Indian Gooseberry") == commodity_key(" Amla (Nelli  Kai) ")
    assert commodity_key("Tender Coconut") != commodity_key("Coconut")
