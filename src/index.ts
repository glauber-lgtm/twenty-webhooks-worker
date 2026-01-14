// Twenty Webhooks Worker - Main Entry Point
// Receives webhooks from Twenty CRM and sends events to Facebook Conversions API

import { TwentyWebhookPayload, Env, STAGE_TO_EVENT } from './types';
import { TwentyAPIClient } from './twenty-api';
import { FacebookCAPIClient } from './facebook-capi';

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        // Handle CORS preflight
        if (request.method === 'OPTIONS') {
            return handleCORS();
        }

        const url = new URL(request.url);

        // Health check endpoint (GET)
        if (url.pathname === '/health') {
            return new Response(JSON.stringify({
                status: 'ok',
                timestamp: new Date().toISOString(),
                facebook_configured: Boolean(env.FB_PIXEL_ID && env.FB_ACCESS_TOKEN),
                twenty_configured: Boolean(env.TWENTY_API_URL && env.TWENTY_API_KEY),
            }), {
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Only accept POST for webhook
        if (request.method !== 'POST') {
            return new Response('Method not allowed', { status: 405 });
        }

        // Main webhook endpoint
        if (url.pathname === '/webhook' || url.pathname === '/') {
            try {
                const payload = await request.json() as TwentyWebhookPayload;
                console.log('📨 Received webhook:', payload.eventName, payload.objectMetadata?.nameSingular);

                const result = await processWebhook(payload, env);

                return new Response(JSON.stringify(result), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' },
                });
            } catch (error) {
                console.error('❌ Error processing webhook:', error);
                return new Response(JSON.stringify({
                    error: 'Failed to process webhook',
                    message: error instanceof Error ? error.message : 'Unknown error'
                }), {
                    status: 500,
                    headers: { 'Content-Type': 'application/json' },
                });
            }
        }

        return new Response('Not found', { status: 404 });
    },
};

interface ProcessResult {
    success: boolean;
    event_name: string;
    stage?: string;
    skipped?: boolean;
    skip_reason?: string;
    facebook_result?: {
        success: boolean;
        events_received?: number;
        error?: string;
    };
}

async function processWebhook(payload: TwentyWebhookPayload, env: Env): Promise<ProcessResult> {
    const objectType = payload.objectMetadata?.nameSingular;
    const eventName = payload.eventName;
    const recordId = payload.record?.id;

    // Only process opportunity events
    if (objectType !== 'opportunity') {
        console.log(`⏭️ Skipping non-opportunity event: ${objectType}`);
        return {
            success: true,
            event_name: eventName,
            skipped: true,
            skip_reason: `Object type ${objectType} not handled, only opportunity events trigger Facebook CAPI`,
        };
    }

    if (!recordId) {
        throw new Error('No record ID in webhook payload');
    }

    // Get the stage from the webhook payload
    const stage = (payload.record?.stage as string)?.toUpperCase();

    if (!stage) {
        console.log('⏭️ No stage in payload');
        return {
            success: true,
            event_name: eventName,
            skipped: true,
            skip_reason: 'No stage in payload',
        };
    }

    // Check if we should send an event for this stage
    const fbEventName = STAGE_TO_EVENT[stage];

    if (!fbEventName) {
        console.log(`⏭️ Stage ${stage} not configured for Facebook events`);
        return {
            success: true,
            event_name: eventName,
            stage: stage,
            skipped: true,
            skip_reason: `Stage ${stage} does not trigger Facebook event`,
        };
    }

    console.log(`🎯 Processing opportunity stage: ${stage} → Facebook event: ${fbEventName}`);

    // Initialize clients
    const twentyClient = new TwentyAPIClient(env);
    const facebookClient = new FacebookCAPIClient(env);

    // Fetch full opportunity data from Twenty API
    const opportunity = await twentyClient.getOpportunity(recordId);
    console.log('📋 Opportunity data:', opportunity.name, 'Stage:', opportunity.stage);

    // Try to get the associated person (point of contact)
    let person = null;
    if (opportunity.pointOfContact?.id) {
        try {
            person = await twentyClient.getPerson(opportunity.pointOfContact.id);
            console.log('👤 Person data:', person.name?.firstName, person.name?.lastName);
        } catch (e) {
            console.warn('⚠️ Could not fetch point of contact:', e);
        }
    }

    // Check if Facebook is configured
    if (!facebookClient.isConfigured()) {
        console.log('⚠️ Facebook CAPI not configured - logging event only');
        return {
            success: true,
            event_name: fbEventName,
            stage: stage,
            skipped: true,
            skip_reason: 'Facebook CAPI not configured (missing FB_PIXEL_ID or FB_ACCESS_TOKEN)',
        };
    }

    // Prepare user data with hashing
    const userData = await facebookClient.prepareUserData({
        email: person?.emails?.primaryEmail,
        phone: person?.phones?.primaryPhoneNumber
            ? `${person.phones.primaryPhoneCountryCode || '55'}${person.phones.primaryPhoneNumber}`
            : undefined,
        firstName: person?.name?.firstName,
        lastName: person?.name?.lastName,
        city: person?.city,
        country: 'br',
        externalId: person?.id || opportunity.id,
    });

    // Build the Facebook event
    const eventTime = Math.floor(Date.now() / 1000);
    const eventId = `${fbEventName}_${opportunity.id}_${eventTime}`;

    const fbEvent = {
        event_name: fbEventName,
        event_time: eventTime,
        event_id: eventId,
        action_source: 'system_generated' as const,
        user_data: userData,
        custom_data: {
            content_name: opportunity.name,
            content_category: 'opportunity',
            order_id: opportunity.id,
            ...(opportunity.amount && fbEventName === 'Purchase' ? {
                value: opportunity.amount.amountMicros / 1000000,
                currency: opportunity.amount.currencyCode || 'BRL',
            } : {}),
        },
    };

    // Send to Facebook
    const fbResult = await facebookClient.sendEvent(fbEvent);

    return {
        success: fbResult.success,
        event_name: fbEventName,
        stage: stage,
        facebook_result: fbResult,
    };
}

function handleCORS(): Response {
    return new Response(null, {
        status: 204,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
        },
    });
}
