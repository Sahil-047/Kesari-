"use client";

import { Button, Flex, Modal, Segmented, Slider, Spin, Typography } from "antd";
import { useCallback, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import type { MediaRef } from "@/lib/admin/catalogue";
import { localPreview, thumbSources } from "@/lib/admin/mediaSrc";
import type { Crop } from "@/lib/crop";

const SHAPES = [
  { value: "original", label: "Original" },
  { value: "2:3", label: "2:3" },
  { value: "3:4", label: "3:4" },
  { value: "1:1", label: "1:1" },
  { value: "3:2", label: "3:2" },
  { value: "16:9", label: "16:9" },
];
const MAX_ZOOM = 5;

const ratioOf = (shape: string, original: number) => {
  if (shape === "original") return original;
  const [w, h] = shape.split(":").map(Number);
  return w / h;
};
const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Choose which part of a photo shows. The result is a few numbers saved with the
 * photo (lib/crop.ts): nothing is re-encoded or uploaded. Mount it to open it.
 */
export default function CropModal({ media, onClose, onSave }: { media: MediaRef; onClose: () => void; onSave: (crop: Crop | undefined) => void }) {
  const saved = media.crop;
  // An upright photo starts in the shop card's shape; a wide one keeps its own.
  const [shape, setShape] = useState(() => {
    if (saved) return SHAPES.find((s) => s.value !== "original" && near(ratioOf(s.value, 0), saved.ratio))?.value ?? "original";
    return (media.width ?? 0) > (media.height ?? 0) ? "original" : "3:4";
  });
  const [original, setOriginal] = useState(media.width && media.height ? media.width / media.height : 1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  // The cropper measures itself once, so it waits until the window has stopped growing.
  const [settled, setSettled] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const area = useRef<Area | null>(null);
  const keepArea = useCallback((percent: Area) => {
    area.current = percent;
  }, []);

  const ratio = ratioOf(shape, original);
  // A resized copy is enough to frame by: percentages are the same for the full file.
  const preview = localPreview(media.url) ?? (failed ? media.url : thumbSources(media.url, 1080).src);

  const save = () => {
    const a = area.current;
    if (!a) return;
    const whole = a.width > 99.9 && a.height > 99.9;
    onSave(whole ? undefined : { x: round(a.x), y: round(a.y), width: round(a.width), height: round(a.height), ratio: Math.round(ratio * 10000) / 10000 });
  };

  return (
    <Modal
      title="Crop photo"
      open
      centered
      onCancel={onClose}
      afterOpenChange={setSettled}
      width="min(640px, calc(100vw - 24px))"
      footer={
        <Flex justify="space-between" gap={8} wrap>
          {saved ? <Button onClick={() => onSave(undefined)}>Show whole photo</Button> : <span />}
          <Flex gap={8}>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="primary" disabled={!ready} onClick={save}>
              Use this crop
            </Button>
          </Flex>
        </Flex>
      }
    >
      <Typography.Paragraph type="secondary">Drag the photo and zoom until the frame shows what you want. The original file stays as it is.</Typography.Paragraph>
      <Segmented
        value={shape}
        options={SHAPES}
        aria-label="Shape"
        onChange={(next) => {
          setShape(next);
          setPosition({ x: 0, y: 0 });
          setZoom(1);
        }}
      />
      <div className="studio-crop">
        {!ready && <Spin />}
        {settled && (
          <Cropper
            key={preview}
            image={preview}
            crop={position}
            zoom={zoom}
            maxZoom={MAX_ZOOM}
            aspect={ratio}
            initialCroppedAreaPercentages={saved}
            onCropChange={setPosition}
            onZoomChange={setZoom}
            onCropComplete={keepArea}
            onCropAreaChange={keepArea}
            onMediaLoaded={(size) => {
              setOriginal(size.naturalWidth / size.naturalHeight);
              setReady(true);
            }}
            zoomSpeed={0.35}
            mediaProps={{ alt: "", onError: () => setFailed(true) }}
          />
        )}
      </div>
      <Flex align="center" gap={12}>
        <Typography.Text type="secondary">Zoom</Typography.Text>
        <Slider style={{ flex: 1 }} min={1} max={MAX_ZOOM} step={0.05} value={zoom} onChange={setZoom} disabled={!ready} tooltip={{ open: false }} ariaLabelForHandle="Zoom" />
      </Flex>
    </Modal>
  );
}
