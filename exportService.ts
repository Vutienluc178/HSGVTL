
import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { PenTool, Highlighter, Eraser, Trash2, MousePointer2, X } from 'lucide-react';

interface AnnotationLayerProps {
  onClose: () => void;
}

type ToolType = 'pen' | 'highlighter' | 'eraser';

const COLORS = [
  { hex: '#ef4444', name: 'Red' },    // Red 500
  { hex: '#facc15', name: 'Yellow' }, // Yellow 400
  { hex: '#22c55e', name: 'Green' },  // Green 500
  { hex: '#3b82f6', name: 'Blue' },   // Blue 500
  { hex: '#ffffff', name: 'White' },  // White
  { hex: '#000000', name: 'Black' },  // Black
];

export const AnnotationLayer: React.FC<AnnotationLayerProps> = ({ onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<ToolType>('pen');
  const [color, setColor] = useState('#ef4444');
  const [isInteractMode, setIsInteractMode] = useState(false); // Mode to click through canvas

  // Setup canvas size and context
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeCanvas = () => {
      // Handle High DPI displays
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      
      // Save current content
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) tempCtx.drawImage(canvas, 0, 0);

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // Restore content
        if (tempCanvas.width > 0) {
            ctx.drawImage(tempCanvas, 0, 0, rect.width, rect.height);
        }
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const startDrawing = (e: React.PointerEvent) => {
    if (isInteractMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.setPointerCapture(e.pointerId);
    setIsDrawing(true);

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    lastPosRef.current = { x, y };

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Setup style based on tool
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 40;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    } else if (tool === 'highlighter') {
      // Highlighter Logic: Use source-over with very low opacity (~15%)
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color + '26'; // Hex 26 is approx 15% opacity
      ctx.lineWidth = 25;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    } else {
      // Pen Logic
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }

    // Draw a single dot on click
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const draw = (e: React.PointerEvent) => {
    if (!isDrawing || isInteractMode || !lastPosRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Draw segment from last position to current position
    // This prevents opacity buildup that happens when redrawing the whole path
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Update last position
    lastPosRef.current = { x, y };
  };

  const stopDrawing = (e: React.PointerEvent) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    lastPosRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) canvas.releasePointerCapture(e.pointerId);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
  };

  return (
    <div ref={containerRef} className="absolute inset-0 z-[140] pointer-events-none overflow-hidden">
      {/* Canvas Layer */}
      <canvas
        ref={canvasRef}
        className={`w-full h-full touch-none ${isInteractMode ? 'pointer-events-none' : 'pointer-events-auto cursor-crosshair'}`}
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={stopDrawing}
        onPointerCancel={stopDrawing}
      />

      {/* Floating Toolbar */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur-md border border-slate-700 p-2 rounded-2xl shadow-2xl flex items-center gap-2 pointer-events-auto animate-slideUp">
        
        {/* Interact Mode Toggle */}
        <button
          onClick={() => setIsInteractMode(true)}
          className={`p-2.5 rounded-xl transition-all ${isInteractMode ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
          title="Chế độ chuột (Tương tác slide)"
        >
          <MousePointer2 size={20} />
        </button>

        <div className="w-px h-6 bg-slate-700 mx-1"></div>

        {/* Tools */}
        <button
          onClick={() => { setTool('pen'); setIsInteractMode(false); }}
          className={`p-2.5 rounded-xl transition-all ${tool === 'pen' && !isInteractMode ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
          title="Bút viết"
        >
          <PenTool size={20} />
        </button>

        <button
          onClick={() => { setTool('highlighter'); setIsInteractMode(false); }}
          className={`p-2.5 rounded-xl transition-all ${tool === 'highlighter' && !isInteractMode ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
          title="Bút dạ quang (15%)"
        >
          <Highlighter size={20} />
        </button>

        <button
          onClick={() => { setTool('eraser'); setIsInteractMode(false); }}
          className={`p-2.5 rounded-xl transition-all ${tool === 'eraser' && !isInteractMode ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
          title="Tẩy"
        >
          <Eraser size={20} />
        </button>

        <div className="w-px h-6 bg-slate-700 mx-1"></div>

        {/* Colors */}
        <div className="flex gap-1.5 px-2">
          {COLORS.map((c) => (
            <button
              key={c.hex}
              onClick={() => { setColor(c.hex); if(tool === 'eraser') setTool('pen'); setIsInteractMode(false); }}
              className={`w-5 h-5 rounded-full border-2 transition-transform ${color === c.hex && tool !== 'eraser' ? 'border-white scale-125' : 'border-transparent hover:scale-110'}`}
              style={{ backgroundColor: c.hex }}
              title={c.name}
            />
          ))}
        </div>

        <div className="w-px h-6 bg-slate-700 mx-1"></div>

        {/* Actions */}
        <button
          onClick={clearCanvas}
          className="p-2.5 text-red-400 hover:text-white hover:bg-red-500/20 rounded-xl transition-colors"
          title="Xóa tất cả nét vẽ"
        >
          <Trash2 size={20} />
        </button>

        <button
          onClick={onClose}
          className="p-2.5 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 rounded-xl transition-colors ml-2"
          title="Đóng công cụ vẽ"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
};
