<template>
  <div
    class="custom-dropdown"
    role="button"
    tabindex="0"
    aria-haspopup="menu"
    :aria-expanded="isOpen ? 'true' : 'false'"
    @click="onToggle"
    @keydown.enter.prevent="onToggle"
    @keydown.space.prevent="onToggle"
    @keydown.esc="isOpen && onToggle()"
  >
    <span class="custom-dropdown-label">
      {{ labelText }}
      <AppIcon class="dropdown-ending" name="chevron-down" :size="16" />
    </span>

    <Transition name="vy-dd">
      <div v-if="isOpen" class="custom-dropdown-menu" role="menu">
        <button type="button" class="custom-dropdown-item" role="menuitem" @click.stop="select('1')">通常</button>
        <button type="button" class="custom-dropdown-item is-warn" role="menuitem" @click.stop="select('2')">再生できない場合こちら</button>
      </div>
    </Transition>
  </div>
</template>

<script>
import AppIcon from "@/components/common/AppIcon.vue";

export default {
  components: { AppIcon },
  name: "StreamTypeDropdown",
  props: {
    resolvedStreamType: { type: String, default: "" },
    isOpen: { type: Boolean, default: false },
  },
  emits: ["toggle", "select"],
  computed: {
    labelText() {
      if (!this.resolvedStreamType) return "再生出来ない場合";
      if (this.resolvedStreamType === "1") return "ブロックされた場合はこちら";
      if (this.resolvedStreamType === "2") return "再生モード：タイプ２";
      return "再生出来ない場合";
    },
  },
  methods: {
    onToggle() {
      this.$emit("toggle");
    },
    select(val) {
      this.$emit("select", val);
    },
  },
};
</script>

<style scoped>
.dropdown-ending {
  margin-left: 0.5rem;
  vertical-align: -0.2em;
  transition: rotate var(--vy-dur-2, 200ms) var(--vy-ease-out, ease-out);
}
.custom-dropdown[aria-expanded="true"] .dropdown-ending { rotate: 180deg; }

.custom-dropdown {
  position: relative;
  background: var(--bg-secondary);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  user-select: none;
  width: max-content;
  font-size: 0.9rem;
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  transition: background-color 0.3s ease, border-color 0.3s ease;
}

.custom-dropdown-label { white-space: nowrap; }

.custom-dropdown-menu {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 0.25rem;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  z-index: 1000;
  min-width: 100%;
  white-space: nowrap;
  max-width: max-content;
  transition: background-color 0.3s ease, border-color 0.3s ease;
}

.custom-dropdown-item {
  display: block;
  width: 100%;
  min-height: 44px;
  padding: 0.5rem 1rem;
  border: 0;
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
  color: var(--text-primary);
}
.custom-dropdown-item.is-warn { color: red; }
.custom-dropdown-menu { transform-origin: top left; overflow: hidden; }
.vy-dd-enter-active, .vy-dd-leave-active { transition: opacity var(--vy-dur-2, 200ms) var(--vy-ease-out, ease-out), transform var(--vy-dur-2, 200ms) var(--vy-ease-out, ease-out); }
.vy-dd-enter-from, .vy-dd-leave-to { opacity: 0; transform: translateY(-6px) scale(0.97); }

.custom-dropdown-item:hover { background-color: var(--hover-bg); }
</style>
