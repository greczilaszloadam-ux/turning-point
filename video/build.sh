#!/bin/bash
# Joins the scenes. build.sh <out.mp4> [dir with NN.wav voice files]
OUT=${OUT:-out/video}; : > $OUT/all.txt
for f in $OUT/??.mp4; do n=$(basename $f .mp4)
 if [ -n "$2" ]; then ffmpeg -y -v error -i $f -i "$2/$n.wav" -filter_complex "[1:a]aresample=48000,adelay=300:all=1,loudnorm=I=-16:TP=-1.5,apad[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -ar 48000 -ac 2 -shortest $OUT/v_$n.mp4
 else cp $f $OUT/v_$n.mp4; fi; echo "file 'v_$n.mp4'" >> $OUT/all.txt; done
ffmpeg -y -v error -f concat -safe 0 -i $OUT/all.txt -c copy -movflags +faststart "$1"; ffprobe -v error -show_entries format=duration:stream=codec_type,width,height -of csv "$1"
