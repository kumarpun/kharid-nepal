'use client';

import { useState, useEffect, useCallback } from 'react';

export default function ImageLightbox({ images, initialIndex = 0, onClose }) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);

  const handlePrev = useCallback(() => {
    setIndex((i) => (i === 0 ? images.length - 1 : i - 1));
    setZoomed(false);
  }, [images.length]);

  const handleNext = useCallback(() => {
    setIndex((i) => (i === images.length - 1 ? 0 : i + 1));
    setZoomed(false);
  }, [images.length]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, handlePrev, handleNext]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center" onClick={onClose}>
      <div className="relative max-w-4xl w-full mx-4" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute -top-10 right-0 text-white text-2xl hover:text-zinc-300">
          ✕
        </button>

        <div className="flex items-center justify-center">
          {images.length > 1 && (
            <button onClick={handlePrev} className="text-white text-3xl px-4 hover:text-zinc-300">&#8249;</button>
          )}
          <img
            src={images[index]}
            alt={`Image ${index + 1}`}
            className={`max-h-[80vh] object-contain cursor-pointer transition-transform ${zoomed ? 'scale-125' : ''}`}
            onClick={() => setZoomed(!zoomed)}
          />
          {images.length > 1 && (
            <button onClick={handleNext} className="text-white text-3xl px-4 hover:text-zinc-300">&#8250;</button>
          )}
        </div>

        {images.length > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => { setIndex(i); setZoomed(false); }}
                className={`w-2 h-2 rounded-full ${i === index ? 'bg-white' : 'bg-zinc-500'}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
