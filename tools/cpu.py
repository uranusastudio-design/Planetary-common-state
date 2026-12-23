"""Does RLIMIT_CPU fire? One second allowed, up to five seconds of CPU used."""
import resource, signal, sys, time
hit = []
signal.signal(signal.SIGXCPU, lambda *_: hit.append(time.process_time()))
resource.setrlimit(resource.RLIMIT_CPU, (1, resource.getrlimit(resource.RLIMIT_CPU)[1]))
while time.process_time() < 5 and not hit: sum(range(10000))
print(sys.platform, 'RLIMIT_CPU 1 s ->', f'SIGXCPU after {hit[0]:.2f} s of CPU' if hit else 'nothing after 5 s of CPU')
