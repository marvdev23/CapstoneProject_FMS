<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasColumn('order_items', 'preview_image_path')) {
            Schema::table('order_items', function (Blueprint $table) {
                $table->string('preview_image_path')->nullable()->after('finish_option');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('order_items', 'preview_image_path')) {
            Schema::table('order_items', function (Blueprint $table) {
                $table->dropColumn('preview_image_path');
            });
        }
    }
};
