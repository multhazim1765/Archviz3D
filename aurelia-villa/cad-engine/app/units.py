from __future__ import annotations

from dataclasses import dataclass

# AutoCAD $INSUNITS header codes -> (canonical unit name, multiplier to metres)
INSUNITS_TABLE: dict[int, tuple[str, float]] = {
    0: ("unitless", 1.0),
    1: ("in", 0.0254),
    2: ("ft", 0.3048),
    3: ("mi", 1609.344),
    4: ("mm", 0.001),
    5: ("cm", 0.01),
    6: ("m", 1.0),
    7: ("km", 1000.0),
    8: ("uin", 2.54e-8),
    9: ("mil", 2.54e-5),
    10: ("yd", 0.9144),
    14: ("dm", 0.1),
}

UNIT_TO_METRES: dict[str, float] = {
    "mm": 0.001,
    "millimeter": 0.001,
    "millimeters": 0.001,
    "millimetre": 0.001,
    "millimetres": 0.001,
    "cm": 0.01,
    "centimeter": 0.01,
    "centimeters": 0.01,
    "centimetre": 0.01,
    "centimetres": 0.01,
    "m": 1.0,
    "meter": 1.0,
    "meters": 1.0,
    "metre": 1.0,
    "metres": 1.0,
    "ft": 0.3048,
    "foot": 0.3048,
    "feet": 0.3048,
    "'": 0.3048,
    "in": 0.0254,
    "inch": 0.0254,
    "inches": 0.0254,
    '"': 0.0254,
    "yd": 0.9144,
    "km": 1000.0,
    "mi": 1609.344,
    "dm": 0.1,
    "unitless": 1.0,
}

# Human-readable labels
CANONICAL_LABELS: dict[str, str] = {
    "mm": "millimetres",
    "cm": "centimetres",
    "m": "metres",
    "ft": "feet",
    "in": "inches",
    "yd": "yards",
    "km": "kilometres",
    "mi": "miles",
    "dm": "decimetres",
    "unitless": "unitless",
}


@dataclass(frozen=True)
class UnitInfo:
    code: int | None
    canonical: str
    name: str
    scale_to_metres: float
    verified: bool


def unit_from_insunits(code: int | None) -> UnitInfo:
    if code is None or code not in INSUNITS_TABLE:
        return UnitInfo(
            code=code,
            canonical="unitless",
            name="unitless (confirmation required)",
            scale_to_metres=1.0,
            verified=False,
        )
    canon, factor = INSUNITS_TABLE[code]
    return UnitInfo(
        code=code,
        canonical=canon,
        name=CANONICAL_LABELS.get(canon, canon),
        scale_to_metres=factor,
        verified=(code != 0),
    )


def scale_factor_to_metres(unit: str) -> float:
    key = unit.strip().lower()
    if key not in UNIT_TO_METRES:
        raise ValueError(
            f"Unsupported drawing unit '{unit}'. Supported: mm, cm, m, ft, in, dm, yd, km, mi."
        )
    return UNIT_TO_METRES[key]


def convert_to_metres(value: float, unit: str) -> float:
    return value * scale_factor_to_metres(unit)


def convert_from_metres(value_m: float, target_unit: str) -> float:
    factor = scale_factor_to_metres(target_unit)
    if factor == 0:
        raise ValueError(f"Invalid zero scale factor for unit '{target_unit}'.")
    return value_m / factor
