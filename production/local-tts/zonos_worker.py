"""ZONOS3-Mini (Apache-2.0) ლოკალური მუშა. JSONL stdin → JSONL stdout.
შემოსავალი: {"id","text","voice":{"blend":{"Name":w,...}},"rate":float|null,"loudness":float|null,"seed":int,"out":"file.wav"}
ხმა არის Zyphra-ს თანდართული ხმების embedding-ების ნარევი, ანუ არც ერთი კონკრეტული ადამიანის ასლი."""
import json, os, sys, time
import torch, soundfile as sf
from safetensors.torch import load_file
from transformers import AutoProcessor, Zonos3MiniForConditionalGeneration

torch.set_num_threads(int(os.environ.get("TTS_THREADS", "8")))
MID = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models/zonos3")
proc = AutoProcessor.from_pretrained(MID)
model = Zonos3MiniForConditionalGeneration.from_pretrained(MID).eval()
_cache = {}

def embedding(name):
    if name not in _cache:
        _cache[name] = load_file(os.path.join(MID, "voices", f"{name}.safetensors"))["embedding"].float()
    return _cache[name]

def blend(spec):
    e = sum(embedding(n) / embedding(n).norm() * w for n, w in spec.items())
    ref = sum(embedding(n).norm() * w for n, w in spec.items()) / sum(spec.values())
    return (e / e.norm() * ref)[None]

print(json.dumps({"ready": True}), flush=True)
for line in sys.stdin:
    if not line.strip(): continue
    r = json.loads(line); t0 = time.time()
    try:
        torch.manual_seed(r["seed"])
        kw = {"language": "ka", "speaker_embeddings": blend(r["voice"]["blend"]).to(model.dtype), "text_normalization": False}
        cond = {k: v for k, v in (("speaking_rate", r.get("rate")), ("loudness", r.get("loudness"))) if v}
        if cond: kw["condition_values"] = {**cond, "fmax": 19900.0}
        conv = [{"role": "user", "content": [{"type": "audio"}, {"type": "text", "text": r["text"]}]}]
        inputs = proc.apply_chat_template(conv, tokenize=True, return_dict=True, processor_kwargs=kw)
        with torch.inference_mode():
            out = model.generate(**inputs, return_dict_in_generate=True)
        a = proc.decode(out.audio_sequences, out.sequences)
        a = a[0] if isinstance(a, (list, tuple)) else a
        a = a.float().cpu().numpy().squeeze()
        sr = proc.feature_extractor.sampling_rate
        sf.write(r["out"], a, sr, subtype="FLOAT")
        print(json.dumps({"id": r["id"], "ok": True, "sec": len(a) / sr, "took": round(time.time() - t0, 2)}), flush=True)
    except Exception as e:
        print(json.dumps({"id": r["id"], "ok": False, "error": f"{type(e).__name__}: {e}"}), flush=True)
