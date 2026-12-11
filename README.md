# Fantasy Veil — The Game

**Version 0.30 — The Realm Reawakened**

Fantasy Veil is a full-screen, landscape-first fantasy tower-defense experience for modern mobile and desktop browsers. The game is built with the browser's native Canvas API, so it does not wait for an external game-engine CDN to load.

## Play

Open the GitHub Pages website: https://belochatgpt-oss.github.io/Fantasy-Veil-Game/

On Android, choose **Begin New Expedition**. The game requests fullscreen and landscape orientation after that tap. For a more app-like experience, install/add the website to the home screen; its web app manifest requests a fullscreen landscape display.

## Version 0.30 features

- Full-screen title menu, pause screen, results screen, field codex, settings, how-to-play guide, and credits.
- Landscape-first battlefield with a rotate-device prompt and a continue-anyway option when the browser cannot lock orientation.
- Verdant, Sunwell, and Aether guardian wards with three upgrade levels.
- Touch placement on glimmering build stones, wave-based defense, Essence rewards, and Heartroot health.
- Rift Guardian boss every fifth wave.
- Canvas-drawn forest environment, textured ancient road, ruins, Heartroot glow, projectile effects, and particle bursts.
- Local continue save, pause/resume, 2× speed, fullscreen request, optional sound, and particle settings.
- Service worker app-shell caching and installable web app manifest.

## Development

- Native HTML, CSS, JavaScript, and Canvas 2D.
- No framework CDN, external font dependency, build step, or server runtime required.
- GitHub Pages deployment through `.github/workflows/deploy.yml`.

## Notes

Fullscreen and orientation-lock behavior are controlled by the browser and operating system. On Android Chrome, the fullscreen request is made from the user's Start action. Installing the site to the home screen provides the most app-like launch experience. Offline caching takes effect after the first successful online visit.
