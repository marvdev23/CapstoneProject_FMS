<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('carts', function (Blueprint $table) {
            $table->enum('customization_status', ['not_required', 'pending', 'approved', 'rejected'])
                  ->default('not_required')
                  ->after('preview_image_path');

            $table->timestamp('reviewed_at')->nullable()->after('customization_status');
            $table->foreignId('reviewed_by')->nullable()
                  ->constrained('users')->nullOnDelete()
                  ->after('reviewed_at');
            $table->string('rejection_reason', 500)->nullable()->after('reviewed_by');
            $table->json('approved_snapshot')->nullable()->after('rejection_reason');
        });
    }

    public function down(): void
    {
        Schema::table('carts', function (Blueprint $table) {
            $table->dropForeign(['reviewed_by']);
            $table->dropColumn([
                'customization_status',
                'reviewed_at',
                'reviewed_by',
                'rejection_reason',
                'approved_snapshot',
            ]);
        });
    }
};
