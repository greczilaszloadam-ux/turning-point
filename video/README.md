# Demo video

The demo video is rendered from a local build of the public demo, so it shows the app itself. It uses real public drafts from Leaguepedia (CC BY-SA 3.0) and fictional matches. It contains no GRID data, broadcast footage or music.

* [scenes.cjs](scenes.cjs): the narration of the ten scenes, and what happens on screen during each sentence.
* [render.cjs](render.cjs): plays each scene in Chromium and writes one clip.
* [build.sh](build.sh): joins the clips, with a voice recording if there is one.

You need `ffmpeg`. Run from the project root:

```bash
npm ci
npm run build:demo
npx vite preview --config web/vite.config.ts --outDir ../dist-demo --port 5210 --base /turning-point/   # keep it running
node video/render.cjs all
bash video/build.sh out/video/preview.mp4
```

Clips go to `out/video/`, which Git ignores. To fit a voice recording, pass scene lengths in seconds (`node video/render.cjs all durations.json`, for example `{"01": 17.5}`) and the folder with `01.wav` to `10.wav` as the second argument of `build.sh`. Voice recordings stay out of the repository.
