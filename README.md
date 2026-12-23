# Tortoise Tales

**A Yoruba folktale that listens back.**

In Yoruba storytelling the listener is never silent. The teller calls *"Àló o!"*, the audience answers *"Àlọ̀!"*, and everyone sings the songs. Tortoise Tales brings that call-and-response to the screen. A storyteller by the fire tells *Ijapa and the Feast in the Sky*, the tale of why the tortoise's shell is cracked, and it uses live signals from the [Presage SmartSpectra SDK](https://docs.physiology.presagetech.com/) to notice its listener:

| Live signal (SmartSpectra) | What the story does |
| --- | --- |
| **TALKING** | Waits for you to answer the call out loud. During Ijapa's song the birds dance only while you sing. |
| **BLINKING** | Each blink makes a bird lend Ijapa one feather. He needs six to fly to the feast. |
| **Face presence** (validation status) | Look away and the tale waits for you, then picks up the line again when you return. |
| **PULSE_RATE** | As Ijapa falls from the sky, a talking drum plays at *your* heart rate. |
| **Breathing rate** | The fire's glow rises and falls with your breathing, and the narration slows down when you breathe slowly. |

The tale runs about four minutes, with narration by your computer's built-in voice. The fire sounds, drums and chimes are made in code, and every illustration is drawn on a canvas.

> Tortoise Tales is a story, not a health tool. It makes no medical claims, and readings are only used to shape the telling.

## Run it

Needs Windows 10/11 x64 (the SmartSpectra Node SDK also ships macOS and Linux runtimes), Node 20+, a webcam, and a Presage API key from <https://physiology.presagetech.com/>.

```bash
git clone https://github.com/Alafedoyinsola/tortoise-tales
cd tortoise-tales
npm install
cp .env.example .env      # then put your key after PRESAGE_API_KEY=
npm start
```

For the best readings, sit facing a light, with your face and upper chest in view, about an arm's length from the camera.

### What was tested, and on what

Built and tested on a 2012-era Windows laptop (Intel HD 4000 graphics, built-in webcam):

- **Working live:** talking, blinking and face presence. The whole story runs on these.
- **Built in but not demonstrated on this machine:** pulse and breathing. The SDK needs about 25+ frames per second and a full face-and-chest view; this webcam managed about 14 fps even in daylight, and the GPU has no Vulkan support for some of the SDK's models. When no pulse arrives, the drum says so on screen and keeps a steady beat instead of inventing one.

On a recent laptop or Mac with a 30 fps camera, pulse and breathing should come through with no code changes.

### Choosing a camera

- `CAMERA=<part of the name>` picks a camera the SDK can open directly, for example `CAMERA=logitech npm start`.
- `FFMPEG_CAMERA=<DirectShow name>` reads the camera through ffmpeg and pushes frames into the SDK (`useCustomInput` + `sendFrame`). This is for virtual cameras the SDK's own reader rejects, such as phone-as-webcam apps. It needs ffmpeg on PATH.

Other commands:

- `npm run probe`: prints the live signals for 60 s without the story, which is useful for checking your camera and lighting.
- `npm run sim`: runs the story with **simulated** signals for development (a red "SIMULATED" badge stays on screen). Keys: T talk, B blink, F face.

If the project lives in a very long folder path on Windows, `scripts/short-runtime.js` copies the SDK's native runtime to a short temp path so its DLLs can load.

## How it works

```
webcam ──► SmartSpectra SDK (Electron main process, lib/signals.js)
               │ metrics packets: pulse rate, breathing rate, blinking, talking, validation status
               ▼
           simple listener events: face / blink / talk / pulse / breath
               │ IPC (preload.js exposes only start, stop and onSignal)
               ▼
           story engine (src/app.js) ──► canvas scenes (scene.js), Web Audio (audio.js), speech
```

- `lib/signals.js` starts the SDK with the cardio, face and breathing metric bundles. (On the test laptop, trimming the list to only the signals used produced no face output, so it requests the full bundles.) It turns blink detections into single blink events (rising edge), turns the latest talking status into on/off events, and throttles pulse and breathing to about one update a second.
- `src/story.js` holds the tale as a list of beats: narrated lines, a *call*, *feathers*, a *song*, and the *drum* fall.
- `src/app.js` plays the beats. Waiting beats can always be passed with **Space** for listeners who can't speak or blink easily. If no pulse reading arrives, the drum says so on screen and keeps a steady beat; it never pretends.

## Consent and data handling

- The consent screen explains every signal before the camera turns on. Nothing starts until the listener presses the button.
- **Camera frames are processed on this computer by the SmartSpectra SDK.** The app never displays, records, saves or uploads video or images. There is no camera preview at all.
- **No readings are stored.** Pulse, breathing, blink and talk values live in memory only for the session, and the end screen shows a short summary that is gone when the app closes.
- **SDK network use:** the SmartSpectra SDK contacts Presage to validate the API key. The SDK's optional telemetry (session summaries) is **turned off** in this app (`enableTelemetry: false`).
- The camera is released when the story ends or the window closes.
- The API key stays in a local `.env` file that git ignores.

## License

MIT. The folktale is traditional Yoruba oral literature, retold here in new words.
