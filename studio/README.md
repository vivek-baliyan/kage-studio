# Studio

The content hub for my YouTube channels. The render engine is the rest of this repo (`src/`, `pipeline/`).

| Channel | Language | Status |
|---|---|---|
| [TheCodeShinobi](channels/thecodeshinobi/channel.md) | English | live |
| [Hindi scripture](channels/hindi-scripture/channel.md) (state folk-art styles, Kathputli first) | Hindi | pre-launch |

```bash
tools/stats.py                                   # stats for every live channel
tools/new-episode.sh thecodeshinobi agent-loop "How an agent loop works"
```

New channel: copy `channels/_template` to `channels/<id>`, then add it to `channels.json`.
