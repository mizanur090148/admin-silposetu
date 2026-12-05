<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Factory;
use App\Models\FactoryMachine;
use App\Support\MachineCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class FactoryMachineController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $factoryId = $request->input('factory_id', 'all');
        $knitType = $request->input('knit_type', 'all');
        $statusType = $request->input('status_type', 'all');
        $broadcast = $request->input('broadcast_free', 'all');
        $perPage = min(max((int) $request->input('per_page', 15), 5), 100);

        $query = FactoryMachine::query()
            ->with('factory:id,code,name,area')
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('code', 'like', "%{$search}%")
                        ->orWhere('brand', 'like', "%{$search}%")
                        ->orWhere('spec_label', 'like', "%{$search}%")
                        ->orWhere('current_order_no', 'like', "%{$search}%")
                        ->orWhere('note', 'like', "%{$search}%")
                        ->orWhereHas('factory', function ($fq) use ($search): void {
                            $fq->where('name', 'like', "%{$search}%")
                                ->orWhere('code', 'like', "%{$search}%");
                        });
                });
            })
            ->when($factoryId !== 'all', function ($q) use ($factoryId): void {
                $q->where('factory_id', (int) $factoryId);
            })
            ->when($knitType !== 'all', function ($q) use ($knitType): void {
                $q->where('knit_type', $knitType);
            })
            ->when($statusType !== 'all', function ($q) use ($statusType): void {
                if ($statusType === 'run') {
                    $q->where('status', 'like', 'run%');
                } elseif ($statusType === 'down') {
                    $q->whereIn('status', ['down', 'maint']);
                } else {
                    $q->where('status', $statusType);
                }
            })
            ->when($broadcast !== 'all', function ($q) use ($broadcast): void {
                $q->where('broadcast_free', $broadcast === '1');
            });

        $machines = $query->orderBy('factory_id')->orderBy('code')->paginate($perPage)->withQueryString();

        $stats = [
            'total' => FactoryMachine::count(),
            'idle' => FactoryMachine::where('status', 'idle')->count(),
            'running' => FactoryMachine::where('status', 'like', 'run%')->count(),
            'waiting' => FactoryMachine::where('status', 'wait')->count(),
            'down' => FactoryMachine::whereIn('status', ['down', 'maint'])->count(),
            'broadcast_free' => FactoryMachine::where('broadcast_free', true)->count(),
            'total_capacity_kg' => (int) FactoryMachine::sum('daily_capacity_kg'),
        ];

        return Inertia::render('Admin/FactoryMachines/Index', [
            'machines' => $machines,
            'stats' => $stats,
            'factories' => Factory::orderBy('name')->get(['id', 'code', 'name']),
            'filters' => [
                'search' => $search,
                'factory_id' => $factoryId,
                'knit_type' => $knitType,
                'status_type' => $statusType,
                'broadcast_free' => $broadcast,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateMachine($request);
        $factoryId = (int) $validated['factory_id'];

        $machine = DB::transaction(function () use ($request, $validated, $factoryId): FactoryMachine {
            $factory = Factory::whereKey($factoryId)->lockForUpdate()->firstOrFail();

            $machine = FactoryMachine::create([
                'factory_id' => $factoryId,
                'code' => $validated['code'] ?? MachineCatalog::nextCode($factoryId, MachineCatalog::defaultPrefix($validated['knit_type'])),
                ...$this->attributes($request, $validated),
            ]);

            $factory->syncMachineCount();

            return $machine;
        });

        return back()->with('success', "Machine \"{$machine->code}\" added successfully.");
    }

    public function bulkStore(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'factory_id' => ['required', 'integer', 'exists:factories,id'],
            'count' => ['required', 'integer', 'min:1', 'max:50'],
            'prefix' => ['nullable', 'string', 'max:6', 'regex:/^[A-Za-z0-9]+$/'],
            'knit_type' => ['required', 'string', Rule::in(['c', 'f'])],
            'dia' => ['nullable', 'integer', 'min:4', 'max:120'],
            'gauge' => ['nullable', 'integer', 'min:3', 'max:60'],
            'brand' => ['nullable', 'string', 'max:100'],
            'broadcast_free' => ['boolean'],
            'free_from' => ['nullable', 'date'],
            'daily_capacity_kg' => ['nullable', 'integer', 'min:5', 'max:2000'],
            'rate_label' => ['nullable', 'string', 'max:60'],
            'supported_fabrics' => ['nullable', 'string', 'max:500'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $factoryId = (int) $validated['factory_id'];
        $knitType = $validated['knit_type'];
        $prefix = $validated['prefix'] ?? MachineCatalog::defaultPrefix($knitType);
        $dia = $validated['dia'] ?? ($knitType === 'c' ? MachineCatalog::CIRCULAR_DEFAULT_DIA : null);
        $attributes = $this->attributes($request, [
            ...$validated,
            'dia' => $dia,
            'gauge' => $validated['gauge'] ?? MachineCatalog::defaultGauge($knitType),
            'daily_capacity_kg' => $validated['daily_capacity_kg'] ?? MachineCatalog::defaultCapacityKg($knitType),
            'status' => 'idle',
            'free_from' => $request->boolean('broadcast_free') ? ($validated['free_from'] ?? null) : null,
        ]);

        DB::transaction(function () use ($factoryId, $prefix, $attributes, $validated): void {
            $factory = Factory::whereKey($factoryId)->lockForUpdate()->firstOrFail();

            for ($i = 0; $i < (int) $validated['count']; $i++) {
                FactoryMachine::create([
                    'factory_id' => $factoryId,
                    'code' => MachineCatalog::nextCode($factoryId, $prefix),
                    ...$attributes,
                ]);
            }

            $factory->syncMachineCount();
        });

        return back()->with('success', "{$validated['count']} machines ({$attributes['spec_label']}) added successfully.");
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $machine = FactoryMachine::findOrFail($id);
        $validated = $this->validateMachine($request, $machine);
        $previousFactoryId = (int) $machine->factory_id;

        DB::transaction(function () use ($request, $machine, $validated, $previousFactoryId): void {
            $machine->update([
                'factory_id' => $validated['factory_id'],
                'code' => $validated['code'] ?? $machine->code,
                ...$this->attributes($request, $validated),
            ]);

            if ($previousFactoryId !== (int) $machine->factory_id) {
                Factory::find($previousFactoryId)?->syncMachineCount();
                Factory::find($machine->factory_id)?->syncMachineCount();
            }
        });

        return back()->with('success', "Machine \"{$machine->code}\" updated successfully.");
    }

    public function toggleBroadcast(int $id): RedirectResponse
    {
        $machine = FactoryMachine::findOrFail($id);
        $broadcast = ! $machine->broadcast_free;
        $machine->update([
            'broadcast_free' => $broadcast,
            'free_from' => $broadcast ? ($machine->free_from ?? now()->toDateString()) : $machine->free_from,
        ]);

        $state = $machine->broadcast_free ? 'broadcast as free' : 'removed from free broadcast';

        return back()->with('success', "Machine \"{$machine->code}\" {$state}.");
    }

    public function destroy(int $id): RedirectResponse
    {
        $machine = FactoryMachine::findOrFail($id);
        $code = $machine->code;

        DB::transaction(function () use ($machine): void {
            $factory = Factory::find($machine->factory_id);
            $machine->delete();
            $factory?->syncMachineCount();
        });

        return back()->with('success', "Machine \"{$code}\" deleted.");
    }

    public function downloadTemplate(): StreamedResponse
    {
        return response()->streamDownload(function (): void {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['factory_code', 'code', 'knit_type', 'dia', 'gauge', 'spec_label', 'brand', 'status', 'daily_capacity_kg', 'rate_label', 'supported_fabrics', 'broadcast_free']);
            fputcsv($handle, ['f1', 'M-99', 'c', '30', '24', '30" × 24G', 'Pailung', 'idle', '190', '৳১৩–১৫ / kg', 'Single Jersey|1×1 Rib|Fleece', '1']);
            fclose($handle);
        }, 'factory-machines-template.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function importStore(Request $request): RedirectResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt', 'max:5120'],
        ]);

        $handle = fopen($request->file('file')->getRealPath(), 'r');
        if ($handle === false) {
            return back()->with('error', 'Unable to open uploaded CSV file.');
        }

        $header = fgetcsv($handle);
        if (! is_array($header)) {
            fclose($handle);

            return back()->with('error', 'CSV file is empty or invalid.');
        }

        $header = array_map(fn ($col): string => strtolower(trim(preg_replace('/^\xEF\xBB\xBF/', '', (string) $col))), $header);
        $factoriesByCode = Factory::pluck('id', 'code');

        $created = 0;
        $updated = 0;
        $failed = 0;
        $errors = [];
        $line = 1;
        $createdIn = [];

        while (($row = fgetcsv($handle)) !== false) {
            $line++;
            if (count(array_filter($row, fn ($v): bool => trim((string) $v) !== '')) === 0) {
                continue;
            }

            $assoc = [];
            foreach ($header as $idx => $key) {
                $assoc[$key] = trim((string) ($row[$idx] ?? ''));
            }

            $factoryCode = $assoc['factory_code'] ?? '';
            $machineCode = strtoupper($assoc['code'] ?? '');
            $factoryId = $factoriesByCode[$factoryCode] ?? null;

            if (! $factoryId || $machineCode === '') {
                $failed++;
                $errors[] = "Row {$line}: Valid factory_code and machine code are required.";

                continue;
            }

            try {
                $knitType = in_array($assoc['knit_type'] ?? 'c', ['c', 'f'], true) ? $assoc['knit_type'] : 'c';
                $dia = ($assoc['dia'] ?? '') !== '' ? (int) $assoc['dia'] : null;
                $gauge = max(1, (int) (($assoc['gauge'] ?? '') !== '' ? $assoc['gauge'] : MachineCatalog::defaultGauge($knitType)));
                $status = ($assoc['status'] ?? '') !== '' ? $assoc['status'] : 'idle';
                $broadcast = ($assoc['broadcast_free'] ?? '0') === '1' || $status === 'free';
                $fabrics = str_replace('|', ',', $assoc['supported_fabrics'] ?? '');

                $machine = FactoryMachine::updateOrCreate(
                    ['factory_id' => $factoryId, 'code' => $machineCode],
                    [
                        'knit_type' => $knitType,
                        'dia' => $dia,
                        'gauge' => $gauge,
                        'spec_label' => MachineCatalog::specLabel($knitType, $dia, $gauge, $assoc['spec_label'] ?? null),
                        'brand' => ($assoc['brand'] ?? '') !== '' ? $assoc['brand'] : null,
                        'status' => $status === 'free' ? 'idle' : $status,
                        'daily_capacity_kg' => max(1, (int) (($assoc['daily_capacity_kg'] ?? '') !== '' ? $assoc['daily_capacity_kg'] : MachineCatalog::defaultCapacityKg($knitType))),
                        'rate_label' => ($assoc['rate_label'] ?? '') !== '' ? $assoc['rate_label'] : null,
                        'supported_fabrics_json' => $this->parseFabrics($fabrics),
                        'broadcast_free' => $broadcast,
                    ]
                );

                if ($broadcast && ! $machine->free_from) {
                    $machine->update(['free_from' => now()->toDateString()]);
                }

                if ($machine->wasRecentlyCreated) {
                    $created++;
                    $createdIn[$factoryId] = true;
                } else {
                    $updated++;
                }
            } catch (Throwable $e) {
                $failed++;
                $errors[] = "Row {$line}: {$e->getMessage()}";
            }
        }

        fclose($handle);

        Factory::findMany(array_keys($createdIn))->each->syncMachineCount();

        return back()->with('success', "Machines imported: {$created} created, {$updated} updated, {$failed} failed.")
            ->with('importReport', [
                'created' => $created,
                'skipped' => $updated,
                'failed' => $failed,
                'errors' => array_slice($errors, 0, 20),
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateMachine(Request $request, ?FactoryMachine $machine = null): array
    {
        if ($request->filled('code')) {
            $request->merge(['code' => strtoupper(trim((string) $request->input('code')))]);
        }

        $uniqueCode = Rule::unique('factory_machines', 'code')->where('factory_id', $request->integer('factory_id'));
        if ($machine) {
            $uniqueCode->ignore($machine->id);
        }

        return $request->validate([
            'factory_id' => ['required', 'integer', 'exists:factories,id'],
            'code' => ['nullable', 'string', 'max:20', $uniqueCode],
            'knit_type' => ['required', 'string', Rule::in(['c', 'f'])],
            'dia' => ['nullable', 'integer', 'min:4', 'max:120'],
            'gauge' => ['required', 'integer', 'min:3', 'max:60'],
            'spec_label' => ['nullable', 'string', 'max:40'],
            'brand' => ['nullable', 'string', 'max:255'],
            'status' => ['required', 'string', 'max:50', 'regex:/^(idle|wait|down|maint|free|run(:.+)?)$/'],
            'current_order_no' => ['nullable', 'string', 'max:50'],
            'broadcast_free' => ['boolean'],
            'free_from' => ['nullable', 'date'],
            'daily_capacity_kg' => ['required', 'integer', 'min:5', 'max:2000'],
            'rate_label' => ['nullable', 'string', 'max:255'],
            'supported_fabrics' => ['nullable', 'string', 'max:500'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);
    }

    /**
     * Column values shared by single create, bulk create and update.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function attributes(Request $request, array $validated): array
    {
        $knitType = $validated['knit_type'];
        $dia = isset($validated['dia']) ? (int) $validated['dia'] : null;
        $gauge = (int) $validated['gauge'];
        $status = trim($validated['status']);
        $orderNo = $validated['current_order_no'] ?? null;
        $broadcast = $request->boolean('broadcast_free') || $status === 'free';

        if ($status === 'free') {
            $status = 'idle';
        } elseif ($status === 'run' && $orderNo) {
            $status = "run:{$orderNo}";
        } elseif (str_starts_with($status, 'run:') && ! $orderNo) {
            $orderNo = substr($status, 4);
        }

        return [
            'knit_type' => $knitType,
            'dia' => $dia,
            'gauge' => $gauge,
            'spec_label' => MachineCatalog::specLabel($knitType, $dia, $gauge, $validated['spec_label'] ?? null),
            'brand' => $validated['brand'] ?? null,
            'status' => $status,
            'current_order_no' => $orderNo,
            'broadcast_free' => $broadcast,
            'free_from' => $validated['free_from'] ?? ($broadcast ? now()->toDateString() : null),
            'daily_capacity_kg' => $validated['daily_capacity_kg'],
            'rate_label' => $validated['rate_label'] ?? null,
            'supported_fabrics_json' => $this->parseFabrics($validated['supported_fabrics'] ?? null),
            'note' => $validated['note'] ?? null,
        ];
    }

    /**
     * @return list<string>|null
     */
    private function parseFabrics(?string $input): ?array
    {
        $items = collect(explode(',', (string) $input))
            ->map(fn (string $v): string => trim($v))
            ->filter()
            ->values()
            ->all();

        return ! empty($items) ? $items : null;
    }
}
