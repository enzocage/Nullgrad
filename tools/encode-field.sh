#!/bin/sh
# One-time edit list for the original studio WAVs. The optimised playback
# assets are shipped, so rebuilding Blood or Bloodshot never requires these.
set -eu
source_dir="${1:?directory containing original WAVs}"
out=web/assets/audio
mkdir -p "$out"
encode() {
  ffmpeg -y -v error -i "$source_dir/$1.wav" -af "$2" -ar "$3" -ac "$4" -codec:a libmp3lame -b:a "$5" "$out/$1.mp3"
}
encode pulse 'atrim=end=1.81,volume=7dB,afade=t=out:st=1.51:d=0.28' 44100 2 144k
encode arc 'volume=4dB,afade=t=out:st=3.33:d=0.22' 44100 2 144k
encode surge 'volume=9dB,afade=t=out:st=3.9:d=0.28' 44100 2 144k
encode servo 'volume=4dB,afade=t=out:st=4.96:d=0.2' 32000 1 96k
encode bolt 'atrim=start=1.07:end=3.56,asetpts=PTS-STARTPTS,volume=4dB,afade=t=out:st=2.3:d=0.18' 44100 1 96k
encode boots 'volume=18dB' 32000 1 80k
encode theme 'afade=t=in:st=0:d=0.9,afade=t=out:st=42:d=3' 44100 2 152k
# Fold the tail into the head with an equal-power crossfade.
ffmpeg -y -v error -ss 2 -i "$source_dir/fjord.wav" -t 2 -i "$source_dir/fjord.wav" -filter_complex '[0:a][1:a]acrossfade=d=1:c1=qsin:c2=qsin,volume=37dB' -ar 32000 -ac 2 -codec:a libmp3lame -b:a 112k "$out/fjord.mp3"
