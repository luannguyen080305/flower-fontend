import { useEffect, useState } from 'react';

const logoCache = {};

function extractTransparentLogo(src, light = false) {
  const cacheKey = `${src}_${light ? 'light' : 'dark'}`;
  if (logoCache[cacheKey]) return Promise.resolve(logoCache[cacheKey]);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Lấy mẫu màu nền từ góc trên bên trái ảnh
        const bgR = data[0];
        const bgG = data[1];
        const bgB = data[2];

        const minThreshold = 24; // Ngưỡng loại bỏ hoàn toàn nền giấy & vân giấy
        const maxThreshold = 72; // Ngưỡng giữ trọn nét chữ mảnh chống răng cưa

        let minX = canvas.width;
        let minY = canvas.height;
        let maxX = 0;
        let maxY = 0;

        for (let y = 0; y < canvas.height; y++) {
          for (let x = 0; x < canvas.width; x++) {
            const i = (y * canvas.width + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            const dist = Math.hypot(r - bgR, g - bgG, b - bgB);

            if (dist <= minThreshold) {
              data[i + 3] = 0; // Trong suốt 100%
            } else {
              const alphaRatio = Math.min(1, (dist - minThreshold) / (maxThreshold - minThreshold));
              data[i + 3] = Math.round(alphaRatio * 255);

              if (light) {
                // Chuyển nét logo sang màu kem #F5EFE3 trên nền Footer tối
                data[i] = 245;
                data[i + 1] = 239;
                data[i + 2] = 227;
              } else {
                // Khử viền sáng ở mép chữ và giữ sắc xanh olive #555638 tự nhiên
                data[i] = Math.max(0, Math.min(255, Math.round((r - bgR * (1 - alphaRatio)) / alphaRatio)));
                data[i + 1] = Math.max(0, Math.min(255, Math.round((g - bgG * (1 - alphaRatio)) / alphaRatio)));
                data[i + 2] = Math.max(0, Math.min(255, Math.round((b - bgB * (1 - alphaRatio)) / alphaRatio)));
              }

              if (alphaRatio > 0.15) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        // Tự động cắt gọn phần lề thừa xung quanh logo
        if (maxX > minX && maxY > minY) {
          const pad = 6;
          const cropX = Math.max(0, minX - pad);
          const cropY = Math.max(0, minY - pad);
          const cropW = Math.min(canvas.width - cropX, maxX - minX + pad * 2);
          const cropH = Math.min(canvas.height - cropY, maxY - minY + pad * 2);

          const trimmed = document.createElement('canvas');
          trimmed.width = cropW;
          trimmed.height = cropH;
          trimmed.getContext('2d').drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

          const resultUrl = trimmed.toDataURL('image/png');
          logoCache[cacheKey] = resultUrl;
          resolve(resultUrl);
          return;
        }

        const fallbackUrl = canvas.toDataURL('image/png');
        logoCache[cacheKey] = fallbackUrl;
        resolve(fallbackUrl);
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
  });
}

export default function BrandLogo({ className = 'h-16 w-auto', light = false }) {
  const [cleanSrc, setCleanSrc] = useState(null);

  useEffect(() => {
    let active = true;
    extractTransparentLogo('/images/logo.jpg', light).then((url) => {
      if (active && url) setCleanSrc(url);
    });
    return () => {
      active = false;
    };
  }, [light]);

  if (cleanSrc) {
    return (
      <img
        src={cleanSrc}
        alt="Do Florist"
        className={`object-contain select-none ${className}`}
      />
    );
  }

  // Fallback CSS tức thì trong lúc đang xử lý ảnh
  return (
    <img
      src="/images/logo.jpg"
      alt="Do Florist"
      className={`object-contain select-none ${
        light
          ? 'invert contrast-[1.6] brightness-[1.2] mix-blend-screen'
          : 'brightness-[1.18] contrast-[1.45] mix-blend-multiply'
      } ${className}`}
    />
  );
}