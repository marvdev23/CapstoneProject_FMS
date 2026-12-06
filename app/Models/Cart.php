<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Cart extends Model
{
   protected $fillable = [
    'user_id',
    'session_id',
    'product_id',
    'kiosk_id',
    'variant_id',
    'quantity',
    'customization_data',
    'customization_surcharge',
    'customization_breakdown',
    'preview_image_path',
    'customization_status',   // ← ADD
    'reviewed_at',            // ← ADD
    'reviewed_by',            // ← ADD
    'rejection_reason',       // ← ADD
    'approved_snapshot',      // ← ADD
];

protected $casts = [
    'customization_data'      => 'array',
    'customization_breakdown' => 'array',
    'customization_surcharge' => 'decimal:2',
    'quantity'                => 'integer',
    'approved_snapshot'       => 'array',     // ← ADD
    'reviewed_at'             => 'datetime',  // ← ADD
];

public function reviewedBy()
{
    return $this->belongsTo(\App\Models\User::class, 'reviewed_by');
}



    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function product()
    {
        return $this->belongsTo(Product::class);
    }


    public function variant()
{
    return $this->belongsTo(ProductVariant::class, 'variant_id');
}

/**
 * Resolved base price: variant price if a variant is chosen, else product price.
 */
public function getBasePriceAttribute(): float
{
    return (float) ($this->variant?->price ?? $this->product?->price ?? 0);
}
}
