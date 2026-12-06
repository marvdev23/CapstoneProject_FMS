<?php

namespace App\Services;

use App\Models\Cart;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class FurnitureCompositeService
{
    /**
     * Render a cart item's customization into a single composited PNG
     * using the same layering rules as the frontend: base PNG on bottom,
     * then each part's selected design PNG on top, in part sort order.
     *
     * Returns the stored path (relative to the public disk), or null on failure.
     */
    public function generateForCart(Cart $cart): ?string
    {
        if (!extension_loaded('gd')) {
            Log::warning('[COMPOSITE] GD extension not available');
            return null;
        }

        $product = $cart->product;
        $variant = $cart->variant;

        if (!$product || !$variant || !$variant->base_image_path) {
            Log::info('[COMPOSITE] skipped — no base image', [
                'cart_id' => $cart->id,
                'has_product' => (bool) $product,
                'has_variant' => (bool) $variant,
            ]);
            return null;
        }

        $basePath = Storage::disk('public')->path($variant->base_image_path);
        if (!file_exists($basePath)) {
            Log::warning('[COMPOSITE] base image missing on disk', ['path' => $basePath]);
            return null;
        }

        $canvasW = (int) ($product->canvas_width  ?? 1200);
        $canvasH = (int) ($product->canvas_height ?? 900);

        if ($canvasW <= 0 || $canvasH <= 0) {
            Log::warning('[COMPOSITE] invalid canvas size', ['w' => $canvasW, 'h' => $canvasH]);
            return null;
        }

        // ── Create transparent canvas ──
        $canvas = imagecreatetruecolor($canvasW, $canvasH);
        if (!$canvas) return null;

        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
        imagefill($canvas, 0, 0, $transparent);

        // ── Draw base ──
        $baseImg = @imagecreatefrompng($basePath);
        if (!$baseImg) {
            imagedestroy($canvas);
            Log::warning('[COMPOSITE] could not decode base PNG', ['path' => $basePath]);
            return null;
        }

        $baseResized = $this->resizePng($baseImg, $canvasW, $canvasH, $transparent);
        imagedestroy($baseImg);
        if (!$baseResized) {
            imagedestroy($canvas);
            return null;
        }

        imagealphablending($canvas, true);
        imagecopy($canvas, $baseResized, 0, 0, 0, 0, $canvasW, $canvasH);
        imagedestroy($baseResized);

        // ── Draw each selected design layer in part sort order ──
        $customization = $cart->customization_data ?? [];
        $parts = $product->parts()->with('designs')->orderBy('sort_order')->get();

        $layersApplied = 0;
        foreach ($parts as $part) {
            $partData = $customization[$part->id] ?? [];
            $designId = $partData['design_id'] ?? null;
            if (!$designId) continue;

            $design = $part->designs->firstWhere('id', (int) $designId);
            if (!$design || !$design->image_path) continue;

            $layerPath = Storage::disk('public')->path($design->image_path);
            if (!file_exists($layerPath)) {
                Log::warning('[COMPOSITE] layer image missing', [
                    'design_id' => $design->id,
                    'path'      => $layerPath,
                ]);
                continue;
            }

            $layerImg = @imagecreatefrompng($layerPath);
            if (!$layerImg) continue;

            $layerResized = $this->resizePng($layerImg, $canvasW, $canvasH, $transparent);
            imagedestroy($layerImg);
            if (!$layerResized) continue;

            imagealphablending($canvas, true);
            imagecopy($canvas, $layerResized, 0, 0, 0, 0, $canvasW, $canvasH);
            imagedestroy($layerResized);
            $layersApplied++;
        }

        // ── Save ──
        $filename = 'cart-previews/cart-' . $cart->id . '-' . uniqid() . '.png';
        $savePath = Storage::disk('public')->path($filename);
        $dir      = dirname($savePath);
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }

        $ok = imagepng($canvas, $savePath, 6);
        imagedestroy($canvas);

        if (!$ok) {
            Log::error('[COMPOSITE] failed to write', ['path' => $savePath]);
            return null;
        }

        Log::info('[COMPOSITE] generated', [
            'cart_id' => $cart->id,
            'layers'  => $layersApplied,
            'file'    => $filename,
        ]);

        return $filename;
    }

    /**
     * Create a canvas-sized, alpha-preserving copy of a source PNG.
     */
    private function resizePng($srcImg, int $w, int $h, $transparentColor)
    {
        $dst = imagecreatetruecolor($w, $h);
        if (!$dst) return null;

        imagealphablending($dst, false);
        imagesavealpha($dst, true);
        imagefill($dst, 0, 0, $transparentColor);

        imagecopyresampled(
            $dst, $srcImg,
            0, 0, 0, 0,
            $w, $h,
            imagesx($srcImg), imagesy($srcImg)
        );

        return $dst;
    }
}
