#!/usr/bin/env bash
# ლოკალური ხმის ძრავა: ZONOS3-Mini + ZAC-1 (ორივე Apache-2.0). სჭირდება uv და ~9 GB ადგილი.
set -euo pipefail; cd "$(dirname "$0")"
command -v uv >/dev/null || { echo "დააყენე uv: https://docs.astral.sh/uv/"; exit 1; }
[ -d .venv ] || uv venv --python 3.12 .venv
VIRTUAL_ENV=$PWD/.venv uv pip install --index-strategy unsafe-best-match --extra-index-url https://download.pytorch.org/whl/cpu "torch==2.8.0+cpu" "torchaudio==2.8.0+cpu" "git+https://github.com/huggingface/transformers" zyphra-textnorm soundfile accelerate librosa pyyaml fonttools brotli
mkdir -p models/zonos3 models/zac-1
for f in config.json preprocessor_config.json model.safetensors; do curl -fL -C - -o "models/zac-1/$f" "https://huggingface.co/Zyphra/ZAC-1/resolve/main/$f"; done
.venv/bin/python - <<'P'
from huggingface_hub import snapshot_download
import json, os
snapshot_download("Zyphra/ZONOS3-Mini", local_dir="models/zonos3", allow_patterns=["*.json", "model.safetensors", "voices/*.safetensors", "voices/voices.json", "*.jinja"], ignore_patterns=["web/*", "gguf/*", "lm/*", "autoencoder/*"])
p = "models/zonos3/processor_config.json"; c = json.load(open(p)); c["audio_tokenizer"]["audio_tokenizer_name_or_path"] = os.path.abspath("models/zac-1"); json.dump(c, open(p, "w"), indent=2)
P
# შემოწმების მოდელი: NVIDIA, CC-BY-4.0
mkdir -p models/fc-ka/nemo; curl -fL https://huggingface.co/nvidia/stt_ka_fastconformer_hybrid_large_pc/resolve/main/stt_ka_fastconformer_hybrid_large_pc.nemo | tar x -C models/fc-ka/nemo
echo "მზადაა"
