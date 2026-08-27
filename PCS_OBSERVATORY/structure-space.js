(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PCSStructureSpace = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CAMERA_SCHEMA = "pcs-structure-space-camera-v1";
  const DEFAULT_CAMERA = Object.freeze({ rotationX: -0.28, rotationY: 0.42, rotationZ: 0, zoom: 1, panX: 0, panY: 0 });

  function finite(value, fallback) { return Number.isFinite(value) ? value : fallback; }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function createCamera(incoming) {
    const value = incoming || {};
    return {
      schema_version: CAMERA_SCHEMA,
      rotationX: finite(value.rotationX, DEFAULT_CAMERA.rotationX),
      rotationY: finite(value.rotationY, DEFAULT_CAMERA.rotationY),
      rotationZ: finite(value.rotationZ, DEFAULT_CAMERA.rotationZ),
      zoom: clamp(finite(value.zoom, DEFAULT_CAMERA.zoom), 0.2, 6),
      panX: finite(value.panX, DEFAULT_CAMERA.panX),
      panY: finite(value.panY, DEFAULT_CAMERA.panY)
    };
  }

  function resetCamera(camera) { return Object.assign(camera || {}, createCamera()); }

  function rotateCamera(camera, deltaX, deltaY) {
    camera.rotationY += finite(deltaX, 0) * 0.008;
    camera.rotationX = clamp(camera.rotationX + finite(deltaY, 0) * 0.008, -Math.PI * 0.48, Math.PI * 0.48);
    return camera;
  }

  function zoomCamera(camera, delta) {
    camera.zoom = clamp(camera.zoom * (delta > 0 ? 0.9 : 1.1), 0.2, 6);
    return camera;
  }

  function panCamera(camera, deltaX, deltaY) {
    camera.panX += finite(deltaX, 0);
    camera.panY += finite(deltaY, 0);
    return camera;
  }

  function layoutDepth(node, index, count) {
    const source = String(node && node.id || index);
    let hash = 2166136261;
    for (let i = 0; i < source.length; i += 1) { hash ^= source.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    const band = ((hash >>> 0) % 17) - 8;
    const spread = Math.min(220, 54 + Math.sqrt(Math.max(1, count)) * 10);
    return (band / 8) * spread;
  }

  function rotatePoint(x, y, z, camera) {
    const cx = Math.cos(camera.rotationX), sx = Math.sin(camera.rotationX);
    const cy = Math.cos(camera.rotationY), sy = Math.sin(camera.rotationY);
    const cz = Math.cos(camera.rotationZ), sz = Math.sin(camera.rotationZ);
    const y1 = y * cx - z * sx, z1 = y * sx + z * cx;
    const x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
    return { x: x2 * cz - y1 * sz, y: x2 * sz + y1 * cz, z: z2 };
  }

  function projectNodes(nodes, width, height, camera) {
    const values = Array.isArray(nodes) ? nodes : [];
    const cam = createCamera(camera);
    const centerX = finite(width, 1000) / 2, centerY = finite(height, 720) / 2;
    return values.map((node, index) => {
      const rotated = rotatePoint(finite(node.x, centerX) - centerX, finite(node.y, centerY) - centerY, layoutDepth(node, index, values.length), cam);
      const perspective = clamp(900 / (900 + rotated.z), 0.55, 1.8);
      return { ...node, x: centerX + cam.panX + rotated.x * cam.zoom * perspective, y: centerY + cam.panY + rotated.y * cam.zoom * perspective, layoutDepth: rotated.z, perspective };
    });
  }

  function fitCamera(camera, projectedNodes, width, height, padding) {
    const nodes = Array.isArray(projectedNodes) ? projectedNodes : [];
    if (!nodes.length) return resetCamera(camera);
    const margin = finite(padding, 76);
    const xs = nodes.map((node) => node.x), ys = nodes.map((node) => node.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const availableW = Math.max(1, finite(width, 1000) - margin * 2), availableH = Math.max(1, finite(height, 720) - margin * 2);
    const factor = Math.min(availableW / Math.max(1, maxX - minX), availableH / Math.max(1, maxY - minY));
    const localMidX = (minX + maxX) / 2 - finite(width, 1000) / 2 - camera.panX;
    const localMidY = (minY + maxY) / 2 - finite(height, 720) / 2 - camera.panY;
    camera.zoom = clamp(camera.zoom * factor, 0.2, 6);
    camera.panX = -localMidX * factor;
    camera.panY = -localMidY * factor;
    return camera;
  }

  function neighborhood(edges, selectedId, hops) {
    if (!selectedId || !Number.isFinite(hops) || hops < 1) return new Set(selectedId ? [selectedId] : []);
    const adjacency = new Map();
    (edges || []).forEach((edge) => {
      if (!adjacency.has(edge.source)) adjacency.set(edge.source, new Set());
      if (!adjacency.has(edge.target)) adjacency.set(edge.target, new Set());
      adjacency.get(edge.source).add(edge.target); adjacency.get(edge.target).add(edge.source);
    });
    const visible = new Set([selectedId]); let frontier = new Set([selectedId]);
    for (let depth = 0; depth < hops; depth += 1) {
      const next = new Set();
      frontier.forEach((id) => (adjacency.get(id) || []).forEach((neighbor) => { if (!visible.has(neighbor)) next.add(neighbor); visible.add(neighbor); }));
      frontier = next;
    }
    return visible;
  }

  function cameraFingerprint(camera) { return JSON.stringify(createCamera(camera)); }

  return { CAMERA_SCHEMA, DEFAULT_CAMERA, createCamera, resetCamera, rotateCamera, zoomCamera, panCamera, layoutDepth, projectNodes, fitCamera, neighborhood, cameraFingerprint };
});
