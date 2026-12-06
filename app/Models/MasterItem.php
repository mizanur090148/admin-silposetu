<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterItem extends Model
{
    /**
     * Dropdown lists and what they are called in the panel.
     *
     * @var array<string, string>
     */
    public const LISTS = [
        'faults' => 'ফল্টের তালিকা (জব কার্ড আর QC)',
        'places' => 'অংশ (Placement)',
        'fabrics' => 'কাপড়ের ধরন',
        'areas' => 'এলাকা',
        'jobs' => 'চাকরির ক্যাটাগরি',
    ];

    /**
     * @var array<string, list<string>>
     */
    public const DEFAULTS = [
        'faults' => ['Hole', 'Needle Mark', 'Needle Broken', 'Oil Spot', 'Ink Spot', 'Star Mark', 'Lycra Out', 'Patta (Barre)', 'Missing Yarn', 'Shade Up', 'Yarn Fault', 'Y/D Design', 'Foreign Fiber', 'Slab Yarn', 'Thick Thin', 'Sinker Mark'],
        'places' => ['Body', 'Neck Rib', 'Collar', 'Cuff', 'Hood', 'Placket', 'BNT (Back Neck Tape)', 'Sleeve'],
        'fabrics' => ['Single Jersey', '1×1 Rib', '2×1 Rib', 'Interlock', 'Pique', 'Fleece (3-Thread)', 'French Terry', 'Lycra Jersey', 'Flat Knit (Collar/Cuff)'],
        'areas' => ['গাজীপুর', 'কোনাবাড়ি', 'কাশিমপুর', 'সাভার', 'আশুলিয়া', 'নারায়ণগঞ্জ', 'টঙ্গী', 'চট্টগ্রাম'],
        'jobs' => ['নিটিং অপারেটর', 'নিটিং মাস্টার', 'মেকানিক', 'QC', 'স্টোর কিপার', 'হিসাব সহকারী'],
    ];

    /**
     * @var list<string>
     */
    protected $fillable = ['list', 'value'];
}
