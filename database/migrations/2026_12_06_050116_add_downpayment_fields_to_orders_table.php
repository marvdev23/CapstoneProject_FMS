<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            if (!Schema::hasColumn('orders', 'downpayment_percent')) {
                $table->decimal('downpayment_percent', 5, 2)->nullable()->after('total');
            }
            if (!Schema::hasColumn('orders', 'downpayment_amount')) {
                $table->decimal('downpayment_amount', 12, 2)->nullable()->after('downpayment_percent');
            }
            if (!Schema::hasColumn('orders', 'remaining_amount')) {
                $table->decimal('remaining_amount', 12, 2)->nullable()->after('downpayment_amount');
            }
            if (!Schema::hasColumn('orders', 'balance_payment_method')) {
                $table->string('balance_payment_method', 32)->nullable()->after('remaining_amount');
            }
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            foreach (['downpayment_percent', 'downpayment_amount', 'remaining_amount', 'balance_payment_method'] as $col) {
                if (Schema::hasColumn('orders', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
