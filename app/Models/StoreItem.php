<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StoreItem extends Model
{
    protected $table = 'store_items';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'factory_id',
        'item_code',
        'name',
        'category',
        'unit',
        'stock_qty',
        'min_qty',
        'unit_price',
        'rfq_sent',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'stock_qty' => 'integer',
            'min_qty' => 'integer',
            'unit_price' => 'decimal:2',
            'rfq_sent' => 'boolean',
        ];
    }

    public function factory(): BelongsTo
    {
        return $this->belongsTo(Factory::class, 'factory_id');
    }

    /**
     * Item codes repeat across factories, so the logs are matched on both columns.
     *
     * @return Builder<StoreIssueLog>
     */
    public function issueLogs(): Builder
    {
        return StoreIssueLog::query()
            ->where('item_code', $this->item_code)
            ->where('factory_id', $this->factory_id);
    }
}
