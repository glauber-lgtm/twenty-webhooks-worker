// Types for Twenty CRM Webhook payloads and Facebook CAPI format

export interface TwentyWebhookPayload {
    targetUrl: string;
    eventName: string;
    objectMetadata: {
        id: string;
        nameSingular: string;
        namePlural: string;
    };
    workspaceId: string;
    webhookId: string;
    eventDate: string;
    record: {
        id: string;
        [key: string]: unknown;
    };
}

export interface TwentyPerson {
    id: string;
    name: {
        firstName: string;
        lastName: string;
    };
    emails: {
        primaryEmail: string;
        additionalEmails: string[];
    };
    phones: {
        primaryPhoneNumber: string;
        primaryPhoneCountryCode: string;
        additionalPhones: string[];
    };
    city?: string;
    jobTitle?: string;
    linkedinLink?: { url: string };
    createdAt: string;
    updatedAt: string;
    company?: {
        id: string;
        name: string;
    };
}

export interface TwentyOpportunity {
    id: string;
    name: string;
    amount?: {
        amountMicros: number;
        currencyCode: string;
    };
    stage: string;
    closeDate?: string;
    probability?: string;
    pointOfContact?: TwentyPerson;
    company?: {
        id: string;
        name: string;
    };
    createdAt: string;
    updatedAt: string;
}

export interface FacebookCAPIPayload {
    event_name: string;
    event_id: string;
    event_time: number;
    site_id: string;
    user_data: {
        email?: string;
        phone?: string;
        first_name?: string;
        last_name?: string;
        country?: string;
        city?: string;
    };
    custom_data?: {
        value?: number;
        currency?: string;
        content_name?: string;
        content_category?: string;
        [key: string]: unknown;
    };
}

export interface Env {
    TWENTY_API_URL: string;
    TWENTY_API_KEY: string;
    SITE_ID: string;
    ENDPOINTS?: string; // JSON array of endpoint URLs
    // Facebook Conversions API
    FB_PIXEL_ID: string;
    FB_ACCESS_TOKEN: string;
}

// Mapping from Twenty opportunity stages to Facebook CAPI events
// These match the stages configured in Twenty CRM (already using Facebook standard names)
export const STAGE_TO_EVENT: Record<string, string> = {
    // Estágios já no padrão Facebook
    'LEAD': 'Lead',
    'SCHEDULE': 'Schedule',
    'VIEWCONTENT': 'ViewContent',
    'INITIATECHECKOUT': 'InitiateCheckout',
    'PURCHASE': 'Purchase',
};
