<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscription_payments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('factory_id')->constrained('factories')->cascadeOnDelete();
            $table->string('invoice_no', 40)->unique();
            $table->decimal('amount_tk', 12, 2);
            $table->string('for_label', 80);
            $table->string('method', 30)->default('bkash');
            $table->string('trx_id', 60)->nullable();
            $table->date('paid_on');
            $table->string('status', 10)->default('verify')->index();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('support_tickets', function (Blueprint $table): void {
            $table->id();
            $table->string('ticket_no', 20)->unique();
            $table->foreignId('factory_id')->nullable()->constrained('factories')->nullOnDelete();
            $table->string('from_name', 120);
            $table->string('contact_name', 120)->nullable();
            $table->string('subject', 255);
            $table->string('priority', 10)->default('normal');
            $table->string('status', 10)->default('open')->index();
            $table->json('messages_json')->nullable();
            $table->timestamps();
        });

        Schema::create('announcements', function (Blueprint $table): void {
            $table->id();
            $table->string('audience', 20);
            $table->json('channels_json');
            $table->text('message');
            $table->unsignedInteger('reach_count')->default(0);
            $table->foreignId('sent_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('master_items', function (Blueprint $table): void {
            $table->id();
            $table->string('list', 20);
            $table->string('value', 120);
            $table->timestamps();
            $table->unique(['list', 'value']);
        });

        Schema::create('system_settings', function (Blueprint $table): void {
            $table->string('key', 60)->primary();
            $table->json('value')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');
        Schema::dropIfExists('master_items');
        Schema::dropIfExists('announcements');
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('subscription_payments');
    }
};
