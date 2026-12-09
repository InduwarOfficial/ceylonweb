// Browser helpers for profile pictures: read a file, square it, compress it.
// Everything happens on the visitor's device — the photo is only ever sent to
// our own API as a small JPEG data URL.

export function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a picture (JPG, PNG or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that picture.'));
    reader.readAsDataURL(file);
  });
}

export function squareImage(dataUrl, size = 256, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      const side = Math.min(img.width, img.height);
      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size
      );
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('That file is not a readable picture.'));
    img.src = dataUrl;
  });
}

// file -> small square JPEG data URL
export async function profilePhoto(file, size = 256) {
  const raw = await readImageFile(file);
  let out = await squareImage(raw, size, 0.85);
  if (out.length > 300000) out = await squareImage(raw, size, 0.65);
  return out;
}

// file -> wide logo image (keeps its own aspect ratio, max `maxWidth` px)
export function fitImage(dataUrl, maxWidth = 640, quality = 0.9) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('That file is not a readable picture.'));
    img.src = dataUrl;
  });
}

// file -> transparent-friendly background logo, kept small enough to store inline
export async function backgroundLogo(file) {
  const raw = await readImageFile(file);
  let out = await fitImage(raw, 640, 0.9);
  return out;
}

// file -> a photo for an event gallery: keeps its own aspect ratio, shrinks to
// at most `maxSide` px on the long edge and retries smaller until the data URL
// fits comfortably inside a serverless request body.
export function photoForUpload(file, maxSide = 1600, quality = 0.8) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a picture (JPG, PNG or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const draw = (side, q) => {
          const scale = Math.min(1, side / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          return canvas.toDataURL('image/jpeg', q);
        };
        let out = draw(maxSide, quality);
        const steps = [
          [1400, 0.78],
          [1200, 0.72],
          [1000, 0.65],
          [860, 0.6],
        ];
        for (const [side, q] of steps) {
          if (out.length <= 850000) break;
          out = draw(side, q);
        }
        if (out.length > 900000) {
          reject(new Error('That picture stays too large — try a smaller one.'));
          return;
        }
        resolve(out);
      };
      img.onerror = () => reject(new Error('That file is not a readable picture.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read that picture.'));
    reader.readAsDataURL(file);
  });
}
