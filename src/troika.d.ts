// Minimal types for the troika-three-text API used directly (preloadFont); the package ships none.
declare module "troika-three-text" {
  export function preloadFont(options: { font?: string; characters?: string }, callback: () => void): void;
}
