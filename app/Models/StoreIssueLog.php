<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StoreIssueLog extends Model
{
    protected $table = 'store_issue_logs';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'factory_id',
        'item_code',
        'date_label',
        'machine_code',
        'qty',
        'issued_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'qty' => 'integer',
        ];
    }

    public function factory(): BelongsTo
    {
        return $this->belongsTo(Factory::class, 'factory_id');
    }
}
