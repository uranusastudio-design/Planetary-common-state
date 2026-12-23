"""Hold MiB of memory, of one repeated byte or of random bytes, and say what macOS counts.
RSS is what `ps` reports and PCS samples. The footprint also counts compressed pages."""
import ctypes, os, subprocess, sys, time
kind, mib, seconds = sys.argv[1], int(sys.argv[2]), float(sys.argv[3])
held = [bytearray(b"\1") * (8 << 20) if kind == 'same' else bytearray(os.urandom(8 << 20)) for _ in range(mib // 8)]
lib = ctypes.CDLL('/usr/lib/libproc.dylib'); buf = (ctypes.c_uint64 * 64)()
def footprint():
    lib.proc_pid_rusage(os.getpid(), 4, ctypes.byref(buf)); return buf[2 + 7]  # uuid(16 bytes), then ri_phys_footprint
low = high = None; foot = 0; end = time.time() + seconds
while time.time() < end:
    rss = int(subprocess.run(['ps', '-o', 'rss=', '-p', str(os.getpid())], capture_output=True, text=True).stdout) // 1024
    low = rss if low is None else min(low, rss); high = rss if high is None else max(high, rss); foot = max(foot, footprint() >> 20)
    time.sleep(.1)
print(f'{kind:7} holds {mib} MiB for {seconds:.0f} s: RSS {low}..{high} MiB, footprint up to {foot} MiB')
