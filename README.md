# Personal Site

Static site for GitHub Pages. No build step.

## Structure

```
index.html   page layout and text
style.css    theme (Espionage Art Deco: charcoal, gold, cream)
data.js      project cards and itch.io list (edit content here)
sky.js       GeoWorld ManifoldSkybox ported to WebGL2 (hero)
shaderlab.js ShaderLab coursework shaders ported to WebGL2
main.js      card hand, detail dialog, modal-synthesis figure, audio
assets/      media (see below)
```

## Media

Drop files in with these names. Each slot tries `.mp4`, `.webp`, `.jpg`, `.png` in that order; missing files show a labeled placeholder.

| File | Used for | Notes |
|---|---|---|
| `assets/avatar.jpg` | About section | Portrait, 4:5 |
| `assets/resume.pdf` | Resume links | |
| `assets/projects/espionage.*` | Card + detail | Done (lobby UI art). Swap for a clip if you have one |
| `assets/projects/conciliation.*` | Card + detail | |
| `assets/projects/geo-world.*` | Card + detail | Done (Chapter 1 preview render) |
| `assets/projects/window-jam.*` | Card + detail | |
| `assets/projects/gmtk-jam.*` | Card + detail | |
| `assets/projects/witch-pinball.*` | Card + detail | |
| `assets/projects/drawing-music.*` | Card + detail | |
| `assets/projects/via-3dgs.*` | Card + detail | |

Compress clips before committing, for example:

```
ffmpeg -i in.mov -vf "scale=1280:-2,fps=30" -an -c:v libx264 -crf 26 -preset veryfast -movflags +faststart out.mp4
```

Already included: `assets/espionage/` (Espionage 5.0 art), `assets/shaderlab/` (WaterCave recording, GeoWorld render used as an image-effect source), `assets/transmutation/` (Transmutation captures).

## Deploy

1. Create a repo named `USERNAME.github.io`.
2. Push these files to `main`.
3. Settings → Pages → Source: Deploy from a branch → `main` / root.
4. Live at `https://USERNAME.github.io`.

## Local preview

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Opening `index.html` directly will not load ES modules or video textures.
