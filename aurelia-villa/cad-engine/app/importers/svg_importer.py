from __future__ import annotations

import hashlib
import math
import re
import xml.etree.ElementTree as ET
from pathlib import Path

from app.schemas import CADBounds, CADDocument, CADEntity, CADLayer, CADLayoutInfo, CADUnits


class SVGImportError(RuntimeError):
    """Raised when an SVG drawing cannot be parsed. Never substitutes a template."""


_NUM_RE = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
_PATH_TOK_RE = re.compile(r"[MmLlHhVvCcQqZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
_TRANSFORM_RE = re.compile(r"(translate|scale|rotate|matrix)\s*\(([^)]*)\)")


def _f(val: str | None, default: float = 0.0) -> float:
    if not val:
        return default
    m = _NUM_RE.search(val)
    return float(m.group(0)) if m else default


def _parse_points(attr: str) -> list[list[float]]:
    nums = [float(x) for x in _NUM_RE.findall(attr or "")]
    return [[nums[i], nums[i + 1]] for i in range(0, len(nums) - 1, 2)]


def _parse_transform(attr: str | None) -> tuple[float, float, float, float, float, float]:
    """Compose SVG 2D affine matrix (a, b, c, d, e, f)."""
    a, b, c, d, e, f = 1.0, 0.0, 0.0, 1.0, 0.0, 0.0
    if not attr:
        return (a, b, c, d, e, f)

    def mul(m1: tuple[float, ...], m2: tuple[float, ...]) -> tuple[float, float, float, float, float, float]:
        return (
            m1[0] * m2[0] + m1[2] * m2[1],
            m1[1] * m2[0] + m1[3] * m2[1],
            m1[0] * m2[2] + m1[2] * m2[3],
            m1[1] * m2[2] + m1[3] * m2[3],
            m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
            m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
        )

    cur = (a, b, c, d, e, f)
    for op, args_str in _TRANSFORM_RE.findall(attr):
        nums = [float(x) for x in _NUM_RE.findall(args_str)]
        if op == "translate":
            tx = nums[0] if len(nums) >= 1 else 0.0
            ty = nums[1] if len(nums) >= 2 else 0.0
            cur = mul(cur, (1.0, 0.0, 0.0, 1.0, tx, ty))
        elif op == "scale":
            sx = nums[0] if len(nums) >= 1 else 1.0
            sy = nums[1] if len(nums) >= 2 else sx
            cur = mul(cur, (sx, 0.0, 0.0, sy, 0.0, 0.0))
        elif op == "rotate" and len(nums) >= 1:
            ang = math.radians(nums[0])
            cos_a, sin_a = math.cos(ang), math.sin(ang)
            if len(nums) >= 3:
                cx, cy = nums[1], nums[2]
                cur = mul(cur, (1, 0, 0, 1, cx, cy))
                cur = mul(cur, (cos_a, sin_a, -sin_a, cos_a, 0, 0))
                cur = mul(cur, (1, 0, 0, 1, -cx, -cy))
            else:
                cur = mul(cur, (cos_a, sin_a, -sin_a, cos_a, 0, 0))
        elif op == "matrix" and len(nums) >= 6:
            cur = mul(cur, tuple(nums[:6]))
    return cur


def _compose(p: tuple[float, ...], c: tuple[float, ...]) -> tuple[float, float, float, float, float, float]:
    return (
        p[0] * c[0] + p[2] * c[1],
        p[1] * c[0] + p[3] * c[1],
        p[0] * c[2] + p[2] * c[3],
        p[1] * c[2] + p[3] * c[3],
        p[0] * c[4] + p[2] * c[5] + p[4],
        p[1] * c[4] + p[3] * c[5] + p[5],
    )


def _apply(m: tuple[float, ...], x: float, y: float) -> list[float]:
    return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]


def _local_tag(tag: str) -> str:
    return tag.split("}", 1)[-1].lower() if "}" in tag else tag.lower()


def _sample_path(d_attr: str) -> tuple[list[list[float]], bool]:
    tokens = _PATH_TOK_RE.findall(d_attr or "")
    pts: list[list[float]] = []
    closed = False
    cmd = ""
    cx = cy = sx = sy = 0.0
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        if tok.isalpha():
            cmd = tok
            i += 1
            if cmd in ("Z", "z"):
                closed = True
                cx, cy = sx, sy
            continue
        if cmd in ("M", "m") and i + 1 < len(tokens):
            x, y = float(tokens[i]), float(tokens[i + 1])
            if cmd == "m":
                x, y = cx + x, cy + y
            cx, cy = x, y
            sx, sy = x, y
            pts.append([cx, cy])
            cmd = "L" if cmd == "M" else "l"
            i += 2
        elif cmd in ("L", "l") and i + 1 < len(tokens):
            x, y = float(tokens[i]), float(tokens[i + 1])
            if cmd == "l":
                x, y = cx + x, cy + y
            cx, cy = x, y
            pts.append([cx, cy])
            i += 2
        elif cmd in ("H", "h"):
            x = float(tokens[i])
            cx = cx + x if cmd == "h" else x
            pts.append([cx, cy])
            i += 1
        elif cmd in ("V", "v"):
            y = float(tokens[i])
            cy = cy + y if cmd == "v" else y
            pts.append([cx, cy])
            i += 1
        elif cmd in ("Q", "q") and i + 3 < len(tokens):
            x2, y2 = float(tokens[i + 2]), float(tokens[i + 3])
            if cmd == "q":
                x2, y2 = cx + x2, cy + y2
            cx, cy = x2, y2
            pts.append([cx, cy])
            i += 4
        elif cmd in ("C", "c") and i + 5 < len(tokens):
            x3, y3 = float(tokens[i + 4]), float(tokens[i + 5])
            if cmd == "c":
                x3, y3 = cx + x3, cy + y3
            cx, cy = x3, y3
            pts.append([cx, cy])
            i += 6
        else:
            i += 1
    return pts, closed


def import_svg(
    filepath: Path,
    document_id: str,
    original_filename: str | None = None,
) -> CADDocument:
    raw = filepath.read_bytes()
    if len(raw) == 0:
        raise SVGImportError("Uploaded SVG file is empty (0 bytes).")
    try:
        root = ET.fromstring(raw.decode("utf-8", errors="strict"))
    except Exception as exc:  # noqa: BLE001
        raise SVGImportError(f"Invalid SVG XML '{original_filename or filepath.name}': {exc}") from exc

    entities: list[CADEntity] = []
    counts: dict[str, int] = {}
    layers_map: dict[str, int] = {}
    xs: list[float] = []
    ys: list[float] = []

    def walk(el: ET.Element, parent_m: tuple[float, ...], layer: str) -> None:
        tag = _local_tag(el.tag)
        # Skip scripts/foreignObject for security (never trust embedded scripts in drawings)
        if tag in ("script", "foreignobject", "style", "defs"):
            return
        cur_m = _compose(parent_m, _parse_transform(el.attrib.get("transform")))
        cur_layer = el.attrib.get("id") if tag == "g" and el.attrib.get("id") else layer
        eid = el.attrib.get("id") or f"svg-{tag}-{len(entities)}"

        if tag == "line":
            p1 = _apply(cur_m, _f(el.attrib.get("x1")), _f(el.attrib.get("y1")))
            p2 = _apply(cur_m, _f(el.attrib.get("x2")), _f(el.attrib.get("y2")))
            entities.append(CADEntity(
                id=eid, kind="LINE", layer=cur_layer,
                geometry={"start": [*p1, 0.0], "end": [*p2, 0.0]},
                bounds=(min(p1[0], p2[0]), min(p1[1], p2[1]), max(p1[0], p2[0]), max(p1[1], p2[1])),
            ))
            xs.extend([p1[0], p2[0]]); ys.extend([p1[1], p2[1]])
        elif tag in ("polyline", "polygon"):
            raw_pts = _parse_points(el.attrib.get("points", ""))
            pts = [_apply(cur_m, p[0], p[1]) for p in raw_pts]
            if pts:
                pxs = [p[0] for p in pts]; pys = [p[1] for p in pts]
                entities.append(CADEntity(
                    id=eid, kind="LWPOLYLINE", layer=cur_layer,
                    geometry={"points": pts, "closed": (tag == "polygon")},
                    bounds=(min(pxs), min(pys), max(pxs), max(pys)),
                ))
                xs.extend(pxs); ys.extend(pys)
        elif tag == "rect":
            x, y = _f(el.attrib.get("x")), _f(el.attrib.get("y"))
            w, h = _f(el.attrib.get("width")), _f(el.attrib.get("height"))
            pts = [
                _apply(cur_m, x, y),
                _apply(cur_m, x + w, y),
                _apply(cur_m, x + w, y + h),
                _apply(cur_m, x, y + h),
            ]
            pxs = [p[0] for p in pts]; pys = [p[1] for p in pts]
            entities.append(CADEntity(
                id=eid, kind="RECT", layer=cur_layer,
                geometry={"points": pts, "closed": True},
                bounds=(min(pxs), min(pys), max(pxs), max(pys)),
            ))
            xs.extend(pxs); ys.extend(pys)
        elif tag == "circle":
            c = _apply(cur_m, _f(el.attrib.get("cx")), _f(el.attrib.get("cy")))
            r = _f(el.attrib.get("r")) * math.hypot(cur_m[0], cur_m[1])
            entities.append(CADEntity(
                id=eid, kind="CIRCLE", layer=cur_layer,
                geometry={"center": [*c, 0.0], "radius": r},
                bounds=(c[0] - r, c[1] - r, c[0] + r, c[1] + r),
            ))
            xs.extend([c[0] - r, c[0] + r]); ys.extend([c[1] - r, c[1] + r])
        elif tag == "ellipse":
            c = _apply(cur_m, _f(el.attrib.get("cx")), _f(el.attrib.get("cy")))
            rx = _f(el.attrib.get("rx")) * math.hypot(cur_m[0], cur_m[1])
            ry = _f(el.attrib.get("ry")) * math.hypot(cur_m[2], cur_m[3])
            entities.append(CADEntity(
                id=eid, kind="ELLIPSE", layer=cur_layer,
                geometry={"center": [*c, 0.0], "rx": rx, "ry": ry},
                bounds=(c[0] - rx, c[1] - ry, c[0] + rx, c[1] + ry),
            ))
            xs.extend([c[0] - rx, c[0] + rx]); ys.extend([c[1] - ry, c[1] + ry])
        elif tag == "path":
            raw_pts, closed = _sample_path(el.attrib.get("d", ""))
            pts = [_apply(cur_m, p[0], p[1]) for p in raw_pts]
            if pts:
                pxs = [p[0] for p in pts]; pys = [p[1] for p in pts]
                entities.append(CADEntity(
                    id=eid, kind="PATH", layer=cur_layer,
                    geometry={"points": pts, "closed": closed, "d": el.attrib.get("d", "")},
                    bounds=(min(pxs), min(pys), max(pxs), max(pys)),
                ))
                xs.extend(pxs); ys.extend(pys)
        elif tag == "text":
            txt = "".join(el.itertext()).strip()
            if txt:
                p = _apply(cur_m, _f(el.attrib.get("x")), _f(el.attrib.get("y")))
                entities.append(CADEntity(
                    id=eid, kind="TEXT", layer=cur_layer,
                    geometry={"insert": [*p, 0.0]},
                    bounds=(p[0], p[1], p[0], p[1]),
                    text=txt,
                ))

        for child in list(el):
            walk(child, cur_m, cur_layer)

    walk(root, (1.0, 0.0, 0.0, 1.0, 0.0, 0.0), "SVG_0")

    for e in entities:
        layers_map[e.layer] = layers_map.get(e.layer, 0) + 1
        counts[e.kind] = counts.get(e.kind, 0) + 1

    bounds = None
    if xs and ys:
        bounds = CADBounds(
            min_x=min(xs), min_y=min(ys), max_x=max(xs), max_y=max(ys),
            width_drawing_units=max(xs) - min(xs),
            height_drawing_units=max(ys) - min(ys),
            width_m=max(xs) - min(xs),
            height_m=max(ys) - min(ys),
        )

    return CADDocument(
        document_id=document_id,
        filename=original_filename or filepath.name,
        source_format="svg",
        sha256=hashlib.sha256(raw).hexdigest(),
        size_bytes=len(raw),
        parser="stdlib-svg-xml-v1",
        units=CADUnits(
            code=None,
            canonical="unitless",
            name="SVG user units (scale confirmation required)",
            scale_to_metres=1.0,
            verified=False,
        ),
        requires_scale_confirmation=True,
        layouts=[CADLayoutInfo(name="Model", is_model_space=True, entity_count=len(entities))],
        layers=[CADLayer(name=k, entity_count=v) for k, v in sorted(layers_map.items())],
        bounds=bounds,
        counts_by_kind=counts,
        entities=entities,
        warnings=[
            "SVG drawings do not carry verified architectural metres by default. Confirm scale before metric 3D generation."
        ],
        template_fallback_used=False,
    )
