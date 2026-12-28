from __future__ import annotations

import pytest

from app.units import (
    convert_from_metres,
    convert_to_metres,
    scale_factor_to_metres,
    unit_from_insunits,
)


@pytest.mark.parametrize(
    ("value", "unit", "expected_m"),
    [
        (2100.0, "mm", 2.1),
        (210.0, "cm", 2.1),
        (2.1, "m", 2.1),
        (10.0, "ft", 3.048),
        (12.0, "in", 0.3048),
        (1.0, "feet", 0.3048),
        (1.0, "inches", 0.0254),
        (1000.0, "millimetres", 1.0),
    ],
)
def test_unit_conversion_to_metres(value: float, unit: str, expected_m: float) -> None:
    assert convert_to_metres(value, unit) == pytest.approx(expected_m, abs=1e-9)
    assert convert_from_metres(expected_m, unit) == pytest.approx(value, abs=1e-9)


def test_insunits_mapping() -> None:
    assert unit_from_insunits(4).canonical == "mm"
    assert unit_from_insunits(4).scale_to_metres == pytest.approx(0.001)
    assert unit_from_insunits(4).verified is True

    assert unit_from_insunits(5).canonical == "cm"
    assert unit_from_insunits(6).canonical == "m"
    assert unit_from_insunits(2).canonical == "ft"
    assert unit_from_insunits(1).canonical == "in"

    unitless = unit_from_insunits(0)
    assert unitless.canonical == "unitless"
    assert unitless.verified is False


def test_unsupported_unit_raises() -> None:
    with pytest.raises(ValueError, match="Unsupported drawing unit"):
        scale_factor_to_metres("furlongs")
