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
SMICA_P0_NSIDE = 256
ICRS_TO_GALACTIC = np.asarray([
    [-0.0548755604, -0.8734370902, -0.4838350155],
    [0.4941094279, -0.4448296300, 0.7469822445],
    [-0.8676661490, -0.1980763734, 0.4559837762],
], dtype=np.float64)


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


def write_float32(path: Path, values: np.ndarray) -> dict[str, Any]:
    path.parent.mkdir(parents=True, exist_ok=True)
    little_endian = np.asarray(values, dtype="<f4")
    little_endian.tofile(path)
    return {"file": path.name, "encoding": "float32-le", "bytes": path.stat().st_size, "sha256": sha256(path)}


def write_fraction8(path: Path, values: np.ndarray) -> dict[str, Any]:
    path.parent.mkdir(parents=True, exist_ok=True)
    encoded = np.uint8(np.round(np.clip(values, 0.0, 1.0) * 255.0))
    encoded.tofile(path)
    return {"file": path.name, "encoding": "uint8-fraction", "bytes": path.stat().st_size, "sha256": sha256(path)}


def read_nested(path: Path, field: int) -> tuple[np.ndarray, dict[str, Any]]:
    values, header = hp.read_map(
        path, field=field, h=True, dtype=np.float32, nest=True, memmap=True, verbose=False
    )
    metadata = {str(key): json_safe(value) for key, value in header}
    return np.asarray(values, dtype=np.float32), metadata


def downgrade_nested(values: np.ndarray, nside: int) -> np.ndarray:
    return np.asarray(hp.ud_grade(
        values, nside_out=nside, order_in="NESTED", order_out="NESTED", pess=False
    ), dtype=np.float32)


def mask_counts(values: np.ndarray) -> dict[str, int]:
    return {
        "zero": int(np.count_nonzero(values == 0.0)),
        "one": int(np.count_nonzero(values == 1.0)),
        "other": int(np.count_nonzero((values != 0.0) & (values != 1.0))),
    }


def temperature_rgba(temperature: np.ndarray, confidence: np.ndarray, low: float, high: float) -> np.ndarray:
    scale = max(high - low, np.finfo(float).eps)
    normalized = np.clip((temperature - low) / scale, 0.0, 1.0)
    red = np.clip(1.5 * normalized, 0.0, 1.0)
    blue = np.clip(1.5 * (1.0 - normalized), 0.0, 1.0)
    green = np.clip(1.0 - 2.0 * np.abs(normalized - 0.5), 0.0, 1.0) * 0.82
    alpha = np.clip(confidence, 0.0, 1.0)
    return np.stack((red, green, blue, alpha), axis=-1)


def build_galactic_texture(
    temperature: np.ndarray,
    confidence: np.ndarray,
    nside: int,
    output: Path,
    width: int,
    height: int,
    low: float,
    high: float,
) -> dict[str, Any]:
    longitude = (np.arange(width, dtype=np.float64) + 0.5) * (360.0 / width)
    latitude = 90.0 - (np.arange(height, dtype=np.float64) + 0.5) * (180.0 / height)
    lon_grid, lat_grid = np.meshgrid(longitude, latitude)
    sampled_temperature = hp.get_interp_val(temperature, lon_grid, lat_grid, nest=True, lonlat=True)
    pixels = hp.ang2pix(nside, lon_grid, lat_grid, nest=True, lonlat=True)
    sampled_confidence = confidence[pixels]
    rgba = temperature_rgba(sampled_temperature, sampled_confidence, low, high)
    output.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.uint8(np.round(rgba * 255.0)), "RGBA").save(output, optimize=True)
    return {
        "file": output.name,
        "width": width,
        "height": height,
        "bytes": output.stat().st_size,
        "sha256": sha256(output),
        "projection": "observer-centred Galactic equirectangular GPU display derivative",
        "orientation": "l=0 at left, longitude increases left-to-right, north Galactic pole at top",
        "maskEncoding": "PNG alpha is the downgraded TMASK confidence fraction",
        "scienceLookup": "FORBIDDEN; query the numerical HEALPix arrays",
    }


def galactic_to_icrs(l_deg: float, b_deg: float) -> tuple[float, float]:
    l_rad, b_rad = np.radians([l_deg, b_deg])
    galactic = np.asarray([
        math.cos(b_rad) * math.cos(l_rad),
        math.cos(b_rad) * math.sin(l_rad),
        math.sin(b_rad),
    ])
    icrs = ICRS_TO_GALACTIC.T @ galactic
    ra = math.degrees(math.atan2(icrs[1], icrs[0])) % 360.0
    dec = math.degrees(math.asin(float(np.clip(icrs[2], -1.0, 1.0))))
    return ra, dec


def orientation_anchors(
    temperature: np.ndarray,
    confidence: np.ndarray,
    inpainting_support: np.ndarray,
    nside: int,
    native_nside: int,
) -> list[dict[str, Any]]:
    anchors = [
        ("GALACTIC_CENTER", 0.0, 0.0),
        ("GALACTIC_ANTICENTER", 180.0, 0.0),
        ("NORTH_GALACTIC_POLE", 0.0, 90.0),
        ("SOUTH_GALACTIC_POLE", 0.0, -90.0),
        ("GALACTIC_LONGITUDE_90", 90.0, 0.0),
        ("GALACTIC_LONGITUDE_270", 270.0, 0.0),
    ]
    output = []
    for name, longitude, latitude in anchors:
        pixel = int(hp.ang2pix(nside, longitude, latitude, nest=True, lonlat=True))
        native_pixel = int(hp.ang2pix(native_nside, longitude, latitude, nest=True, lonlat=True))
        ra, dec = galactic_to_icrs(longitude, latitude)
        output.append({
            "name": name,
            "galactic": {"lDeg": longitude, "bDeg": latitude},
            "icrs": {"raDeg": ra, "decDeg": dec},
            "runtimePixel": pixel,
            "nativePixel": native_pixel,
            "temperatureKcmb": float(temperature[pixel]),
            "confidenceFraction": float(confidence[pixel]),
            "inpaintingSupportFraction": float(inpainting_support[pixel]),
            "textureUv": {"u": longitude / 360.0, "v": (latitude + 90.0) / 180.0},
        })
    return output


def build_smica_p0(product_id: str) -> None:
    if product_id != "cmb-smica-pr3":
        raise SystemExit("smica-p0 only accepts cmb-smica-pr3")
    record = product(product_id)
    path = source_path(record)
    source_digest = sha256(path)
    temperature_native, header = read_nested(path, 0)
    native_nside = int(header.get("NSIDE", hp.npix2nside(len(temperature_native))))
    native_npix = int(len(temperature_native))
    if native_npix != 12 * native_nside * native_nside:
        raise SystemExit("HEALPix invariant failed: Npix != 12 * Nside^2")
    if str(header.get("ORDERING", "")).upper() != "NESTED":
        raise SystemExit("Unexpected SMICA ordering")
    if str(header.get("COORDSYS", "")).upper() != "GALACTIC":
        raise SystemExit("Unexpected SMICA coordinate system")

    temperature = downgrade_nested(temperature_native, SMICA_P0_NSIDE)
    del temperature_native
    confidence_native, _ = read_nested(path, 3)
    native_confidence_counts = mask_counts(confidence_native)
    confidence = downgrade_nested(confidence_native, SMICA_P0_NSIDE)
    del confidence_native
    inpainted_native, _ = read_nested(path, 5)
    inpainted = downgrade_nested(inpainted_native, SMICA_P0_NSIDE)
    del inpainted_native
    inpainting_support_native, _ = read_nested(path, 8)
    native_inpainting_counts = mask_counts(inpainting_support_native)
    inpainting_support = downgrade_nested(inpainting_support_native, SMICA_P0_NSIDE)
    del inpainting_support_native

    output = DERIVED / "cmb-smica-pr3-i_stokes"
    numerical = output / f"nside-{SMICA_P0_NSIDE}"
    assets = {
        "temperature": write_float32(numerical / "temperature.f32", temperature),
        "inpaintedTemperature": write_float32(numerical / "temperature-inpainted.f32", inpainted),
        "confidenceMask": write_fraction8(numerical / "tmask.u8", confidence),
        "inpaintingSupportMask": write_fraction8(numerical / "tmaskinp.u8", inpainting_support),
    }
    trusted = temperature[confidence >= 0.999]
    low, high = display_range(trusted)
    display = output / "display"
    textures = [
        build_galactic_texture(temperature, confidence, SMICA_P0_NSIDE, display / "smica-tmask-2048.png", 2048, 1024, low, high),
        build_galactic_texture(temperature, confidence, SMICA_P0_NSIDE, display / "smica-tmask-1024.png", 1024, 512, low, high),
    ]
    anchors = orientation_anchors(
        temperature, confidence, inpainting_support, SMICA_P0_NSIDE, native_nside
    )
    write_json(output / "layer.json", {
        "schemaVersion": "pcs-planck-healpix-layer-v2",
        "layerId": "cmb-smica-pr3-i_stokes",
        "productId": product_id,
        "mission": "Planck",
        "release": "PR3",
        "product": "SMICA",
        "productClass": "Component-separated CMB",
        "map": "Temperature",
        "scientificStatus": "OBSERVATION-DERIVED / COMPONENT-SEPARATED",
        "source": {
            "filename": path.name,
            "url": record["esaUrl"],
            "mirrorUrl": record.get("mirrorUrl"),
            "bytes": path.stat().st_size,
            "sha256": source_digest,
        },
        "native": {
            "nside": native_nside,
            "npix": native_npix,
            "ordering": "NESTED",
            "coordinateSystem": "GALACTIC",
            "unit": "K_CMB",
            "badData": float(header.get("BAD_DATA", -1.6375e30)),
            "columns": ["I_STOKES", "TMASK", "I_STOKES_INP", "TMASKINP"],
            "confidenceMaskCounts": native_confidence_counts,
            "inpaintingSupportMaskCounts": native_inpainting_counts,
        },
        "numerical": {
            "nside": SMICA_P0_NSIDE,
            "npix": int(hp.nside2npix(SMICA_P0_NSIDE)),
            "ordering": "NESTED",
            "coordinateSystem": "GALACTIC",
            "unit": "K_CMB",
            "transform": "healpy.ud_grade mean; NESTED to NESTED; source fields remain distinct",
            "assets": assets,
        },
        "mask": {
            "confidence": "TMASK: 1 is inside the product confidence support; fractional runtime values record downgraded coverage",
            "inpainting": "TMASKINP: zero-valued source support identifies pixels requiring inpainting/reconstruction handling; the inpainted temperature stays a separate field",
            "renderPolicy": "Only TMASK-supported coverage contributes opacity; masked coverage is not displayed as equally observed",
        },
        "fidelity": {
            "temperature": "OBSERVATION-DERIVED / COMPONENT-SEPARATED",
            "inpaintedTemperature": "RECONSTRUCTED",
            "masks": "OBSERVED / VALIDITY SUPPORT PRODUCT",
            "displayTextures": "VISUALIZATION DERIVATIVE; NOT SCIENTIFIC MASTER",
        },
        "display": {
            "projection": "observer-centred angular sky",
            "displayStretch": {"kind": "trusted-sky 1-99 percentile", "min": low, "max": high},
            "textures": textures,
        },
        "orientationAnchors": anchors,
        "knownLimitations": [
            "SMICA is a component-separated product rather than a raw detector observation.",
            "TMASK confidence support must accompany numerical interpretation.",
            "I_STOKES_INP and TMASKINP are separate reconstructed/support fields and are not relabelled as direct observation.",
            "The web numerical asset is a documented Nside 256 downgrade; the immutable source master remains Nside 2048.",
            "PNG display textures are not valid numerical lookup sources.",
        ],
    })
    print(json.dumps({
        "built": "cmb-smica-pr3-i_stokes",
        "sourceSha256": source_digest,
        "nativeNside": native_nside,
        "nativeNpix": native_npix,
        "runtimeNside": SMICA_P0_NSIDE,
        "runtimeNpix": int(hp.nside2npix(SMICA_P0_NSIDE)),
    }))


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
    smica_parser = sub.add_parser("smica-p0")
    smica_parser.add_argument("product_id")
    args = parser.parse_args()
    record = product(args.product_id)
    path = source_path(record)
    if args.command == "audit":
        print(json.dumps(audit_headers(path), indent=2))
    elif args.command == "fields":
        print(json.dumps(available_fields(path), indent=2))
    elif args.command == "smica-p0":
        build_smica_p0(args.product_id)
    else:
        build(args.product_id, args.field)


if __name__ == "__main__":
    main()
