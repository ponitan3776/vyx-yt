import { peekController } from "./ytIframeControl.js";

/** PlayerHost 内の再生状態を、方式（動画要素 / YouTube埋め込み）を問わず取得する。取得できなければ null */
export function probePlayback(root = typeof document !== "undefined" ? document.querySelector(".vy-host") : null) {
  if (!root) return null;
  const video = root.querySelector("video");
  if (video && root.querySelector(".type2-controls")) {
    return { playing: !video.paused && !video.ended, time: video.currentTime };
  }
  const iframe = root.querySelector("iframe");
  const controller = iframe && peekController(iframe);
  if (controller && controller.state.ready) {
    return { playing: controller.isPlaying, time: controller.state.currentTime };
  }
  return null;
}
