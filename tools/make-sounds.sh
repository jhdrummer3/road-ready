#!/usr/bin/env bash
# Make all of Road Ready's sound files with sox.
# Every sound is made from scratch here, so they are ours and free to share
# (CC0). Run from anywhere: tools/make-sounds.sh
# Loops (engine, road, rumble) use frequencies that fit their length
# exactly, so they repeat without a click.
set -euo pipefail
cd "$(dirname "$0")/../web/sounds"
R="-r 22050 -c 1 -b 16"
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT

mk() { sox -n $R "$@"; }

# Engine loops: 1 second, played faster or slower as the speed changes.
mk engine_car.wav synth 1 sawtooth 38 sawtooth 76 brownnoise remix - \
  tremolo 25 55 gain -8 lowpass 700 norm -4
mk engine_sport.wav synth 1 sawtooth 46 square 92 brownnoise remix - \
  tremolo 31 65 gain -8 lowpass 1100 overdrive 6 norm -4
mk engine_truck.wav synth 1 sawtooth 27 square 54 pinknoise remix - \
  tremolo 14 85 gain -8 lowpass 450 overdrive 8 norm -4

# Road and tyre noise, and the rumble strip at the edge of the road.
mk road.wav synth 2 pinknoise gain -8 lowpass 900 gain -8 highpass 60 norm -6
mk rumble.wav synth 1 brownnoise tremolo 16 100 gain -8 lowpass 260 norm -3

# Engine start: the starter cranks, then the engine catches and settles.
mk "$T/crank.wav" synth 0.9 sawtooth 110 brownnoise remix - tremolo 9 90 gain -8 lowpass 900
mk "$T/catch.wav" synth 0.9 sawtooth 30-80 sawtooth 60-160 brownnoise remix - gain -8 lowpass 900 fade t 0 0.9 0.3
mk "$T/settle.wav" synth 0.4 sawtooth 38 sawtooth 76 brownnoise remix - tremolo 25 55 gain -8 lowpass 700 fade t 0.05 0.4 0.1
sox "$T/crank.wav" "$T/catch.wav" "$T/settle.wav" engine_start_car.wav norm -3

mk "$T/tcrank.wav" synth 1.4 sawtooth 70 brownnoise remix - tremolo 6 95 gain -8 lowpass 600
mk "$T/tcatch.wav" synth 1.0 sawtooth 22-45 square 44-90 pinknoise remix - gain -8 lowpass 500 overdrive 8 fade t 0 1.0 0.3
mk "$T/tsettle.wav" synth 0.5 sawtooth 27 square 54 pinknoise remix - tremolo 14 85 gain -8 lowpass 450 fade t 0.05 0.5 0.1
sox "$T/tcrank.wav" "$T/tcatch.wav" "$T/tsettle.wav" engine_start_truck.wav norm -3

# Engine off: the idle winds down.
mk engine_stop.wav synth 1.2 sawtooth 38-10 brownnoise remix - gain -8 lowpass 600 fade t 0 1.2 1.1 norm -4

# Doors and seat belt.
mk "$T/latch.wav" synth 0.03 whitenoise gain -8 highpass 1500
mk "$T/creak.wav" synth 0.35 sine 320-520 tremolo 30 60 fade t 0.02 0.35 0.15
sox "$T/latch.wav" "$T/creak.wav" door_open.wav norm -6
mk "$T/thump.wav" synth 0.18 sine 70 brownnoise remix - gain -8 lowpass 400 fade t 0 0.18 0.15
sox "$T/latch.wav" "$T/thump.wav" door_close.wav norm -3
mk "$T/c1.wav" synth 0.012 whitenoise gain -8 highpass 2500
mk "$T/gap.wav" trim 0 0.07
sox "$T/c1.wav" "$T/gap.wav" "$T/c1.wav" belt.wav norm -6
mk belt_chime.wav synth 0.35 sine 740 fade t 0 0.35 0.3 pad 0 0.25 repeat 2 norm -8

# Horns.
mk horn_car.wav synth 0.6 square 415 square 523 remix - gain -8 lowpass 2500 fade t 0.01 0.6 0.05 norm -6
mk horn_truck.wav synth 1.1 sawtooth 220 sawtooth 277 sawtooth 330 remix - gain -8 lowpass 1800 fade t 0.04 1.1 0.15 norm -5

# Turn signal: tick and tock, played in turn every 0.4 seconds.
mk tick.wav synth 0.02 whitenoise gain -8 highpass 3000 fade t 0 0.02 0.015 norm -10
mk tock.wav synth 0.02 whitenoise gain -8 bandpass 1200 400 fade t 0 0.02 0.015 norm -10

# Brakes and gears.
mk air_brake.wav synth 0.8 whitenoise gain -8 highpass 2500 fade t 0.01 0.8 0.6 norm -6
mk brake_squeal.wav synth 0.6 sine 2900 sine 3100 remix - tremolo 7 40 fade t 0.05 0.6 0.3 norm -14
mk shift.wav synth 0.12 sine 90 brownnoise remix - gain -8 lowpass 500 fade t 0 0.12 0.1 norm -5

# Crash.
mk crash.wav synth 1.0 whitenoise brownnoise remix - overdrive 20 gain -8 lowpass 3000 fade t 0 1.0 0.9 norm -2

# Game sounds.
mk click.wav synth 0.03 sine 1200 fade t 0 0.03 0.02 norm -12
mk warn.wav synth 0.12 square 880 pad 0 0.08 repeat 1 gain -8 lowpass 3000 norm -8
mk "$T/n1.wav" synth 0.14 sine 523 fade t 0 0.14 0.05
mk "$T/n2.wav" synth 0.14 sine 659 fade t 0 0.14 0.05
mk "$T/n3.wav" synth 0.35 sine 784 fade t 0 0.35 0.3
sox "$T/n1.wav" "$T/n2.wav" "$T/n3.wav" success.wav norm -6
mk "$T/f1.wav" synth 0.25 sawtooth 196 gain -8 lowpass 1200 fade t 0 0.25 0.05
mk "$T/f2.wav" synth 0.5 sawtooth 147 gain -8 lowpass 1200 fade t 0 0.5 0.4
sox "$T/f1.wav" "$T/f2.wav" fail.wav norm -8
mk "$T/a1.wav" synth 0.1 sine 523 fade t 0 0.1 0.03
mk "$T/a2.wav" synth 0.1 sine 659 fade t 0 0.1 0.03
mk "$T/a3.wav" synth 0.1 sine 784 fade t 0 0.1 0.03
mk "$T/a4.wav" synth 0.9 sine 1047 sine 784 sine 523 remix - fade t 0 0.9 0.8
sox "$T/a1.wav" "$T/a2.wav" "$T/a3.wav" "$T/a4.wav" achievement.wav gain -6 reverb 40 norm -5
mk "$T/drawer.wav" synth 0.12 brownnoise gain -8 lowpass 800 fade t 0 0.12 0.08
mk "$T/bell.wav" synth 0.7 sine 2093 sine 2637 remix - fade t 0 0.7 0.65
sox "$T/drawer.wav" "$T/bell.wav" cash.wav norm -6

echo "Made $(ls *.wav | wc -l) sounds:"
du -ch *.wav | tail -n 1
