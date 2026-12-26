<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\SubscriptionAddon;
use App\Models\SubscriptionPlan;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SubscriptionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $orgId = $request->user()->organization_id;

        $subscription = Subscription::with(['organization', 'plan'])
            ->where('organization_id', $orgId)
            ->latest('id')
            ->first();

        $payments = Payment::with(['organization', 'verifier'])
            ->where('organization_id', $orgId)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Payment $p) => $p->toApiArray());

        $invoices = Invoice::with('organization')
            ->where('organization_id', $orgId)
            ->orderByDesc('issued_at')
            ->get()
            ->map(fn (Invoice $i) => $i->toApiArray());

        return response()->json([
            'subscription' => $subscription?->toApiArray(),
            'plans' => SubscriptionPlan::where('is_active', true)->orderBy('price_fcfa')->get(),
            'addons' => SubscriptionAddon::where('is_active', true)->get(),
            'payments' => $payments,
            'invoices' => $invoices,
        ]);
    }

    public function storePayment(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'plan_id' => ['required', 'exists:subscription_plans,id'],
            'method' => ['required', 'in:wave,orange_money,card,bank_transfer,manual'],
            'provider_transaction_id' => ['required', 'string', 'max:120'],
            'proof_note' => ['nullable', 'string', 'max:500'],
        ]);

        $plan = SubscriptionPlan::findOrFail((int) $data['plan_id']);
        $sub = Subscription::where('organization_id', $user->organization_id)->latest('id')->firstOrFail();

        $ref = 'PAY-' . strtoupper(Str::random(8));

        // Security rule: never activate automatically on a client screenshot alone — always verify transaction!
        $payment = Payment::create([
            'organization_id' => $user->organization_id,
            'subscription_id' => $sub->id,
            'target_plan_id' => $plan->id,
            'reference' => $ref,
            'method' => $data['method'],
            'amount_fcfa' => $plan->price_fcfa,
            'status' => 'pending_verification',
            'provider_transaction_id' => $data['provider_transaction_id'],
            'proof_note' => $data['proof_note'] ?? null,
        ]);

        AuditLogService::log(
            $user,
            'payment.submitted',
            'payment',
            $payment->id,
            "Soumission paiement {$ref} ({$plan->name} - {$plan->price_fcfa} FCFA via {$data['method']})",
            $user->organization_id,
            $user->clinic_id,
            $request
        );

        return response()->json([
            'payment' => $payment->toApiArray(),
            'message' => 'Paiement enregistré. Il sera activé après vérification fiable de la transaction.',
        ], 201);
    }
}
