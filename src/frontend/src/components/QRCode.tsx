import { useEffect, useRef } from "react";

declare global {
  interface Window {
    QRCode: any;
  }
}

interface QRCodeProps {
  value: string;
  size?: number;
  className?: string;
}

export default function QRCode({ value, size = 128, className }: QRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const draw = () => {
      if (!canvasRef.current) return;
      // Use qrcode-generator via CDN if available, otherwise draw a placeholder
      if (typeof window !== "undefined" && window.QRCode) {
        try {
          const qr = window.QRCode(0, "M");
          qr.addData(value);
          qr.make();
          const canvas = canvasRef.current;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          const moduleCount = qr.getModuleCount();
          const cellSize = size / moduleCount;
          canvas.width = size;
          canvas.height = size;
          ctx.fillStyle = "#0a0a0a";
          ctx.fillRect(0, 0, size, size);
          ctx.fillStyle = "#00e5ff";
          for (let row = 0; row < moduleCount; row++) {
            for (let col = 0; col < moduleCount; col++) {
              if (qr.isDark(row, col)) {
                ctx.fillRect(
                  col * cellSize,
                  row * cellSize,
                  cellSize,
                  cellSize,
                );
              }
            }
          }
          return;
        } catch {
          // fall through to placeholder
        }
      }
      // Fallback: draw a styled placeholder
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      canvas.width = size;
      canvas.height = size;
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, size - 8, size - 8);
      ctx.fillStyle = "#00e5ff";
      ctx.font = `${Math.floor(size / 10)}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText("QR", size / 2, size / 2 + size / 20);
    };

    draw();
  }, [value, size]);

  return (
    <canvas ref={canvasRef} width={size} height={size} className={className} />
  );
}
