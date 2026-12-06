<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportTicket extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'ticket_no',
        'factory_id',
        'from_name',
        'contact_name',
        'subject',
        'priority',
        'status',
        'messages_json',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['messages_json' => 'array'];
    }

    public function factory(): BelongsTo
    {
        return $this->belongsTo(Factory::class);
    }
}
