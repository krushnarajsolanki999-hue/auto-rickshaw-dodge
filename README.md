# Auto Rickshaw Dodge

[Live Demo](https://krushnarajsolanki999-hue.github.io/auto-rickshaw-dodge/)

Drive a yellow-green auto-rickshaw through Mumbai, the Konkan coast and the Ghats. The scenery changes every 500 m. Dodge buses, barricades and potholes as traffic speeds up. Every obstacle row leaves at least one lane open.

## Play

- Steer one lane with **Left / Right**, **A / D**, a horizontal swipe, or a tap on either side of the road. The on-screen arrows work too.
- Earn **₹25** per coin and **₹15** per near miss. Pass close to traffic on consecutive rows to build your streak. The receipt breaks down your total fare and shows your longest streak.
- Grab chai for a five-second speed and fare boost and a shield that absorbs one hit.
- Press **P** or **Esc** to pause, **R** to restart, and **H** to honk. Use **Sound on/off** to mute or unmute.
- Your best fare is saved in this browser when you finish or pause a ride.

## Run locally

Open `index.html` in a modern browser. All artwork is drawn locally with Canvas 2D. WebGL2 handles color and the death-camera fade when available. Append `?renderer=2d` to the URL to force the Canvas-only path. No build step, downloads or external dependencies are required.

The Web Audio API synthesizes the engine and effects after you start. Pausing or switching tabs suspends playback. The system reduced-motion setting disables camera movement, vibration, particles, flashes and receipt animation.

Run the game logic checks with `node --test engine.test.js`.

## License

[MIT](LICENSE) © 2026 Krushnaraj Solanki.
