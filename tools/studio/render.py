"""Render the PersonalMax 3D demos locally. Requires Python 3, C++17, FFmpeg and DejaVu Sans."""

from pathlib import Path
import argparse
import concurrent.futures
import json
import os
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("ids", nargs="*")
parser.add_argument("--dest", type=Path, required=True)
parser.add_argument("--jobs", type=int, default=2)
parser.add_argument("--version", type=int, default=1, help="Version of the output filenames")
parser.add_argument("--use", type=Path, help="Reuse a compiled frame renderer")
options = parser.parse_args()
if not 1 <= options.version <= 999999:
    parser.error("Version must be between 1 and 999999")
options.dest.mkdir(exist_ok=True, parents=True)
shots = json.loads((HERE / "shots.json").read_text())
queue = options.ids or list(shots)
if any(i not in shots for i in queue):
    raise ValueError("Unknown shot")
font = Path(os.environ.get("PM_FONT", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))
if not font.is_file():
    raise ValueError("Set PM_FONT to the DejaVu Sans Bold font file")


# All animation is computed in the renderer, with two times for the still format.
def encode(item):
    cues = shots[item]
    stream = len(cues) == 1
    prefix = str(options.dest / f"{item}-v{options.version}")
    base = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-threads", "1", "-filter_threads", "1"]
    filt = f"scale=640:480:flags=lanczos,drawtext=fontfile={font}:fontsize=16:text=3D:x=19:y=16:box=1:boxcolor=0x253853@0.86:boxborderw=6:fontcolor=white"
    raw = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1280x960", "-r", "24", "-i", "-"]
    photo = ["-frames:v", "1", "-threads", "1", "-quality", "87"]

    def run(args, sink):
        with subprocess.Popen(
            [str(program), item, "1280", *map(str, args)], stdout=subprocess.PIPE
        ) as src:
            done = subprocess.run(base + raw + ["-vf", filt] + sink, stdin=src.stdout)
            src.stdout.close()
            done.check_returncode()
            if src.wait():
                raise RuntimeError(item)

    if stream:
        run(
            [144, 0],
            [
                "-an",
                "-c:v",
                "libx264",
                "-threads",
                "1",
                "-crf",
                "20",
                "-preset",
                "fast",
                "-movflags",
                "+faststart",
                "-pix_fmt",
                "yuv420p",
                prefix + ".mp4",
            ],
        )
        subprocess.run(
            base
            + [
                "-ss",
                str(cues[0] * 6),
                "-i",
                prefix + ".mp4",
                "-vf",
                "scale=480:-2:flags=lanczos",
                *photo,
                prefix + ".webp",
            ],
            check=True,
        )
    else:
        for n, t in enumerate(cues):
            run([0, t], photo + [prefix + ("-2" if n else "") + ".webp"])
    print("ok", item, flush=True)


with tempfile.TemporaryDirectory(prefix="pm-3d-") as td:
    program = options.use.resolve() if options.use else Path(td) / "render"
    if not options.use:
        subprocess.run(
            [
                "g++",
                "-std=c++17",
                "-march=native",
                "-O3",
                "-ffast-math",
                str(HERE / "frame.cpp"),
                "-o",
                str(program),
            ],
            check=True,
        )
    with concurrent.futures.ThreadPoolExecutor(options.jobs) as pool:
        list(pool.map(encode, queue))
