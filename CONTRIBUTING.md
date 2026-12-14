# Contributing

Thanks for helping. Each collection is one JSON file in `collections/`, and the README files are generated from those files.

## Add a video

1. Find the collection file, for example `collections/gpt-6.3-astra.json`.
2. Add an entry to `videos`:

```json
{
  "slug": "handle-123456",
  "url": "https://x.com/handle/status/1234567890123456",
  "handle": "handle",
  "name": "Display Name",
  "created": "2026-12-12T08:00:00Z",
  "seconds": 42,
  "poster": "https://pbs.twimg.com/...",
  "likes": 0,
  "category": "game",
  "title": { "en": "Short title in English", "zh": "简短的中文标题" },
  "prompt": false
}
```

   - `slug` is the handle in lower case (underscores become hyphens), then a hyphen and the last six digits of the post id.
   - `category` is one of `launch`, `game`, `3d`, `motion`, `explainer`, `comparison`.
   - Set `prompt` to `true` only when the creator shared the prompt in the post or thread.
3. Run `node scripts/build-readme.mjs` and commit the JSON file and both README files together.

## What belongs here

- The original post by the person who made the video, not a repost or a compilation.
- Made with the collection's model, and posted after the model was released.
- Link to X only. Do not upload video files to this repository.

## Remove or change a video

If you made a video in this list and want it removed or credited differently, open an issue. We will change it.
