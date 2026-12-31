#!/bin/sh
# One-shot samples for the camera and scout radio, at 0, .72, 1.30 and 2.10 s.
set -eu
dir="${1:?directory containing unfold.wav and carrier.wav}"
ffmpeg -v error -y -i "$dir/unfold.wav" -i "$dir/carrier.wav" -filter_complex '
[0:a]atrim=start=0.76:end=1.48,asetpts=PTS-STARTPTS,volume=3dB,afade=t=out:st=0.57:d=0.14[click];
[1:a]asplit=3[a][b][c];
[a]atrim=start=1.10:end=1.68,asetpts=PTS-STARTPTS,volume=18dB[open];
[b]atrim=start=1.85:end=2.65,asetpts=PTS-STARTPTS,volume=14dB[close];
[c]atrim=start=3.24:end=4.83,asetpts=PTS-STARTPTS,volume=23dB[weak];
[click][open][close][weak]concat=n=4:v=0:a=1' -ar 32000 -ac 1 -c:a libmp3lame -b:a 80k web/assets/audio/link.mp3
