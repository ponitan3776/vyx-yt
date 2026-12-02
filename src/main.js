import { createApp } from "vue";
import App from "./App.vue";
import router from "./router/index.js";
import "./styles/global.css";
import "./styles/vytube-theme.css";
import "./styles/vytube-ui.css";
import "./styles/vytube-tablet.css";
import "./styles/vytube-layout.css";
import "./styles/vytube-motion.css";
import { applyPrefs, getPrefs } from "./services/storage/uiPrefs.js";

if (typeof console !== 'undefined') {
	['log', 'warn', 'error', 'info', 'debug'].forEach((m) => {
		try {
			console[m] = () => {};
		} catch (e) {}
	});
}

// 表示設定は、描画前に <html> へ反映して初回のちらつきを防ぐ
applyPrefs(getPrefs());
try {
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => applyPrefs(getPrefs()));
} catch {}

createApp(App).use(router).mount("#app");
