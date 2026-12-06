import { useEffect, useRef, useState } from 'react';

/**
 * Renders a 2D composite of a furniture base image + selected design layers.
 *
 * Props:
 *  - baseImageUrl : string | null — transparent-PNG base for the current wood type
 *  - layers       : string[]      — design image URLs, back-to-front (ordered by part.sort_order)
 *  - fallbackUrl  : string | null — the marketing photo, shown when base is missing or fails
 *  - canvasWidth  : number        — intrinsic compositor width  (default 1200)
 *  - canvasHeight : number        — intrinsic compositor height (default 900)
 *  - alt          : string        — alt text for the fallback <img>
 *  - className    : string        — extra classes on the canvas/img
 *  - canvasRef    : ref | null    — optional external ref to the <canvas> element
 *                                    (used by Show.jsx to snapshot the composite
 *                                     when adding to cart)
 */
export default function FurniturePreview({
    baseImageUrl,
    layers = [],
    fallbackUrl = null,
    canvasWidth = 1200,
    canvasHeight = 900,
    alt = 'Furniture preview',
    className = '',
    canvasRef: externalCanvasRef = null,   // ← prop renamed internally to avoid name clash
}) {
    // ── Merged ref: prefer the external one if provided, otherwise use
    //    an internal ref so this component always has a stable target. ──
    const internalRef = useRef(null);
    const ref = externalCanvasRef || internalRef;

    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!baseImageUrl) { setLoaded(false); return; }
        setFailed(false);
        setLoaded(false);

        let cancelled = false;

        // ── IMPORTANT: use `ref.current`, NOT `canvasRef.current`.
        //    `canvasRef` is the prop and may be null when this component
        //    is rendered inside the modal. `ref` always points to a real
        //    ref object (external OR internal). ──
        const canvas = ref.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const base = new Image();
        base.crossOrigin = 'anonymous';

        base.onerror = () => {
            if (!cancelled) { setFailed(true); setLoaded(false); }
        };

        base.onload = async () => {
            if (cancelled) return;

            ctx.clearRect(0, 0, canvasWidth, canvasHeight);
            ctx.drawImage(base, 0, 0, canvasWidth, canvasHeight);

            const layerImgs = await Promise.all(
                layers.map((url) => new Promise((resolve) => {
                    const img = new Image();
                    img.crossOrigin = 'anonymous';
                    img.onload  = () => resolve(img);
                    img.onerror = () => resolve(null);
                    img.src = url;
                }))
            );

            if (cancelled) return;

            for (const img of layerImgs) {
                if (img) ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
            }

            setLoaded(true);
        };

        base.src = baseImageUrl;

        return () => { cancelled = true; };
    }, [baseImageUrl, layers, canvasWidth, canvasHeight]);

    // No base image, or base failed to load → fall back to the marketing photo.
    if (!baseImageUrl || failed) {
        if (!fallbackUrl) {
            return (
                <div className="w-full h-full flex items-center justify-center text-stone-400 font-medium">
                    No Image Available
                </div>
            );
        }
        return (
            <img
                src={fallbackUrl}
                alt={alt}
                className={`max-h-full max-w-full object-contain drop-shadow-xl transition-transform duration-500 hover:scale-[1.02] ${className}`}
            />
        );
    }

    return (
        <div className="relative w-full h-full flex items-center justify-center">
            {/* ── IMPORTANT: `ref={ref}` (the merged ref), NOT `ref={canvasRef}` ── */}
            <canvas
                ref={ref}
                width={canvasWidth}
                height={canvasHeight}
                aria-label={alt}
                className={`max-h-full max-w-full object-contain drop-shadow-xl transition-opacity duration-300 ${
                    loaded ? 'opacity-100' : 'opacity-0'
                } ${className}`}
                style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }}
            />
            {!loaded && (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="animate-pulse text-xs text-stone-400">Loading preview…</div>
                </div>
            )}
        </div>
    );
}
