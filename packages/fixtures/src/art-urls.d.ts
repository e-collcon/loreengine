/** Vite resolves URLs in the player build. Keep the fixtures package DOM-free. */
declare module '*.png?url' {
  const url: string;
  export default url;
}
declare module '*.svg?url' {
  const url: string;
  export default url;
}
