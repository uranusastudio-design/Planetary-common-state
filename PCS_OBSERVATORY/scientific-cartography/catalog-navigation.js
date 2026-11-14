(function expose(global) {
  'use strict';
  const ALL = 'ALL';
  const scopeProducts = (registry, scale = ALL, objectClass = ALL) => registry.products.filter(product =>
    (scale === ALL || product.physicalScale === scale) &&
    (objectClass === ALL || product.objectClass === objectClass));
  function classes(registry, scale = ALL) {
    const available = new Set(scopeProducts(registry, scale).map(p => p.objectClass));
    const declared = new Map((registry.objectClasses || []).map(c => [c.id, c]));
    for (const id of available) if (!declared.has(id)) declared.set(id, {id, label: id.replaceAll('_', ' ')});
    return [...declared.values()].filter(c => available.has(c.id));
  }
  function objects(registry, scale = ALL, objectClass = ALL) {
    const metadata = new Map(registry.objects.map(o => [o.canonicalObjectId, o]));
    const unique = new Map();
    for (const product of scopeProducts(registry, scale, objectClass)) {
      const id = product.canonicalObjectId;
      if (!unique.has(id)) unique.set(id, {...metadata.get(id), canonicalObjectId:id,
        canonicalName:metadata.get(id)?.canonicalName || product.title,
        physicalScale:product.physicalScale, objectClass:product.objectClass});
    }
    return [...unique.values()];
  }
  function summary(registry) {
    const ready = new Set(registry.products.map(p => p.objectClass));
    return {objects:new Set(registry.products.map(p => p.canonicalObjectId)).size,
      products:registry.products.length, classes:ready.size,
      unregisteredClasses:(registry.objectClasses || []).filter(c => !ready.has(c.id))};
  }
  global.PCSCartographyCatalog = Object.freeze({ALL, scopeProducts, classes, objects, summary});
})(typeof window === 'undefined' ? globalThis : window);
