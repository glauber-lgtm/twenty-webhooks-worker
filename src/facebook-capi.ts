// Facebook Conversions API Client

import { Env } from './types';

interface FBEventData {
    event_name: string;
    event_time: number;
    event_id: string;
    action_source: 'system_generated' | 'website' | 'app' | 'other';
    user_data: {
        em?: string;      // SHA-256 hashed email
        ph?: string;      // SHA-256 hashed phone
        fn?: string;      // SHA-256 hashed first name
        ln?: string;      // SHA-256 hashed last name
        ct?: string;      // SHA-256 hashed city
        st?: string;      // SHA-256 hashed state
        zp?: string;      // SHA-256 hashed zipcode
        country?: string; // SHA-256 hashed country
        external_id?: string; // SHA-256 hashed external ID
    };
    custom_data?: {
        value?: number;
        currency?: string;
        content_name?: string;
        content_category?: string;
        order_id?: string;
        [key: string]: unknown;
    };
}

export interface FacebookCAPIRequest {
    data: FBEventData[];
}

export class FacebookCAPIClient {
    private pixelId: string;
    private accessToken: string;
    private apiVersion = 'v21.0';
    private baseUrl = 'https://graph.facebook.com';

    constructor(env: Env) {
        this.pixelId = env.FB_PIXEL_ID;
        this.accessToken = env.FB_ACCESS_TOKEN;
    }

    /**
     * Hash a string using SHA-256 (required by Facebook CAPI)
     */
    async hashData(data: string): Promise<string> {
        const normalized = data.toLowerCase().trim();
        const encoder = new TextEncoder();
        const dataBuffer = encoder.encode(normalized);
        const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    /**
     * Prepare user_data with SHA-256 hashing
     */
    async prepareUserData(userData: {
        email?: string;
        phone?: string;
        firstName?: string;
        lastName?: string;
        city?: string;
        state?: string;
        zipCode?: string;
        country?: string;
        externalId?: string;
    }): Promise<FBEventData['user_data']> {
        const result: FBEventData['user_data'] = {};

        if (userData.email) {
            result.em = await this.hashData(userData.email);
        }
        if (userData.phone) {
            // Remove non-numeric and hash
            const cleanPhone = userData.phone.replace(/\D/g, '');
            result.ph = await this.hashData(cleanPhone);
        }
        if (userData.firstName) {
            result.fn = await this.hashData(userData.firstName);
        }
        if (userData.lastName) {
            result.ln = await this.hashData(userData.lastName);
        }
        if (userData.city) {
            result.ct = await this.hashData(userData.city);
        }
        if (userData.state) {
            result.st = await this.hashData(userData.state);
        }
        if (userData.zipCode) {
            result.zp = await this.hashData(userData.zipCode);
        }
        if (userData.country) {
            result.country = await this.hashData(userData.country);
        }
        if (userData.externalId) {
            result.external_id = await this.hashData(userData.externalId);
        }

        return result;
    }

    /**
     * Send event to Facebook Conversions API
     */
    async sendEvent(event: FBEventData): Promise<{
        success: boolean;
        events_received?: number;
        messages?: string[];
        error?: string;
    }> {
        const url = `${this.baseUrl}/${this.apiVersion}/${this.pixelId}/events`;

        const payload: FacebookCAPIRequest = {
            data: [event],
        };

        console.log('📤 Sending to Facebook CAPI:', {
            url,
            event_name: event.event_name,
            event_id: event.event_id,
        });

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...payload,
                    access_token: this.accessToken,
                }),
            });

            const result = await response.json() as {
                events_received?: number;
                messages?: string[];
                error?: { message: string; code: number };
            };

            if (!response.ok) {
                console.error('❌ Facebook CAPI Error:', result);
                return {
                    success: false,
                    error: result.error?.message || `HTTP ${response.status}`,
                };
            }

            console.log('✅ Facebook CAPI Response:', result);
            return {
                success: true,
                events_received: result.events_received,
                messages: result.messages,
            };
        } catch (error) {
            console.error('❌ Facebook CAPI Request Failed:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }

    /**
     * Check if client is configured
     */
    isConfigured(): boolean {
        return Boolean(this.pixelId && this.accessToken);
    }
}
