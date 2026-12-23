import resource, signal, sys, time, json
mode, py = sys.argv[1], sys.version.split()[0]
hard = resource.getrlimit(resource.RLIMIT_CPU)[1]
hit = []
if mode != 'default-action': signal.signal(signal.SIGXCPU, lambda *_: hit.append(time.process_time()))
limits = {'handler': (1, hard), 'soft=hard': (1, 1), 'default-action': (1, hard), 'after-1s-used': (1, hard)}[mode]
if mode == 'after-1s-used':
    while time.process_time() < 1.5: sum(range(10000))
start = time.process_time()
resource.setrlimit(resource.RLIMIT_CPU, limits)
while time.process_time() < start + 4 and not hit: sum(range(10000))
print(py, mode, f'fired at {hit[0]:.2f}' if hit else 'never fired')
