Build a polished, professional UI motion piece.

Subject: three notification cards for a made-up developer tool called "Kage CI" slide in one after another and stack: "Build passed", "PR #128 approved", "Deployed to production". Then the stack settles.

Deliver:
- Either index.html in this folder that plays the piece in a 1080×1080 square, starting automatically on page load,
  or a video you render yourself, saved as out.mp4 in this folder (1080×1080). If out.mp4 exists, that is what I use.
- Total length 6 seconds, then it holds the last frame.
- You may load libraries only from cdnjs.cloudflare.com or cdn.jsdelivr.net. No other network requests, no images from the web, no logos.

You have a shell (sandboxed: writes stay in this folder, network only to the npm registry and the two CDNs). To see your work, you can record index.html with:
  node /Users/zeus/Desktop/Projects/kage-studio/engine/bin/capture-html.mjs index.html preview.mp4 --secs <seconds>
then pull frames from it with ffmpeg and look at them.
Write files only in this folder. Do not ask me questions: make your own choices and finish.
