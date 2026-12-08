/* What the hero sound button shows, and what a tap does. Loaded before
   main.js, and required by the tests. The video starts muted by itself.
   A tap turns the sound on from the start, so the name is not missed.
   The next tap turns it off. Playback stays in main.js so the first
   unmute and play() call happen inside the visitor's tap. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SANTA_HERO_SOUND = api;
})(typeof window === "undefined" ? null : window, function () {
  function soundView(state) {
    const paused = !!(state && state.paused);
    const muted = !state || state.muted !== false;
    if (paused) {
      return { text: "Tap to play with sound", aria: "Play the video with sound", pressed: false, on: false };
    }
    if (muted) {
      if (state && state.loud) {
        return { text: "🔊 Hear Santa say a name", aria: "Hear Santa say a name", pressed: false, on: false };
      }
      return { text: "Tap for sound", aria: "Turn the sound on", pressed: false, on: false };
    }
    return { text: "Sound on", aria: "Turn the sound off", pressed: true, on: true };
  }

  function soundTap(state) {
    const paused = !!(state && state.paused);
    const muted = !state || state.muted !== false;
    if (!paused && !muted) return { muted: true, restart: false, play: false };
    return { muted: false, restart: true, play: true };
  }

  return { soundView, soundTap };
});
