import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Eraser, PenTool, Trash2, X } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

interface ScratchpadModalProps {
  open: boolean;
  onClose: () => void;
}

const COLORS = [
  { id: '#0f172a', label: 'Đen' },
  { id: '#003d8e', label: 'Xanh LTL' },
  { id: '#dc2626', label: 'Đỏ' },
  { id: '#0f766e', label: 'Xanh ngọc' },
];

export function ScratchpadModal({ open, onClose }: ScratchpadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState('#003d8e');
  const [erasing, setErasing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Initialize white canvas once if blank
    if (!canvas.dataset.inited) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      canvas.dataset.inited = '1';
    }
  }, [open]);

  const getCoords = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPtRef.current = getCoords(e);
  };

  const handleMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = erasing ? '#ffffff' : color;
    ctx.lineWidth = erasing ? 18 : 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handleUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  return (
    <ModalDialog open={open} onClose={onClose} variant="lg" ariaLabelledBy="scratchpad-title">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 id="scratchpad-title" className="dialog-title !m-0 inline-flex items-center gap-2 text-[16px]">
          <PenTool size={16} aria-hidden="true" /> Bảng nháp vẽ tay
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="w-6 h-6 rounded-full cursor-pointer border-2"
              style={{
                background: c.id,
                borderColor: !erasing && color === c.id ? '#f59e0b' : 'transparent',
              }}
              aria-label={`Chọn mực ${c.label}`}
              onClick={() => {
                setColor(c.id);
                setErasing(false);
              }}
            />
          ))}
          <button
            type="button"
            className={`btn btn-sm ${erasing ? 'btn-warn-soft' : 'btn-secondary'}`}
            onClick={() => setErasing((v) => !v)}
          >
            <Eraser size={13} aria-hidden="true" /> Tẩy
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleClear}>
            <Trash2 size={13} aria-hidden="true" /> Xóa sạch
          </button>
          <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Đóng bảng nháp">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={900}
        height={480}
        className="w-full h-auto rounded-xl border touch-none cursor-crosshair"
        style={{ borderColor: 'var(--bd)', background: '#ffffff' }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      />
    </ModalDialog>
  );
}
