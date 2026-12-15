"""How many keys change server when a 4-server cache grows to 5?
Compares hash(key) % N with a consistent-hash ring. Stdlib only, deterministic.
Run: python3 measure.py > measure-output.txt
"""
import bisect, hashlib

KEYS = [f"user:{i}" for i in range(100_000)]

def h(s):  # 64-bit hash from MD5, stable across runs (Python's hash() is salted)
    return int.from_bytes(hashlib.md5(s.encode()).digest()[:8], "big")

def mod_owner(n):
    return lambda k: h(k) % n

def ring_owner(n, vnodes):
    points = sorted((h(f"server-{s}#{v}"), s) for s in range(n) for v in range(vnodes))
    hashes = [p for p, _ in points]
    def owner(k):  # next server clockwise; wrap past the top back to the first
        i = bisect.bisect_right(hashes, h(k)) % len(points)
        return points[i][1]
    return owner

def moved(before, after):
    return sum(before(k) != after(k) for k in KEYS)

def load(owner, n):
    counts = [0] * n
    for k in KEYS:
        counts[owner(k)] += 1
    return counts

def report(name, b, a):
    m = moved(b, a)
    print(f"{name:<34} moved {m:>6} of {len(KEYS)} = {m / len(KEYS):6.2%}")
    return m

print("4 servers -> 5 servers, 100,000 keys, MD5\n")
m_mod = report("hash % N", mod_owner(4), mod_owner(5))
m_r1 = report("ring, 1 point per server", ring_owner(4, 1), ring_owner(5, 1))
m_r100 = report("ring, 100 points per server", ring_owner(4, 100), ring_owner(5, 100))
print(f"\nideal minimum (new server's fair share) = 1/5 = 20.00%")
print("\nload per server after adding the 5th (fair = 20,000 each):")
print(f"  hash % 5                {load(mod_owner(5), 5)}")
print(f"  ring, 1 point/server    {load(ring_owner(5, 1), 5)}")
print(f"  ring, 100 points/server {load(ring_owner(5, 100), 5)}")

# self-check: on a ring, every moved key must move TO the new server (4); nothing reshuffles between old ones
for v in (1, 100):
    b, a = ring_owner(4, v), ring_owner(5, v)
    assert all(a(k) == 4 for k in KEYS if b(k) != a(k)), "ring moved a key between old servers"
assert m_mod > 0.7 * len(KEYS) and m_r100 < 0.3 * len(KEYS)
print("\nchecks passed: every key that moved on the ring went to the new server")
