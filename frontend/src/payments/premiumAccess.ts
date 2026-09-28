export const PDF_SIMPLIFY_FEATURE = "pdf_simplify" as const;
export type PremiumFeature = typeof PDF_SIMPLIFY_FEATURE;

export interface CreatePaymentResponse {
    payment_url: string;
    feature: string;
    state: string;
}

export interface PaymentStatusResponse {
    unlocked: boolean;
    feature?: string;
    status?: string;
    token?: string;
}

/**
 * Community build boundary.
 *
 * Premium implementations, payment-provider integration and entitlement
 * validation deliberately live outside this public repository. A commercial
 * distribution may replace this adapter at build/deployment time.
 */
export function readEntitlementToken(_feature: PremiumFeature): string | null {
    return null;
}

export function clearEntitlement(_feature: PremiumFeature): void {
    // No commercial entitlement is stored by the Community build.
}

export async function verifyFeatureAccess(_feature: PremiumFeature): Promise<boolean> {
    return false;
}

export async function createFeaturePayment(
    _feature: PremiumFeature,
): Promise<CreatePaymentResponse> {
    throw new Error("premium_not_available_in_community_build");
}

export async function consumePaymentReturn(): Promise<PaymentStatusResponse | null> {
    return null;
}
