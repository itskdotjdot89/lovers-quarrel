/** Shared animated backdrop used behind every screen. */
const AppBackground = () => (
  <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-background" aria-hidden="true">
    <div className="app-blob bg-crimson-vivid/20 w-[70vw] h-[70vw] max-w-[520px] max-h-[520px] -top-[12%] -left-[18%]" />
    <div className="app-blob bg-purple/15 w-[60vw] h-[60vw] max-w-[440px] max-h-[440px] top-[38%] -right-[20%]" style={{ animationDelay: '-7s' }} />
    <div className="app-blob bg-crimson-deep/25 w-[80vw] h-[80vw] max-w-[560px] max-h-[560px] -bottom-[22%] left-[5%]" style={{ animationDelay: '-13s' }} />
    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/30 to-background/80" />
  </div>
);

export default AppBackground;
