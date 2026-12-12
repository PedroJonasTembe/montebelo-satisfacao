/** Logótipo vectorial do Montebelo Indy, pintado com qualquer cor (máscara CSS). */
export function Logo({ className = "h-8", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <span
      role="img"
      aria-label="Montebelo Indy Maputo Congress Hotel"
      className={`inline-block aspect-[6.746/1] ${className}`}
      style={{
        backgroundColor: color,
        WebkitMaskImage: "url(/logo.svg)",
        maskImage: "url(/logo.svg)",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskSize: "contain",
        maskSize: "contain",
      }}
    />
  );
}

/** Só o símbolo (círculo com colunas). */
export function LogoMark({ className = "h-8", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block aspect-square ${className}`}
      style={{
        backgroundColor: color,
        WebkitMaskImage: "url(/logo-mark.svg)",
        maskImage: "url(/logo-mark.svg)",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskSize: "contain",
        maskSize: "contain",
      }}
    />
  );
}
