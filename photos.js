// Shows watch photos on the dark pages. A watch on white (or on nothing) is cut out;
// a photo with its own setting fills the frame. Without a photo, a drawing stands in.

const SIZE = 900; // longest side of a cut-out, in pixels
const ready = new Map(); // photo address -> { kind: "cut" | "scene", src }, or null if it can't be shown
const loading = new Map();

// Earlier versions saved photos in a form that can't be cut out, so drop those copies once.
const freshCache = localStorage.getItem("grail_photos_readable") ? Promise.resolve()
  : Promise.resolve(window.caches?.delete("grail-photos")).catch(() => {}).then(() => localStorage.setItem("grail_photos_readable", "1"));

const DRAWING = `<svg class="drawing" viewBox="0 0 200 250" aria-hidden="true">
  <path d="M72 4h56l4 62H68zM68 184h64l-4 62H72zM78 8l-3 54M122 8l3 54M75 188l3 54M125 188l-3 54"/>
  <rect x="166" y="117" width="10" height="16" rx="2"/><circle cx="100" cy="125" r="67"/><circle cx="100" cy="125" r="57"/>
  ${Array.from({ length: 12 }, (_, i) => `<path d="M100 74v${i % 3 ? 7 : 12}" transform="rotate(${i * 30} 100 125)"/>`).join("")}
  <path d="M100 125L74 109M100 125l33-31" stroke-width="3"/><circle cx="100" cy="125" r="3"/></svg>`;

const observer = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
  if (!isIntersecting) return;
  observer.unobserve(target);
  const url = target.dataset.photo;
  if (!loading.has(url)) loading.set(url, prepare(url).finally(() => loading.delete(url)));
  loading.get(url).then(photo => fill(target, photo));
}), { rootMargin: "600px" });

// Fills every element that has a data-photo attribute, once it is close to the visible part of the page.
export function showPhotos(root) {
  root.querySelectorAll("[data-photo]").forEach(frame => {
    const url = frame.dataset.photo;
    if (!url) fill(frame, null);
    else if (ready.has(url)) fill(frame, ready.get(url));
    else observer.observe(frame);
  });
}

function fill(frame, photo) {
  frame.querySelector("img, svg")?.remove();
  if (!photo) return frame.insertAdjacentHTML("afterbegin", DRAWING);
  const img = document.createElement("img");
  img.className = photo.kind;
  img.alt = ""; // the name is next to it
  img.referrerPolicy = "no-referrer";
  img.src = photo.src;
  frame.prepend(img);
}

async function prepare(url) {
  let photo = null;
  await freshCache;
  try {
    photo = await cutOut(await load(url, true), url);
  } catch {
    // The shop doesn't let other pages read its photo, so show it as it is. A JPEG always has a background.
    try {
      await load(url);
      photo = { kind: /\.jpe?g($|[?/])/i.test(url) ? "scene" : "cut", src: url };
    } catch {
      window.caches?.open("grail-photos").then(cache => cache.delete(url)).catch(() => {});
      if (!navigator.onLine) return null; // try again on the next change
    }
  }
  ready.set(url, photo);
  return photo;
}

function load(url, readable = false) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (readable) img.crossOrigin = "anonymous";
    img.referrerPolicy = "no-referrer";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

// Marks every pixel that can be reached from the start pixels through pixels that pass the test.
function flood(starts, width, height, test) {
  const seen = new Uint8Array(width * height);
  const todo = [];
  const visit = p => {
    if (!seen[p] && test(p)) {
      seen[p] = 1;
      todo.push(p);
    }
  };
  starts.forEach(visit);
  while (todo.length) {
    const p = todo.pop();
    const x = p % width;
    if (x) visit(p - 1);
    if (x < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p < width * (height - 1)) visit(p + width);
  }
  return seen;
}

async function cutOut(img, url) {
  const scale = Math.min(1, SIZE / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.round(img.naturalWidth * scale);
  const height = Math.round(img.naturalHeight * scale);
  const total = width * height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(img, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height); // throws if the photo may not be read
  const data = pixels.data;
  const alpha = p => data[p * 4 + 3];
  const darkest = p => Math.min(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]);

  const edge = [];
  for (let x = 0; x < width; x++) edge.push(x, total - width + x);
  for (let y = 0; y < height; y++) edge.push(y * width, y * width + width - 1);
  const isClear = edge.filter(p => alpha(p) < 20).length > edge.length * 0.5;
  const isWhite = edge.filter(p => alpha(p) > 235 && darkest(p) > 238).length > edge.length * 0.85;
  if (!isClear && !isWhite) return { kind: "scene", src: url };

  if (!isClear) {
    const outside = flood(edge, width, height, p => darkest(p) > 240);
    for (let p = 0; p < total; p++) {
      if (outside[p]) {
        data[p * 4 + 3] = 0;
        continue;
      }
      // Pixels on the rim are part white themselves: take the white out, or a pale outline stays.
      const x = p % width;
      const onRim = (x > 0 && outside[p - 1]) || (x > 1 && outside[p - 2])
        || (x < width - 1 && outside[p + 1]) || (x < width - 2 && outside[p + 2])
        || outside[p - width] || outside[p + width] || outside[p - 2 * width] || outside[p + 2 * width];
      if (!onRim) continue;
      const share = Math.min(1, Math.max(0, (250 - darkest(p)) / 90));
      data[p * 4 + 3] = 255 * share;
      if (share) for (let c = p * 4; c < p * 4 + 3; c++) data[c] = Math.max(0, (data[c] - 250 * (1 - share)) / share);
    }
  }

  // Keep only what is joined to the watch in the middle. This drops shadows and shop logos.
  const middle = [];
  for (let y = Math.floor(height * 0.4); y < height * 0.6; y += 4) {
    for (let x = Math.floor(width * 0.4); x < width * 0.6; x += 4) middle.push(y * width + x);
  }
  const keep = flood(middle, width, height, p => alpha(p) > 215);
  let left = width, right = 0, top = height, bottom = 0;
  for (let p = 0; p < total; p++) {
    if (keep[p]) {
      const x = p % width;
      const y = Math.floor(p / width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    } else if (!(keep[p - 1] || keep[p + 1] || keep[p - width] || keep[p + width])) {
      data[p * 4 + 3] = 0;
    }
  }
  // Too small to be the watch, so something went wrong: leave the photo alone.
  if (right - left < width * 0.12 || bottom - top < height * 0.25) return { kind: "cut", src: url };

  context.putImageData(pixels, 0, 0);
  const result = document.createElement("canvas");
  result.width = right - left + 3;
  result.height = bottom - top + 3;
  result.getContext("2d").drawImage(canvas, 1 - left, 1 - top);
  const blob = await new Promise(resolve => result.toBlob(resolve, "image/png"));
  return { kind: "cut", src: URL.createObjectURL(blob) };
}
