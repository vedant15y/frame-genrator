"use client";

import {
  type ChangeEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Mode = "id" | "team";

type Person = {
  id: string;
  name: string;
  tagline: string;
  stack: string;
  photoUrl: string | null;
  fileName: string;
  seed: number;
};

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;
const TEAM_WIDTH = 1600;
const TEAM_HEIGHT = 1200;
const MAX_PEOPLE = 4;

const classPrefixes = [
  "Tidal",
  "Monsoon",
  "Signal",
  "Susegad",
  "Launch",
  "Coconut",
  "Shoreline",
  "Genesis",
];

const classCores = [
  "Protocol",
  "Product",
  "Model",
  "Circuit",
  "Interface",
  "Market",
  "Stack",
  "Radar",
];

const classSuffixes = [
  "Shipper",
  "Architect",
  "Pilot",
  "Alchemist",
  "Navigator",
  "Operator",
  "Hacker",
  "Builder",
];

function createPerson(id: string, index = 0): Person {
  return {
    id,
    name: index === 0 ? "" : `Builder ${index + 1}`,
    tagline: index === 0 ? "" : "shipping from the shore",
    stack: index === 0 ? "" : "full-stack",
    photoUrl: null,
    fileName: "",
    seed: index + 11,
  };
}

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function builderClass(person: Person) {
  const seed = hashString(
    `${person.name}|${person.stack}|${person.tagline}|${person.seed}`,
  );
  const prefix = classPrefixes[seed % classPrefixes.length];
  const core = classCores[Math.floor(seed / 7) % classCores.length];
  const suffix = classSuffixes[Math.floor(seed / 17) % classSuffixes.length];
  return `${prefix} ${core} ${suffix}`;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read this image."));
    image.src = src;
  });
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function fillRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fillStyle: string | CanvasGradient | CanvasPattern,
) {
  roundedRect(context, x, y, width, height, radius);
  context.fillStyle = fillStyle;
  context.fill();
}

function strokeRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  strokeStyle: string,
  lineWidth: number,
) {
  roundedRect(context, x, y, width, height, radius);
  context.strokeStyle = strokeStyle;
  context.lineWidth = lineWidth;
  context.stroke();
}

function fitFont(
  context: CanvasRenderingContext2D,
  text: string,
  maxSize: number,
  minSize: number,
  maxWidth: number,
  weight = 800,
) {
  let size = maxSize;
  do {
    context.font = `${weight} ${size}px Almarai, Arial, Helvetica, sans-serif`;
    if (context.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 2;
  } while (size >= minSize);
  return minSize;
}

function drawFittedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  color: string,
  weight = 800,
) {
  const size = fitFont(context, text, maxSize, minSize, maxWidth, weight);
  context.font = `${weight} ${size}px Almarai, Arial, Helvetica, sans-serif`;
  context.fillStyle = color;
  context.fillText(text, x, y);
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  words.forEach((word) => {
    const test = current ? `${current} ${word}` : word;
    if (context.measureText(test).width <= maxWidth) {
      current = test;
      return;
    }

    if (current) {
      lines.push(current);
    }
    current = word;
  });

  if (current) {
    lines.push(current);
  }

  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    let last = trimmed[trimmed.length - 1];
    while (context.measureText(`${last}...`).width > maxWidth && last.length) {
      last = last.slice(0, -1);
    }
    trimmed[trimmed.length - 1] = `${last}...`;
    return trimmed;
  }

  return lines;
}

function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const targetRatio = width / height;
  let sourceWidth = image.naturalWidth;
  let sourceHeight = image.naturalHeight;
  let sourceX = 0;
  let sourceY = 0;

  if (imageRatio > targetRatio) {
    sourceWidth = image.naturalHeight * targetRatio;
    sourceX = (image.naturalWidth - sourceWidth) / 2;
  } else {
    sourceHeight = image.naturalWidth / targetRatio;
    sourceY = (image.naturalHeight - sourceHeight) / 2;
  }

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height,
  );
}

function drawContain(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  const drawX = x + (width - drawWidth) / 2;
  const drawY = y + (height - drawHeight) / 2;
  context.drawImage(image, drawX, drawY, drawWidth, drawHeight);
}

function drawPhotoWell(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  placeholder = "UPLOAD PHOTO",
) {
  context.save();
  roundedRect(context, x, y, width, height, radius);
  context.clip();

  if (image) {
    context.save();
    context.filter = "blur(30px) saturate(1.22) brightness(0.82)";
    drawCover(context, image, x - 34, y - 34, width + 68, height + 68);
    context.restore();

    context.fillStyle = "rgba(5, 35, 23, 0.24)";
    context.fillRect(x, y, width, height);
    context.save();
    context.shadowColor = "rgba(0, 0, 0, 0.35)";
    context.shadowBlur = 24;
    context.shadowOffsetY = 12;
    drawContain(context, image, x + 34, y + 34, width - 68, height - 68);
    context.restore();
  } else {
    const gradient = context.createLinearGradient(x, y, x + width, y + height);
    gradient.addColorStop(0, "#d7f7d6");
    gradient.addColorStop(0.55, "#8fd58d");
    gradient.addColorStop(1, "#ffd575");
    context.fillStyle = gradient;
    context.fillRect(x, y, width, height);
    context.strokeStyle = "rgba(4, 57, 38, 0.2)";
    context.lineWidth = 3;
    for (let stripe = -height; stripe < width; stripe += 58) {
      context.beginPath();
      context.moveTo(x + stripe, y);
      context.lineTo(x + stripe + height, y + height);
      context.stroke();
    }
    context.font = "800 42px Almarai, Arial, Helvetica, sans-serif";
    context.textAlign = "center";
    context.fillStyle = "#06341f";
    context.fillText(placeholder, x + width / 2, y + height / 2 + 14);
    context.textAlign = "start";
  }

  context.restore();
  strokeRoundedRect(context, x, y, width, height, radius, "#dff9b9", 8);
  strokeRoundedRect(context, x + 12, y + 12, width - 24, height - 24, radius - 6, "rgba(255, 255, 255, 0.5)", 3);
}

function drawLeaf(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rotation: number,
  color: string,
) {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.scale(scale, scale);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, -74);
  context.bezierCurveTo(58, -36, 64, 32, 0, 82);
  context.bezierCurveTo(-64, 32, -58, -36, 0, -74);
  context.fill();
  context.strokeStyle = "rgba(255, 255, 255, 0.17)";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(0, -56);
  context.lineTo(0, 60);
  context.stroke();
  context.restore();
}

function drawBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#050706");
  gradient.addColorStop(0.382, "#102e21");
  gradient.addColorStop(0.618, "#17623d");
  gradient.addColorStop(1, "#8fae69");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "rgba(225, 224, 204, 0.12)";
  context.lineWidth = 2;
  for (let x = -height; x < width; x += 78) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + height, height);
    context.stroke();
  }

  context.strokeStyle = "rgba(225, 224, 204, 0.08)";
  context.lineWidth = 1;
  for (let x = 0; x < width; x += 96) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let y = 0; y < height; y += 96) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  context.strokeStyle = "rgba(225, 224, 204, 0.32)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(width * 0.618, 0);
  context.lineTo(width * 0.618, height);
  context.stroke();

  context.fillStyle = "rgba(0, 0, 0, 0.14)";
  context.fillRect(0, height - 210, width, 210);

  drawLeaf(context, 48, 110, 1.4, -0.75, "rgba(151, 233, 141, 0.42)");
  drawLeaf(context, width - 72, 130, 1.55, 0.8, "rgba(213, 247, 154, 0.34)");
  drawLeaf(context, 74, height - 80, 1.65, -2.3, "rgba(4, 47, 32, 0.42)");
  drawLeaf(context, width - 64, height - 124, 1.35, 2.2, "rgba(255, 212, 112, 0.34)");
}

function drawTopBadge(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  compact = false,
) {
  const height = compact ? 118 : 138;
  fillRoundedRect(context, x, y, width, height, 8, "rgba(2, 21, 15, 0.9)");
  strokeRoundedRect(context, x, y, width, height, 8, "#b8ff83", 4);

  context.fillStyle = "#b8ff83";
  context.font = compact
    ? "800 56px Almarai, Arial, Helvetica, sans-serif"
    : "800 72px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("HACKER HOUSE", x + 34, y + (compact ? 66 : 82));

  context.fillStyle = "#ffffff";
  context.font = compact
    ? "800 34px Almarai, Arial, Helvetica, sans-serif"
    : "800 44px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("GOA 2026", x + 36, y + height - 25);

  context.textAlign = "right";
  context.fillStyle = "#ffd76d";
  context.font = compact
    ? "800 24px Almarai, Arial, Helvetica, sans-serif"
    : "800 30px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("#FrameInGoa", x + width - 34, y + 54);
  context.fillStyle = "#dff9b9";
  context.font = compact
    ? "700 18px Almarai, Arial, Helvetica, sans-serif"
    : "700 22px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("GOA, INDIA | 28-31 OCT", x + width - 34, y + height - 31);
  context.textAlign = "start";
}

function drawPill(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  textColor = "#042117",
) {
  context.font = "800 26px Almarai, Arial, Helvetica, sans-serif";
  const width = Math.min(context.measureText(text).width + 42, 440);
  fillRoundedRect(context, x, y, width, 52, 8, color);
  context.fillStyle = textColor;
  context.fillText(text, x + 21, y + 35);
  return width;
}

function drawIdCard(
  context: CanvasRenderingContext2D,
  person: Person,
  image: HTMLImageElement | null,
) {
  context.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawBackground(context, CARD_WIDTH, CARD_HEIGHT);
  drawTopBadge(context, 62, 54, CARD_WIDTH - 124);

  drawPhotoWell(context, image, 74, 230, CARD_WIDTH - 148, 640, 8);

  fillRoundedRect(context, 98, 256, 312, 58, 8, "rgba(255, 247, 210, 0.92)");
  context.fillStyle = "#082418";
  context.font = "800 25px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("BUILDER ID CARD", 124, 293);

  fillRoundedRect(context, 670, 806, 260, 56, 8, "rgba(4, 36, 24, 0.92)");
  context.fillStyle = "#b8ff83";
  context.font = "800 23px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("HHG-2026", 700, 843);

  fillRoundedRect(context, 74, 914, CARD_WIDTH - 148, 356, 8, "rgba(246, 255, 236, 0.94)");
  strokeRoundedRect(context, 74, 914, CARD_WIDTH - 148, 356, 8, "rgba(3, 53, 36, 0.18)", 3);

  const name = person.name.trim() || "YOUR NAME";
  const tagline = person.tagline.trim() || "building something real from Goa";
  const stack = person.stack.trim() || "stack / role";
  const generatedClass = builderClass(person).toUpperCase();

  context.fillStyle = "#06341f";
  drawFittedText(context, name.toUpperCase(), 116, 1006, 790, 78, 44, "#06341f", 900);

  context.font = "400 32px Almarai, Arial, Helvetica, sans-serif";
  const lines = wrapText(context, tagline, 790, 2);
  context.fillStyle = "#2a5b43";
  lines.forEach((line, index) => {
    context.fillText(line, 118, 1056 + index * 38);
  });

  const firstPillWidth = drawPill(context, stack.toUpperCase(), 116, 1144, "#b8ff83");
  drawPill(context, "AI X CRYPTO", 132 + firstPillWidth, 1144, "#ffd76d");

  fillRoundedRect(context, 116, 1218, 816, 70, 8, "#062117");
  context.fillStyle = "#dff9b9";
  context.font = "800 21px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("GENERATED BUILDER CLASS", 144, 1246);
  context.fillStyle = "#ffffff";
  context.font = "800 30px Almarai, Arial, Helvetica, sans-serif";
  context.fillText(generatedClass, 144, 1280);

  context.save();
  context.translate(974, 944);
  context.rotate(-0.08);
  fillRoundedRect(context, 0, 0, 44, 276, 8, "#0a4f33");
  context.fillStyle = "#b8ff83";
  context.font = "800 22px Almarai, Arial, Helvetica, sans-serif";
  context.textAlign = "center";
  [..."GOA"].forEach((letter, index) => {
    context.fillText(letter, 22, 54 + index * 64);
  });
  context.restore();

  context.fillStyle = "rgba(255, 255, 255, 0.72)";
  context.font = "700 24px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("HH GOA 2026 | 2:47 PM STUDIO | BUILD-STATION RESIDENCY", 74, 1318);
}

function drawMiniPersonCard(
  context: CanvasRenderingContext2D,
  person: Person,
  image: HTMLImageElement | null,
  x: number,
  y: number,
  width: number,
  height: number,
  index: number,
) {
  fillRoundedRect(context, x, y, width, height, 8, "rgba(246, 255, 236, 0.94)");
  strokeRoundedRect(context, x, y, width, height, 8, "rgba(184, 255, 131, 0.85)", 4);

  drawPhotoWell(context, image, x + 28, y + 28, width - 56, height - 200, 8, "PHOTO");

  context.font = "800 46px Almarai, Arial, Helvetica, sans-serif";
  context.fillStyle = "#06341f";
  context.fillText(String(index + 1).padStart(2, "0"), x + 34, y + height - 132);

  const name = person.name.trim() || `BUILDER ${index + 1}`;
  drawFittedText(context, name.toUpperCase(), x + 104, y + height - 126, width - 136, 44, 26, "#06341f", 900);

  context.font = "700 24px Almarai, Arial, Helvetica, sans-serif";
  context.fillStyle = "#2a5b43";
  const stack = (person.stack.trim() || "stack / role").toUpperCase();
  context.fillText(stack, x + 104, y + height - 84);

  context.fillStyle = "#0a4f33";
  context.font = "800 23px Almarai, Arial, Helvetica, sans-serif";
  context.fillText(builderClass(person).toUpperCase(), x + 104, y + height - 46);
}

function drawTeamFrame(
  context: CanvasRenderingContext2D,
  people: Person[],
  images: Array<HTMLImageElement | null>,
) {
  context.clearRect(0, 0, TEAM_WIDTH, TEAM_HEIGHT);
  drawBackground(context, TEAM_WIDTH, TEAM_HEIGHT);
  drawTopBadge(context, 72, 54, TEAM_WIDTH - 144, true);

  context.fillStyle = "#fff7d2";
  context.font = "800 62px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("TEAM FRAME", 82, 250);
  context.fillStyle = "#dff9b9";
  context.font = "700 28px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("Bring your crew into one combined HH Goa graphic.", 86, 292);

  const activePeople = people.slice(0, MAX_PEOPLE);
  const columns = activePeople.length <= 2 ? activePeople.length : 2;
  const rows = Math.ceil(activePeople.length / Math.max(columns, 1));
  const gap = 30;
  const gridWidth = TEAM_WIDTH - 144;
  const gridHeight = TEAM_HEIGHT - 360;
  const cardWidth = (gridWidth - gap * (columns - 1)) / columns;
  const cardHeight = (gridHeight - gap * (rows - 1)) / rows;

  activePeople.forEach((person, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    drawMiniPersonCard(
      context,
      person,
      images[index] ?? null,
      72 + column * (cardWidth + gap),
      330 + row * (cardHeight + gap),
      cardWidth,
      cardHeight,
      index,
    );
  });

  fillRoundedRect(context, TEAM_WIDTH - 530, 238, 455, 68, 8, "rgba(2, 21, 15, 0.88)");
  context.fillStyle = "#b8ff83";
  context.font = "800 27px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("#FrameInGoa", TEAM_WIDTH - 498, 281);
  context.fillStyle = "rgba(255, 255, 255, 0.72)";
  context.font = "700 24px Almarai, Arial, Helvetica, sans-serif";
  context.fillText("HH GOA 2026 | SHIP TOGETHER", 72, TEAM_HEIGHT - 44);
}

async function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Could not export the image."));
      }
    }, "image/png");
  });
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<Mode>("id");
  const [people, setPeople] = useState<Person[]>([createPerson("lead")]);
  const [status, setStatus] = useState("Upload a photo, add your details, and the frame appears here.");
  const [isBusy, setIsBusy] = useState(false);

  const leadClass = useMemo(() => builderClass(people[0]), [people]);
  const hasPhoto = people.some((person) => person.photoUrl);

  useEffect(() => {
    let cancelled = false;

    async function renderCanvas() {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const context = canvas.getContext("2d");
      if (!context) {
        return;
      }

      const width = mode === "id" ? CARD_WIDTH : TEAM_WIDTH;
      const height = mode === "id" ? CARD_HEIGHT : TEAM_HEIGHT;
      canvas.width = width;
      canvas.height = height;

      await document.fonts.ready;

      const images = await Promise.all(
        people.map(async (person) => {
          if (!person.photoUrl) {
            return null;
          }
          try {
            return await loadImage(person.photoUrl);
          } catch {
            return null;
          }
        }),
      );

      if (cancelled) {
        return;
      }

      if (mode === "id") {
        drawIdCard(context, people[0], images[0] ?? null);
      } else {
        drawTeamFrame(context, people, images);
      }
    }

    renderCanvas().catch(() => {
      if (!cancelled) {
        setStatus("That image could not be rendered in this browser. Try JPG or PNG if HEIC is not supported here.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [mode, people]);

  function updatePerson(id: string, patch: Partial<Person>) {
    setPeople((current) =>
      current.map((person) =>
        person.id === id ? { ...person, ...patch } : person,
      ),
    );
  }

  function handleFileChange(id: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const photoUrl = URL.createObjectURL(file);
    updatePerson(id, {
      photoUrl,
      fileName: file.name,
    });
    setStatus("Photo loaded. The HH Goa frame is ready to download.");
  }

  function addTeammate() {
    setPeople((current) => {
      if (current.length >= MAX_PEOPLE) {
        return current;
      }
      return [
        ...current,
        createPerson(`teammate-${Date.now()}`, current.length),
      ];
    });
    setMode("team");
  }

  function removePerson(id: string) {
    setPeople((current) => {
      const next = current.filter((person) => person.id !== id);
      return next.length ? next : [createPerson("lead")];
    });
  }

  function regenerateClass(id: string) {
    setPeople((current) =>
      current.map((person) =>
        person.id === id ? { ...person, seed: person.seed + 37 } : person,
      ),
    );
  }

  async function downloadImage() {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    setIsBusy(true);
    try {
      const blob = await canvasToBlob(canvas);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = mode === "id" ? "hh-goa-builder-id.png" : "hh-goa-team-frame.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatus("Downloaded a real PNG. Post it with #FrameInGoa.");
    } finally {
      setIsBusy(false);
    }
  }

  async function shareToX() {
    const canvas = canvasRef.current;
    const caption =
      "Made my HH Goa 2026 Builder ID with this #FrameInGoa generator. Build yours:";

    if (!canvas) {
      return;
    }

    setIsBusy(true);
    try {
      const blob = await canvasToBlob(canvas);
      const file = new File([blob], "hh-goa-frame.png", { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: "HH Goa 2026 Builder ID",
          text: `${caption} ${window.location.href}`,
          files: [file],
        });
        setStatus("Share sheet opened with the generated image attached.");
        return;
      }

      const intent = new URL("https://twitter.com/intent/tweet");
      intent.searchParams.set("text", caption);
      intent.searchParams.set("url", window.location.href);
      window.open(intent.toString(), "_blank", "noopener,noreferrer");
      setStatus("X opened with the #FrameInGoa caption. Attach the downloaded PNG if your browser cannot share files.");
    } finally {
      setIsBusy(false);
    }
  }

  const editablePeople = mode === "id" ? people.slice(0, 1) : people;

  return (
    <main className="appShell">
      <section className="cinematicStage">
        <video
          className="stageVideo"
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260405_170732_8a9ccda6-5cff-4628-b164-059c500a2b41.mp4"
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
        />
        <div className="stageTint" aria-hidden="true" />
        <div className="stageTiles" aria-hidden="true" />
        <div className="stageNoise" aria-hidden="true" />

        <nav className="siteNav" aria-label="Frame generator navigation">
          <a className="navIdentity" href="#frame-maker" aria-label="HH Goa frame generator home">
            <span>HH</span>
            <strong>GOA '26</strong>
          </a>
          <div className="navModes">
            <button
              type="button"
              aria-current={mode === "id" ? "page" : undefined}
              onClick={() => setMode("id")}
            >
              Builder ID
            </button>
            <button
              type="button"
              aria-current={mode === "team" ? "page" : undefined}
              onClick={() => setMode("team")}
            >
              Team Frame
            </button>
            <a href="#export">Export</a>
          </div>
        </nav>

        <div className="generator" id="frame-maker">
          <div className="controlPanel" aria-label="Generator controls">
          <p className="panelEyebrow">Frame in Goa / 2026</p>
          <div className="brandLockup">
            <span className="brandMark">HH</span>
            <div>
              <p>Goa, India | 28-31 Oct 2026</p>
              <h1>Make your<br />builder ID<sup>*</sup></h1>
            </div>
          </div>

          <p className="panelIntro">
            One photo. Your stack. A Goa-built identity ready for the radar.
          </p>

          <div className="modeTabs" aria-label="Output format">
            <button
              type="button"
              aria-pressed={mode === "id"}
              onClick={() => setMode("id")}
            >
              ID Card
            </button>
            <button
              type="button"
              aria-pressed={mode === "team"}
              onClick={() => setMode("team")}
            >
              Team Frame
            </button>
          </div>

          <div className="fieldStack">
            {editablePeople.map((person, index) => (
              <div className="personBlock" key={person.id}>
                {mode === "team" ? (
                  <div className="personHeader">
                    <strong>{index === 0 ? "Lead builder" : `Teammate ${index + 1}`}</strong>
                    {index > 0 ? (
                      <button
                        className="smallButton"
                        type="button"
                        onClick={() => removePerson(person.id)}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                ) : null}

                <label className="filePicker">
                  <span>{person.fileName || "Upload photo"}</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.heic,.heif,image/*"
                    onChange={(event) => handleFileChange(person.id, event)}
                  />
                </label>

                <label>
                  <span>Name</span>
                  <input
                    value={person.name}
                    onChange={(event) =>
                      updatePerson(person.id, { name: event.target.value })
                    }
                    placeholder="Your name"
                    maxLength={34}
                  />
                </label>

                <label>
                  <span>Tagline</span>
                  <input
                    value={person.tagline}
                    onChange={(event) =>
                      updatePerson(person.id, { tagline: event.target.value })
                    }
                    placeholder="building something real"
                    maxLength={80}
                  />
                </label>

                <label>
                  <span>Stack / role</span>
                  <input
                    value={person.stack}
                    onChange={(event) =>
                      updatePerson(person.id, { stack: event.target.value })
                    }
                    placeholder="AI, crypto, design, full-stack"
                    maxLength={38}
                  />
                </label>

                <div className="classRow">
                  <span>{builderClass(person)}</span>
                  <button
                    className="smallButton"
                    type="button"
                    onClick={() => regenerateClass(person.id)}
                  >
                    Regenerate
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            className="secondaryAction"
            type="button"
            onClick={addTeammate}
            disabled={people.length >= MAX_PEOPLE}
          >
            Add Teammate
          </button>
          </div>

          <div className="previewPanel" id="export">
          <div className="badgeStrip">
            <span>Hacker House Goa 2026</span>
            <strong>{mode === "id" ? leadClass : `${people.length} builders`}</strong>
          </div>

          <div className="canvasFrame">
            <canvas
              ref={canvasRef}
              className="previewCanvas"
              data-mode={mode}
              aria-label="Generated HH Goa frame preview"
            />
          </div>

          <div className="actionBar">
            <button
              className="primaryAction"
              type="button"
              onClick={downloadImage}
              disabled={isBusy || !hasPhoto}
            >
              Download PNG
            </button>
            <button
              className="primaryAction share"
              type="button"
              onClick={shareToX}
              disabled={isBusy || !hasPhoto}
            >
              Share to X
            </button>
          </div>

          <p className="statusLine" role="status">
            {status}
          </p>
          </div>
        </div>
      </section>
    </main>
  );
}
