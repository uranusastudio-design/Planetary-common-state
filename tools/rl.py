import resource, mmap, sys, os
name, size = sys.argv[1], int(float(sys.argv[2]) * 2**30)
which = getattr(resource, name)
def try_map(n):
    try:
        m = mmap.mmap(-1, n, flags=mmap.MAP_PRIVATE | mmap.MAP_ANON, prot=mmap.PROT_READ | mmap.PROT_WRITE); m.close(); return 'mapped'
    except Exception as e: return f'{type(e).__name__}: {e}'
before = resource.getrlimit(which); c0 = try_map(size)
try: resource.setrlimit(which, (size, before[1])); s = 'accepted'
except Exception as e: s = f'refused {type(e).__name__}: {e}'
print(name, f'{size/2**30:g}GiB', 'before', before, 'control-map', c0, '| set', s, '| readback', resource.getrlimit(which), '| map-after', try_map(size), try_map(size//2))
