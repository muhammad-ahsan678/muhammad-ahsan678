# Profile cards

The profile README and animated SVG cards are generated from `profile/config.json`. Edit that file to change profile text, stack items, projects, links, or the photo URL.

## Local generation

```bash
npm ci
npm run fetch
npm run render
```

Set `GITHUB_TOKEN` before `npm run fetch` to fetch public profile data through GitHub's GraphQL API. Without a token, the fetcher skips successfully; the renderer then shows clearly labeled sample data for the cards that need GitHub statistics.

To preview the generated cards locally:

```bash
python3 -m http.server 4173
```

Open [http://localhost:4173/profile/preview.html](http://localhost:4173/profile/preview.html). The preview presents both color themes at README width.

## Automation

`.github/workflows/profile-cards.yml` runs daily, on manual dispatch, and when profile source files change (excluding generated cards). It uses the built-in `GITHUB_TOKEN` with `contents: write` and commits generated output only when it changes.
