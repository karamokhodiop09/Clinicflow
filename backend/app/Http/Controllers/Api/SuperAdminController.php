<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Clinic;
use App\Models\Invoice;
use App\Models\Organization;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\SubscriptionAddon;
use App\Models\SubscriptionPlan;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SuperAdminController extends Controller
{
    private function ensureSuperAdmin(Request $request): void
    {
        abort_unless($request->user()?->role === 'super_admin', 403, 'Accès réservé au Super Administrateur ClinicFlow.');
    }

    public function dashboard(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);

        $orgs = Organization::withCount(['clinics', 'users'])->with('activeSubscription.plan')->get();
        $activeOrgs = $orgs->where('status', 'active')->count();
        $mrr = Subscription::where('status', 'active')->sum('total_fcfa');
        $pendingPayments = Payment::whereIn('status', ['pending', 'pending_verification'])->count();

        $months = ['Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
        $revenueSeries = [];
        foreach ($months as $i => $m) {
            $revenueSeries[] = ['month' => $m, 'revenue' => max($mrr, 40000) * ($i + 1) / 3];
        }

        return response()->json([
            'kpis' => [
                'total_organizations' => $orgs->count(),
                'active_organizations' => $activeOrgs,
                'total_clinics' => Clinic::count(),
                'mrr_fcfa' => (int) $mrr,
                'pending_payments' => $pendingPayments,
            ],
            'revenue_series' => $revenueSeries,
            'recent_organizations' => $orgs->take(5)->map(fn (Organization $o) => [
                'id' => $o->id,
                'name' => $o->name,
                'slug' => $o->slug,
                'city' => $o->city,
                'status' => $o->status,
                'clinics_count' => $o->clinics_count,
            ])->values(),
            'pending_payment_list' => Payment::with(['organization', 'verifier'])
                ->whereIn('status', ['pending', 'pending_verification'])
                ->orderByDesc('created_at')
                ->limit(5)
                ->get()
                ->map(fn (Payment $p) => $p->toApiArray()),
        ]);
    }

    public function organizations(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);

        // Strictly administrative & billing metadata — NO medical records exposed!
        $orgs = Organization::withCount(['clinics', 'users'])
            ->with('activeSubscription.plan')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Organization $o) => [
                'id' => $o->id,
                'name' => $o->name,
                'slug' => $o->slug,
                'email' => $o->email,
                'phone' => $o->phone,
                'city' => $o->city,
                'status' => $o->status,
                'clinics_count' => $o->clinics_count,
                'users_count' => $o->users_count,
                'active_subscription' => $o->activeSubscription?->toApiArray(),
            ]);

        return response()->json(['organizations' => $orgs]);
    }

    public function updateOrgStatus(Request $request, int $id): JsonResponse
    {
        $this->ensureSuperAdmin($request);
        $data = $request->validate(['status' => ['required', 'in:active,suspended,grace,expired']]);
        $org = Organization::findOrFail($id);
        $org->update(['status' => $data['status']]);

        // Medical data is NEVER deleted on suspension.
        AuditLogService::log($request->user(), 'organization.status_changed', 'organization', $org->id, "Statut organisation {$org->name} -> {$data['status']}", $org->id, null, $request);

        return response()->json(['organization' => $org]);
    }

    public function subscriptions(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);
        $subs = Subscription::with(['organization', 'plan'])->orderByDesc('id')->get()->map(fn (Subscription $s) => $s->toApiArray());
        return response()->json(['subscriptions' => $subs]);
    }

    public function payments(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);
        $payments = Payment::with(['organization', 'verifier'])->orderByDesc('created_at')->get()->map(fn (Payment $p) => $p->toApiArray());
        $invoices = Invoice::with('organization')->orderByDesc('issued_at')->get()->map(fn (Invoice $i) => $i->toApiArray());
        return response()->json(['payments' => $payments, 'invoices' => $invoices]);
    }

    public function verifyPayment(Request $request, int $id): JsonResponse
    {
        $this->ensureSuperAdmin($request);
        $data = $request->validate(['decision' => ['required', 'in:approve,reject']]);
        $payment = Payment::with(['subscription', 'organization'])->findOrFail($id);

        if ($data['decision'] === 'approve') {
            $payment->update([
                'status' => 'confirmed',
                'verified_by' => $request->user()->id,
                'paid_at' => now(),
            ]);

            $sub = $payment->subscription;
            $newPlanId = $payment->target_plan_id ?: $sub->plan_id;
            $plan = SubscriptionPlan::findOrFail($newPlanId);

            $sub->update([
                'plan_id' => $plan->id,
                'amount_fcfa' => $plan->price_fcfa,
                'total_fcfa' => $plan->price_fcfa + $sub->addons_amount_fcfa,
                'status' => 'active',
                'starts_at' => now()->toDateString(),
                'expires_at' => now()->addMonth()->toDateString(),
                'grace_ends_at' => now()->addMonth()->addDays(7)->toDateString(),
            ]);

            $payment->organization->update(['status' => 'active']);

            Invoice::create([
                'organization_id' => $payment->organization_id,
                'payment_id' => $payment->id,
                'invoice_number' => 'FAC-' . date('Y') . '-' . str_pad((string) (Invoice::count() + 1), 4, '0', STR_PAD_LEFT),
                'amount_fcfa' => $payment->amount_fcfa,
                'status' => 'paid',
                'description' => "Abonnement ClinicFlow {$plan->name} (1 mois)",
                'issued_at' => now(),
            ]);

            AuditLogService::log($request->user(), 'payment.confirmed', 'payment', $payment->id, "Validation paiement {$payment->reference} et activation abonnement {$payment->organization->name}", $payment->organization_id, null, $request);
        } else {
            $payment->update([
                'status' => 'rejected',
                'verified_by' => $request->user()->id,
            ]);
            AuditLogService::log($request->user(), 'payment.rejected', 'payment', $payment->id, "Refus paiement {$payment->reference}", $payment->organization_id, null, $request);
        }

        return response()->json(['payment' => $payment->fresh()->toApiArray()]);
    }

    public function plans(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);
        return response()->json([
            'plans' => SubscriptionPlan::orderBy('price_fcfa')->get(),
            'addons' => SubscriptionAddon::all(),
        ]);
    }

    public function auditLogs(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);
        $logs = AuditLog::with(['organization', 'clinic'])
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (AuditLog $l) => $l->toApiArray());

        return response()->json(['logs' => $logs]);
    }
}
