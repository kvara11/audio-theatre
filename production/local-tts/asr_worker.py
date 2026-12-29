"""ხმა → ტექსტი ლოკალურად: NVIDIA stt_ka_fastconformer_hybrid_large_pc (CC-BY-4.0), CTC თავი, GPU არ სჭირდება.
JSONL stdin {"id","file"} → stdout {"id","text","f0","f0sd","sec"}. პირველი გაშვება .nemo ფაილს ერთხელ გადააკეთებს."""
import json, os, sys, glob, gc
import numpy as np, librosa, torch, yaml
from transformers import ParakeetCTCConfig, ParakeetFeatureExtractor, ParakeetForCTC
from transformers.models.parakeet.convert_nemo_to_hf import NEMO_TO_HF_WEIGHT_MAPPING, convert_encoder_config, convert_key
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models/fc-ka"); H = os.path.join(D, "hf")
torch.set_num_threads(int(os.environ.get("TTS_THREADS", "8")))
def convert():
    cfg = yaml.safe_load(open(os.path.join(D, "nemo/model_config.yaml"), encoding="utf-8")); sd = torch.load(glob.glob(os.path.join(D, "nemo/*.ckpt"))[0], map_location="cpu", weights_only=True); out = {}
    for k, v in sd.items():
        if k.startswith("ctc_decoder."): k = k[4:]
        elif not k.startswith("encoder."): continue
        out[convert_key(k, NEMO_TO_HF_WEIGHT_MAPPING)] = v
    labels = list(cfg["joint"]["vocabulary"]); ec = convert_encoder_config(cfg); ec.intermediate_size = cfg["encoder"]["ff_expansion_factor"] * cfg["encoder"]["d_model"]; m = ParakeetForCTC(ParakeetCTCConfig(encoder_config=ec, vocab_size=len(labels) + 1, pad_token_id=len(labels)))
    m.load_state_dict(out, strict=True); m.save_pretrained(H); json.dump(labels, open(os.path.join(H, "labels.json"), "w"), ensure_ascii=False)
    del m, sd; gc.collect()
if not os.path.exists(os.path.join(H, "labels.json")): convert()
labels = json.load(open(os.path.join(H, "labels.json"))); model = ParakeetForCTC.from_pretrained(H).eval(); fe = ParakeetFeatureExtractor(feature_size=80, sampling_rate=16000, hop_length=160, win_length=400, n_fft=512)
print(json.dumps({"ready": True}), flush=True)
def asr(y):
    y = np.concatenate([np.zeros(4000, np.float32), y, np.zeros(8000, np.float32)])
    with torch.inference_mode(): ids = model(**fe(y, sampling_rate=16000, return_tensors="pt")).logits[0].argmax(-1).tolist()
    out, prev = [], -1
    for i in ids:
        if i != prev and i < len(labels): out.append(labels[i])
        prev = i
    return "".join(out).replace("##", "").replace("\u2581", " ").strip()
for line in sys.stdin:
    r = json.loads(line)
    try:
        y, _ = librosa.load(r["file"], sr=16000, mono=True); f0 = librosa.yin(y, fmin=60, fmax=450, sr=16000, frame_length=1024); e = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
        n = min(len(f0), len(e)); v = f0[:n][e[:n] > e.max() * 0.2]; md = float(np.median(v))
        print(json.dumps({"id": r["id"], "text": asr(y), "f0": round(md, 1), "f0sd": round(float(np.std(12 * np.log2(v / md))), 2), "sec": round(len(y) / 16000, 2)}, ensure_ascii=False), flush=True)
    except Exception as ex: print(json.dumps({"id": r["id"], "error": repr(ex)}), flush=True)
