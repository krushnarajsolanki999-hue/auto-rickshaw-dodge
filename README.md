# Auto Rickshaw Dodge

[Live Demo](https://krushnarajsolanki999-hue.github.io/auto-rickshaw-dodge/)

Drive a yellow-green auto-rickshaw down a neon Indian night highway. Dodge buses, barricades and potholes as traffic speeds up. Every obstacle row leaves at least one lane open.

## Play

- Steer one lane with **Left / Right**, **A / D**, a horizontal swipe, or a tap on either side of the road. The on-screen arrows work too.
- Earn **₹25** per coin and **₹15** per near miss. The fare meter also rises as you drive.
- Grab chai for a five-second speed and fare boost and a shield that absorbs one hit.
- Press **P** or **Esc** to pause, **R** to restart, and **H** to honk. Use **Sound on/off** to mute or unmute.
- Your best fare is saved in this browser when you finish or pause a ride.

## Run locally

Open `index.html` in a modern browser. There is no build step and no external asset or dependency. All artwork is drawn in HTML Canvas, and horn, coin and crash effects are synthesized with the Web Audio API.

Run the game logic checks with `node --test engine.test.js`.

## License

[MIT](LICENSE) © 2026 Krushnaraj Solanki.
