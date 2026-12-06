<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubscriptionPayment extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'factory_id',
        'invoice_no',
        'amount_tk',
        'for_label',
        'method',
        'trx_id',
        'paid_on',
        'status',
        'verified_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount_tk' => 'decimal:2',
            'paid_on' => 'date:Y-m-d',
        ];
    }

    public function factory(): BelongsTo
    {
        return $this->belongsTo(Factory::class);
    }
}
