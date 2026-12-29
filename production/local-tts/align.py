"""გრძელი ჩანაწერი + რეპლიკების რიგი → თითო რეპლიკის დასაწყისი და ბოლო. CTC forced alignment იმავე ქართული ამომცნობით (asr_worker.py).
stdin {"file","texts"} → stdout [{"from","to","score"}]"""
import json, os, re, sys
import numpy as np, librosa, torch
from transformers import ParakeetFeatureExtractor, ParakeetForCTC
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models/fc-ka/hf"); torch.set_num_threads(8)
r = json.load(sys.stdin); labels = json.load(open(os.path.join(H, "labels.json"))); ix = {l: i for i, l in enumerate(labels)}; blank = len(labels)
m = ParakeetForCTC.from_pretrained(H).eval(); fe = ParakeetFeatureExtractor(feature_size=80, sampling_rate=16000, hop_length=160, win_length=400, n_fft=512)
y, _ = librosa.load(r["file"], sr=16000); LEN = len(y) / 16000
with torch.inference_mode(): lp = torch.log_softmax(m(**fe(y, sampling_rate=16000, return_tensors="pt")).logits[0].float(), -1).numpy()
T = len(lp); dt = LEN / T
# სიტყვა → ტოკენები: ყველაზე გრძელი თანხვედრა ლექსიკონში
def tok(w):
    out, i, pre = [], 0, True
    while i < len(w):
        for j in range(len(w), i, -1):
            c = next((c for c in ((["\u2581" + w[i:j], w[i:j]] if pre else ["##" + w[i:j], w[i:j]])) if c in ix), None)
            if c: out.append(ix[c]); i = j; break
        else: i += 1
        pre = False
    return out
seq, own = [], []
for k, t in enumerate(r["texts"]):
    for w in re.findall("[ა-ჰ]+", t):
        for q in tok(w): seq.append(q); own.append(k)
# Viterbi: blank t0 blank t1 … blank
S = 2 * len(seq) + 1; lab = np.full(S, blank); lab[1::2] = seq; E = lp[:, lab]; D = np.full(S, -1e18); D[0] = E[0, 0]; D[1] = E[0, 1]; B = np.zeros((T, S), np.int8)
same = np.zeros(S, bool); same[3::2] = lab[3::2] == lab[1:-2:2]
for t in range(1, T):
    a = D; b = np.r_[-1e18, D[:-1]]; c = np.r_[-1e18, -1e18, D[:-2]]; c[0::2] = -1e18; c[same] = -1e18
    st = np.stack([a, b, c]); k = st.argmax(0); B[t] = k; D = st[k, np.arange(S)] + E[t]
s = S - 1 if D[S - 1] > D[S - 2] else S - 2; path = np.zeros(T, int)
for t in range(T - 1, -1, -1): path[t] = s; s -= int(B[t, s])
n = len(r["texts"]); a = [None] * n; z = [None] * n; sc = [[] for _ in range(n)]
for t, s in enumerate(path):
    if s % 2: k = own[s // 2]; a[k] = t if a[k] is None else a[k]; z[k] = t; sc[k].append(lp[t, lab[s]])
# საზღვარი: ორ რეპლიკას შორის ყველაზე ჩუმი ადგილი
hop = 160; e = np.array([np.sqrt(np.mean(y[i:i + 400] ** 2)) for i in range(0, max(1, len(y) - 400), hop)]); e = np.convolve(e, np.ones(9) / 9, "same"); edge = [0.0]
for k in range(n - 1):
    p, q = int(z[k] * dt * 100), int((a[k + 1] + 1) * dt * 100); q = max(q, p + 3); edge.append((p + int(np.argmin(e[p:q]))) / 100)
edge.append(LEN)
print(json.dumps([{"from": round(edge[k], 3), "to": round(edge[k + 1], 3), "score": round(float(np.mean(sc[k])), 3)} for k in range(n)]))
