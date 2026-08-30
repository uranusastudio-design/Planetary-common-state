#!/usr/bin/env python3
"""Reproducible Planck FITS audit and web-product builder.

Raw FITS inputs are never modified. Derived numerical maps remain HEALPix and
display previews are generated independently from scalar values.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
from typing import Any

import healpy as hp
import numpy as np
from astropy.io import fits
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
REPO = ROOT.parent
MANIFEST = ROOT / "assets/deep-space/planck/product-manifest.json"
CACHE = ROOT / ".planck-cache/raw"
DERIVED = ROOT / "assets/deep-space/planck/derived"
WEB_NSIDES = (16, 32, 64)
CHUNK_PIXELS = 4096
UNSEEN_LIMIT = -1.0e29


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(8 * 1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def json_safe(value: Any) -> Any:
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    if isinstance(value, np.generic):
        return value.item()
    return str(value)


def product(product_id: str) -> dict[str, Any]:
    data = json.loads(MANIFEST.read_text())
    try:
        return next(item for item in data["products"] if item["id"] == product_id)
    except StopIteration as error:
        raise SystemExit(f"Unknown product id: {product_id}") from error


def source_path(record: dict[str, Any]) -> Path:
    path = CACHE / record["filename"]
    if not path.is_file():
        raise SystemExit(f"Source FITS unavailable: {path}")
    return path


def audit_headers(path: Path) -> dict[str, Any]:
    hdus = []
    with fits.open(path, memmap=True, lazy_load_hdus=False) as archive:
        for index, hdu in enumerate(archive):
            header = hdu.header
            columns = []
            if hasattr(hdu, "columns") and hdu.columns is not None:
                for column in hdu.columns:
                    columns.append({
                        "name": column.name,
                        "format": column.format,
                        "unit": column.unit,
                    })
            selected = {}
            for key in (
                "EXTNAME", "PIXTYPE", "ORDERING", "NSIDE", "FIRSTPIX", "LASTPIX",
                "INDXSCHM", "COORDSYS", "POLCCONV", "BAD_DATA", "FWHM", "BEAMFWHM",
                "TELESCOP", "INSTRUME", "FREQ", "RELEASE", "PROCVER",
            ):
                if key in header:
                    selected[key] = json_safe(header[key])
            hdus.append({"index": index, "type": type(hdu).__name__, "header": selected, "columns": columns})
    return {"filename": path.name, "bytes": path.stat().st_size, "sha256": sha256(path), "hdus": hdus}


def available_fields(path: Path) -> list[dict[str, Any]]:
    with fits.open(path, memmap=True) as archive:
        for hdu_index, hdu in enumerate(archive):
            if not hasattr(hdu, "columns") or hdu.columns is None:
                continue
            output = []
            for index, column in enumerate(hdu.columns):
                output.append({"hdu": hdu_index, "field": index, "name": column.name, "unit": column.unit})
            if output:
                return output
    return []


def scalar_field(path: Path, field: int) -> tuple[np.ndarray, dict[str, Any]]:
    values, header = hp.read_map(path, field=field, h=True, dtype=np.float64, memmap=True, verbose=False)
    metadata = {str(key): json_safe(value) for key, value in header}
    ordering = str(metadata.get("ORDERING", "RING")).upper()
    if ordering == "NESTED":
        values = hp.reorder(values, n2r=True)
    return np.asarray(values), metadata


def valid_mask(values: np.ndarray) -> np.ndarray:
    return np.isfinite(values) & (values > UNSEEN_LIMIT)


def display_range(values: np.ndarray) -> tuple[float, float]:
    valid = values[valid_mask(values)]
    if not valid.size:
        return (0.0, 1.0)
    low, high = np.percentile(valid, (1.0, 99.0))
    if low < 0 < high:
        bound = max(abs(float(low)), abs(float(high)))
        return (-bound, bound)
    return (float(low), float(high))


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")


def build_level(source: np.ndarray, native_nside: int, target_nside: int, output: Path) -> dict[str, Any]:
    values = hp.ud_grade(source, nside_out=target_nside, order_in="RING", order_out="NESTED", pess=True)
    valid = valid_mask(values)
    chunks = []
    for start in range(0, len(values), CHUNK_PIXELS):
        stop = min(len(values), start + CHUNK_PIXELS)
        chunk_values = [None if not valid[index] else float(np.float32(values[index])) for index in range(start, stop)]
        pixels = np.arange(start, stop)
        vectors = np.asarray(hp.pix2vec(target_nside, pixels, nest=True)).T
        name = f"chunk-{start // CHUNK_PIXELS:04d}.json"
        write_json(output / name, {
            "startPixel": start,
            "values": chunk_values,
            "unitVectorsGalactic": np.float32(vectors).reshape(-1).tolist(),
        })
        chunks.append({"file": name, "startPixel": start, "count": stop - start})
    return {
        "nside": target_nside,
        "ordering": "NESTED",
        "npix": int(hp.nside2npix(target_nside)),
        "nativeNside": native_nside,
        "aggregation": "healpy.ud_grade mean with pess=True",
        "validPixels": int(valid.sum()),
        "maskedPixels": int((~valid).sum()),
        "chunks": chunks,
    }


def build_preview(source: np.ndarray, output: Path, width: int = 2048, height: int = 1024) -> dict[str, Any]:
    longitude = np.linspace(180.0, -180.0, width, endpoint=False)
    latitude = np.linspace(90.0, -90.0, height)
    lon_grid, lat_grid = np.meshgrid(longitude, latitude)
    sampled = hp.get_interp_val(source, lon_grid, lat_grid, lonlat=True)
    valid = valid_mask(sampled)
    low, high = display_range(source)
    scale = max(high - low, np.finfo(float).eps)
    normalized = np.clip((sampled - low) / scale, 0, 1)
    # Scientifically conventional diverging display; scalar values remain separate.
    red = np.clip(1.5 * normalized, 0, 1)
    blue = np.clip(1.5 * (1 - normalized), 0, 1)
    green = np.clip(1 - 2 * np.abs(normalized - 0.5), 0, 1) * 0.82
    alpha = valid.astype(float)
    rgba = np.stack((red, green, blue, alpha), axis=-1)
    Image.fromarray(np.uint8(np.round(rgba * 255)), "RGBA").save(output, optimize=True)
    return {
        "file": output.name,
        "projection": "equirectangular display derivative",
        "orientation": "Galactic longitude +180 to -180 left-to-right; north Galactic pole up",
        "displayStretch": {"kind": "1-99 percentile", "min": low, "max": high},
        "scienceLookup": "forbidden from RGBA; use HEALPix numerical chunks",
    }


def build(product_id: str, field: int) -> None:
    record = product(product_id)
    path = source_path(record)
    source, header = scalar_field(path, field)
    native_nside = hp.npix2nside(len(source))
    fields = available_fields(path)
    selected = fields[field] if field < len(fields) else {"field": field, "name": f"FIELD_{field}", "unit": None}
    layer_id = f"{product_id}-{str(selected['name']).lower().replace(' ', '-')}"
    output = DERIVED / layer_id
    levels = [build_level(source, native_nside, level, output / f"nside-{level}") for level in WEB_NSIDES]
    preview = build_preview(source, output / "preview.png")
    valid = source[valid_mask(source)]
    write_json(output / "layer.json", {
        "schemaVersion": "pcs-planck-healpix-layer-v1",
        "layerId": layer_id,
        "productId": product_id,
        "sourceFilename": path.name,
        "sourceSha256": sha256(path),
        "release": record["release"],
        "family": record["family"],
        "method": record.get("method"),
        "instrument": record.get("instrument"),
        "frequencyGHz": record.get("frequencyGHz"),
        "scientificStatus": "COMPONENT-SEPARATED FROM OBSERVATIONS" if record["family"] == "cmb" else "OBSERVED / CALIBRATED MAP PRODUCT" if record["family"] == "frequency" else "ASTROPHYSICAL COMPONENT RECONSTRUCTION",
        "field": selected,
        "native": {
            "nside": native_nside,
            "ordering": str(header.get("ORDERING", "UNKNOWN")),
            "coordinateSystem": str(header.get("COORDSYS", "UNKNOWN")),
            "pixelCount": len(source),
            "validPixels": int(valid.size),
            "minimum": float(np.min(valid)) if valid.size else None,
            "maximum": float(np.max(valid)) if valid.size else None,
        },
        "levels": levels,
        "preview": preview,
    })
    print(json.dumps({"built": layer_id, "nativeNside": native_nside, "levels": WEB_NSIDES}))


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    audit = sub.add_parser("audit")
    audit.add_argument("product_id")
    build_parser = sub.add_parser("build")
    build_parser.add_argument("product_id")
    build_parser.add_argument("--field", type=int, default=0)
    fields_parser = sub.add_parser("fields")
    fields_parser.add_argument("product_id")
    args = parser.parse_args()
    record = product(args.product_id)
    path = source_path(record)
    if args.command == "audit":
        print(json.dumps(audit_headers(path), indent=2))
    elif args.command == "fields":
        print(json.dumps(available_fields(path), indent=2))
    else:
        build(args.product_id, args.field)


if __name__ == "__main__":
    main()
