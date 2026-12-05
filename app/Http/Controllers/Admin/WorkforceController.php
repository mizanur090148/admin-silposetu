<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Bill;
use App\Models\DeliveryChallan;
use App\Models\Employee;
use App\Models\Factory;
use App\Models\FactoryAttendance;
use App\Models\FactoryMachine;
use App\Models\MessageThread;
use App\Models\Party;
use App\Models\SubcontractOrder;
use App\Support\EmployeeCatalog;
use App\Support\Phone;
use App\Support\VendorAccess;
use Closure;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WorkforceController extends Controller
{
    public function index(Request $request): Response
    {
        $tab = (string) $request->input('tab', 'employees');
        if (! in_array($tab, ['employees', 'attendance', 'parties'], true)) {
            $tab = 'employees';
        }

        $search = trim((string) $request->input('search', ''));
        $factoryId = (string) $request->input('factory_id', 'all');
        $employeeType = (string) $request->input('employee_type', 'all');
        $shift = (string) $request->input('shift', 'all');
        $status = (string) $request->input('status', 'all');
        $attendanceDate = (string) $request->input('attendance_date', '');
        $partyType = (string) $request->input('party_type', 'all');
        $perPage = min(max((int) $request->input('per_page', 15), 5), 100);

        $employees = Employee::query()
            ->with('factory:id,code,name')
            ->when($factoryId !== 'all', function ($q) use ($factoryId): void {
                $q->where('factory_id', (int) $factoryId);
            })
            ->when($employeeType !== 'all', function ($q) use ($employeeType): void {
                $q->where('employee_type', $employeeType);
            })
            ->when($shift !== 'all', function ($q) use ($shift): void {
                $q->where('shift', $shift);
            })
            ->when($status !== 'all', function ($q) use ($status): void {
                $q->where('status', $status);
            })
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('id_no', 'like', "%{$search}%")
                        ->orWhere('mobile', 'like', "%{$search}%")
                        ->orWhere('designation', 'like', "%{$search}%")
                        ->orWhere('machine_assigned', 'like', "%{$search}%");
                });
            })
            ->latest('id')
            ->paginate($perPage, ['*'], 'emp_page')
            ->withQueryString();

        $attendances = FactoryAttendance::query()
            ->with('factory:id,code,name')
            ->when($factoryId !== 'all', function ($q) use ($factoryId): void {
                $q->where('factory_id', (int) $factoryId);
            })
            ->when($shift !== 'all', function ($q) use ($shift): void {
                $q->where('shift', $shift);
            })
            ->when($attendanceDate !== '', function ($q) use ($attendanceDate): void {
                $q->whereDate('attendance_date', $attendanceDate);
            })
            ->when($status !== 'all', function ($q) use ($status): void {
                $q->where('status', $status);
            })
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('worker_name', 'like', "%{$search}%")
                        ->orWhere('role_type', 'like', "%{$search}%")
                        ->orWhere('note', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('attendance_date')
            ->latest('id')
            ->paginate($perPage, ['*'], 'att_page')
            ->withQueryString();

        $parties = Party::query()
            ->with('factory:id,code,name')
            ->withCount('subcontractOrders')
            ->when($factoryId !== 'all', function ($q) use ($factoryId): void {
                $q->where('factory_id', (int) $factoryId);
            })
            ->when($partyType !== 'all', function ($q) use ($partyType): void {
                $q->where('type', $partyType);
            })
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%")
                        ->orWhere('contact_person', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->latest('id')
            ->paginate($perPage, ['*'], 'party_page')
            ->withQueryString();

        VendorAccess::attachLogins($parties->getCollection());

        $summary = [
            'total_employees' => Employee::count(),
            'active_employees' => Employee::where('status', 'active')->count(),
            'operators' => Employee::where('employee_type', 'operator')->count(),
            'attendance_records' => FactoryAttendance::count(),
            'present_attendance' => FactoryAttendance::whereIn('status', ['present', 'overtime'])->count(),
            'total_parties' => Party::count(),
            'active_parties' => Party::where('is_active', true)->count(),
            'on_leave_employees' => Employee::where('status', 'on_leave')->count(),
            'daily_wage_pool_tk' => (float) Employee::where('status', 'active')->sum('daily_wage'),
            'basic_salary_pool_tk' => (float) Employee::where('status', 'active')->sum('basic_salary'),
            'monthly_payroll_tk' => $this->monthlyPayroll(),
        ];

        return Inertia::render('Admin/Workforce/Index', [
            'tab' => $tab,
            'employees' => $employees,
            'attendances' => $attendances,
            'parties' => $parties,
            'summary' => $summary,
            'factories' => Factory::orderBy('name')->get(['id', 'code', 'name']),
            'employeeRoster' => Employee::orderBy('name')->get(['id', 'factory_id', 'name', 'employee_type', 'shift', 'daily_wage']),
            'machines' => FactoryMachine::orderBy('code')->get(['id', 'factory_id', 'code', 'spec_label']),
            'filters' => [
                'search' => $search,
                'factory_id' => $factoryId,
                'employee_type' => $employeeType,
                'shift' => $shift,
                'status' => $status,
                'attendance_date' => $attendanceDate,
                'party_type' => $partyType,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function storeEmployee(Request $request): RedirectResponse
    {
        $validated = $this->validateEmployee($request);
        $factoryId = (int) $validated['factory_id'];
        $type = $validated['employee_type'];

        $employee = DB::transaction(function () use ($validated, $factoryId, $type): Employee {
            Factory::whereKey($factoryId)->lockForUpdate()->first();

            return Employee::create([
                ...$validated,
                'id_no' => $validated['id_no'] ?? EmployeeCatalog::nextIdNo($factoryId, $type),
                'designation' => $validated['designation'] ?? EmployeeCatalog::TYPES[$type]['label'],
                'daily_wage' => $validated['daily_wage'] ?? 0,
                'basic_salary' => $validated['basic_salary'] ?? 0,
                'joining_date' => $validated['joining_date'] ?? now()->toDateString(),
            ]);
        });

        return back()->with('success', "Employee \"{$employee->name}\" ({$employee->id_no}) added.");
    }

    public function updateEmployee(Request $request, int $id): RedirectResponse
    {
        $employee = Employee::findOrFail($id);
        $validated = $this->validateEmployee($request, $employee);
        $factoryId = (int) $validated['factory_id'];
        $type = $validated['employee_type'];

        $employee->update([
            ...$validated,
            'id_no' => $validated['id_no']
                ?? ($employee->id_no ?: EmployeeCatalog::nextIdNo($factoryId, $type)),
            'daily_wage' => array_key_exists('daily_wage', $validated) ? ($validated['daily_wage'] ?? 0) : $employee->daily_wage,
            'basic_salary' => array_key_exists('basic_salary', $validated) ? ($validated['basic_salary'] ?? 0) : $employee->basic_salary,
            'joining_date' => $validated['joining_date'] ?? $employee->joining_date,
        ]);

        return back()->with('success', "Employee \"{$employee->name}\" updated.");
    }

    public function destroyEmployee(int $id): RedirectResponse
    {
        $employee = Employee::findOrFail($id);
        $name = $employee->name;
        $employee->delete();

        return back()->with('success', "Employee \"{$name}\" removed.");
    }

    public function storeAttendance(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'factory_id' => ['required', 'integer', 'exists:factories,id'],
            'worker_name' => ['required', 'string', 'max:100'],
            'role_type' => ['required', 'string', 'max:40'],
            'shift' => ['required', 'string', 'max:10'],
            'status' => ['required', 'string', Rule::in(['present', 'absent', 'late', 'leave', 'overtime'])],
            'attendance_date' => ['required', 'date'],
            'in_time' => ['nullable', 'string', 'max:20'],
            'out_time' => ['nullable', 'string', 'max:20'],
            'overtime_hours' => ['nullable', 'numeric', 'min:0', 'max:24'],
            'daily_wage_tk' => ['nullable', 'numeric', 'min:0'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        FactoryAttendance::updateOrCreate(
            [
                'factory_id' => (int) $validated['factory_id'],
                'worker_name' => trim($validated['worker_name']),
                'attendance_date' => $validated['attendance_date'],
                'shift' => $validated['shift'],
            ],
            [
                'role_type' => $validated['role_type'],
                'status' => $validated['status'],
                'in_time' => $validated['in_time'] ?? ($validated['status'] === 'present' ? '08:00 AM' : null),
                'out_time' => $validated['out_time'] ?? ($validated['status'] === 'present' ? '05:00 PM' : null),
                'overtime_hours' => (float) ($validated['overtime_hours'] ?? 0),
                'daily_wage_tk' => (float) ($validated['daily_wage_tk'] ?? 550),
                'note' => $validated['note'] ?? null,
            ]
        );

        return back()->with('success', "Attendance logged for {$validated['worker_name']}.");
    }

    public function destroyAttendance(int $id): RedirectResponse
    {
        $att = FactoryAttendance::findOrFail($id);
        $worker = $att->worker_name;
        $att->delete();

        return back()->with('success', "Attendance entry for {$worker} deleted.");
    }

    public function storeParty(Request $request): RedirectResponse
    {
        $factoryId = $request->integer('factory_id');
        $validated = $request->validate([
            'factory_id' => ['required', 'integer', 'exists:factories,id'],
            'code' => [
                'nullable',
                'string',
                'max:40',
                Rule::unique('parties', 'code')->where('factory_id', $factoryId),
            ],
            'name' => ['required', 'string', 'max:255', $this->uniquePartyName($factoryId)],
            'type' => ['required', 'string', Rule::in(['ven', 'sup'])],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'string', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'bin_tin' => ['nullable', 'string', 'max:50'],
            'default_rate_tk' => ['nullable', 'numeric', 'min:0'],
            'payment_terms' => ['nullable', 'string', 'max:255'],
            'opening_balance' => ['nullable', 'numeric'],
            'is_active' => ['boolean'],
        ]);

        $code = trim((string) ($validated['code'] ?? ''));
        if ($code === '') {
            $code = 'p'.substr((string) time(), -6).random_int(10, 99);
        }

        Party::create([
            'factory_id' => $validated['factory_id'],
            'code' => $code,
            'name' => $validated['name'],
            'type' => $validated['type'],
            'contact_person' => $validated['contact_person'] ?? null,
            'phone' => $this->partyPhone($validated['phone'] ?? null),
            'email' => $validated['email'] ?? null,
            'address' => $validated['address'] ?? null,
            'bin_tin' => $validated['bin_tin'] ?? null,
            'default_rate_tk' => $validated['default_rate_tk'] ?? 0,
            'payment_terms' => ! empty($validated['payment_terms']) ? $validated['payment_terms'] : 'বিলের ৩০ দিনের মধ্যে',
            'opening_balance' => $validated['opening_balance'] ?? 0,
            'added_date' => now()->toDateString(),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return back()->with('success', "Party \"{$validated['name']}\" added.");
    }

    public function updateParty(Request $request, int $id): RedirectResponse
    {
        $party = Party::findOrFail($id);
        $factoryId = $request->integer('factory_id');

        $validated = $request->validate([
            'factory_id' => [
                'required',
                'integer',
                'exists:factories,id',
                function (string $attribute, mixed $value, Closure $fail) use ($party): void {
                    if ((int) $value !== (int) $party->factory_id && $party->subcontractOrders()->exists()) {
                        $fail('This party has orders and cannot be moved to another factory.');
                    }
                },
            ],
            'code' => [
                'required',
                'string',
                'max:40',
                Rule::unique('parties', 'code')->where('factory_id', $factoryId)->ignore($party->id),
            ],
            'name' => ['required', 'string', 'max:255', $this->uniquePartyName($factoryId, $party)],
            'type' => ['required', 'string', Rule::in(['ven', 'sup'])],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'string', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'bin_tin' => ['nullable', 'string', 'max:50'],
            'default_rate_tk' => ['nullable', 'numeric', 'min:0'],
            'payment_terms' => ['nullable', 'string', 'max:255'],
            'opening_balance' => ['nullable', 'numeric'],
            'is_active' => ['boolean'],
        ]);

        $oldCode = $party->code;
        $newCode = trim($validated['code']);

        DB::transaction(function () use ($party, $validated, $request, $oldCode, $newCode): void {
            $party->update([
                'factory_id' => $validated['factory_id'],
                'code' => $newCode,
                'name' => $validated['name'],
                'type' => $validated['type'],
                'contact_person' => $validated['contact_person'] ?? null,
                'phone' => $this->partyPhone($validated['phone'] ?? null),
                'email' => $validated['email'] ?? null,
                'address' => $validated['address'] ?? null,
                'bin_tin' => $validated['bin_tin'] ?? null,
                'default_rate_tk' => $validated['default_rate_tk'] ?? 0,
                'payment_terms' => ! empty($validated['payment_terms']) ? $validated['payment_terms'] : $party->payment_terms,
                'opening_balance' => $validated['opening_balance'] ?? $party->opening_balance,
                'is_active' => $request->boolean('is_active', true),
            ]);

            if ($oldCode !== $newCode) {
                $this->renamePartyCode($party, $oldCode, $newCode);
            }
        });

        return back()->with('success', "Party \"{$party->name}\" updated.");
    }

    public function toggleParty(int $id): RedirectResponse
    {
        $party = Party::findOrFail($id);
        $party->update(['is_active' => ! $party->is_active]);

        return back()->with('success', "Party \"{$party->name}\" status updated.");
    }

    public function destroyParty(int $id): RedirectResponse
    {
        $party = Party::findOrFail($id);
        $name = $party->name;
        $party->delete();

        return back()->with('success', "Party \"{$name}\" removed.");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateEmployee(Request $request, ?Employee $employee = null): array
    {
        if ($request->filled('id_no')) {
            $request->merge(['id_no' => strtoupper(trim((string) $request->input('id_no')))]);
        }

        // Records saved before the KnitKhata lists were introduced keep their current value.
        $types = array_filter([...array_keys(EmployeeCatalog::TYPES), $employee?->employee_type]);
        $shifts = array_filter([...EmployeeCatalog::SHIFTS, $employee?->shift]);

        $uniqueIdNo = Rule::unique('employees', 'id_no')
            ->where('factory_id', $request->integer('factory_id'))
            ->whereNull('deleted_at');

        if ($employee) {
            $uniqueIdNo->ignore($employee->id);
        }

        $idNoUnchanged = $employee
            && strtoupper((string) $employee->id_no) === $request->input('id_no')
            && (int) $employee->factory_id === $request->integer('factory_id');

        return $request->validate([
            'factory_id' => ['required', 'integer', 'exists:factories,id'],
            'employee_type' => ['required', 'string', Rule::in($types)],
            'id_no' => ['nullable', 'string', 'max:50', ...($idNoUnchanged ? [] : [$uniqueIdNo])],
            'name' => ['required', 'string', 'max:120'],
            'mobile' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'designation' => ['nullable', 'string', 'max:80'],
            'shift' => ['required', 'string', Rule::in($shifts)],
            'machine_assigned' => ['nullable', 'string', 'max:50'],
            'daily_wage' => ['nullable', 'numeric', 'min:0', 'max:50000'],
            'basic_salary' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'joining_date' => ['nullable', 'date'],
            'status' => ['required', 'string', Rule::in(EmployeeCatalog::STATUSES)],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);
    }

    /**
     * Basic salary when set, otherwise the daily wage over a working month.
     */
    private function monthlyPayroll(): float
    {
        return (float) Employee::where('status', 'active')
            ->get(['daily_wage', 'basic_salary'])
            ->sum(fn (Employee $employee): float => (float) $employee->basic_salary > 0
                ? (float) $employee->basic_salary
                : (float) $employee->daily_wage * EmployeeCatalog::WORKING_DAYS_PER_MONTH);
    }

    private function uniquePartyName(int $factoryId, ?Party $party = null): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) use ($factoryId, $party): void {
            $name = mb_strtolower(trim((string) $value));
            $unchanged = $party
                && (int) $party->factory_id === $factoryId
                && mb_strtolower(trim($party->name)) === $name;

            if ($unchanged) {
                return;
            }

            $taken = Party::where('factory_id', $factoryId)
                ->when($party, fn ($q) => $q->whereKeyNot($party->id))
                ->whereRaw('LOWER(name) = ?', [$name])
                ->exists();

            if ($taken) {
                $fail('This factory already has a party with that name.');
            }
        };
    }

    private function partyPhone(?string $phone): ?string
    {
        $normalized = Phone::normalize($phone);

        return $normalized !== '' ? $normalized : null;
    }

    /**
     * Ledger documents point at a party by its code.
     */
    private function renamePartyCode(Party $party, string $oldCode, string $newCode): void
    {
        $factoryCode = Factory::whereKey($party->factory_id)->value('code');

        SubcontractOrder::withTrashed()
            ->where('factory_id', $party->factory_id)
            ->where('party_code', $oldCode)
            ->update(['party_code' => $newCode]);

        foreach ([Bill::class, DeliveryChallan::class, MessageThread::class] as $model) {
            $model::query()
                ->where('factory_code', $factoryCode)
                ->where('party_code', $oldCode)
                ->update(['party_code' => $newCode]);
        }
    }
}
