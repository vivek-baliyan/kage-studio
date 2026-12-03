Make a polished, professional launch film.

Subject: an 8-second launch film for a made-up command-line tool called "branchsweep" that finds and deletes stale git branches. Show what it does and end on its name and the install line `npm i -g branchsweep`.

Deliver:
- Either index.html in this folder that plays the piece in a 1080×1080 square, starting automatically on page load,
  or a video you render yourself, saved as out.mp4 in this folder (1080×1080). If out.mp4 exists, that is what I use.
- Total length 8 seconds, then it holds the last frame.
- You may load libraries only from cdnjs.cloudflare.com or cdn.jsdelivr.net. No other network requests, no images from the web, no logos.

You have a shell (sandboxed: writes stay in this folder, network only to the npm registry and the two CDNs). To see your work, you can record index.html with:
  node /Users/zeus/Desktop/Projects/kage-studio/engine/bin/capture-html.mjs index.html preview.mp4 --secs <seconds>
then pull frames from it with ffmpeg and look at them.
Write files only in this folder. Do not ask me questions: make your own choices and finish.
