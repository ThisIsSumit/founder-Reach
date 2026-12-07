// Types for the vendored scroll engine (scrollcraft.js attaches window.ScrollCraft).
export {};

declare global {
  interface ScrollCraftInstance {
    destroy(): void;
    layout(): void;
  }
  interface Window {
    ScrollCraft?: {
      mount(root: Element | Document | string, opts?: { lerp?: number }): ScrollCraftInstance;
      instances: ScrollCraftInstance[];
    };
  }
}
