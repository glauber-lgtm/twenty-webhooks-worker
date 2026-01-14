// Facebook CAPI Payload Formatter

import { TwentyPerson, TwentyOpportunity, FacebookCAPIPayload, STAGE_TO_EVENT } from './types';

export function formatPersonToCapiPayload(
    person: TwentyPerson,
    eventName: string,
    siteId: string
): FacebookCAPIPayload {
    const eventTime = Math.floor(Date.now() / 1000);
    const eventId = `${eventName}_${person.id}_${eventTime}`;

    return {
        event_name: eventName,
        event_id: eventId,
        event_time: eventTime,
        site_id: siteId,
        user_data: {
            email: person.emails?.primaryEmail?.toLowerCase(),
            phone: formatPhone(person.phones?.primaryPhoneCountryCode, person.phones?.primaryPhoneNumber),
            first_name: normalizeString(person.name?.firstName),
            last_name: normalizeString(person.name?.lastName),
            country: 'BR',
            city: normalizeString(person.city),
        },
        custom_data: {
            content_name: person.jobTitle,
            content_category: 'person',
        },
    };
}

export function formatOpportunityToCapiPayload(
    opportunity: TwentyOpportunity,
    person: TwentyPerson | null,
    siteId: string
): FacebookCAPIPayload {
    const eventName = STAGE_TO_EVENT[opportunity.stage?.toUpperCase()] || 'contact';
    const eventTime = Math.floor(Date.now() / 1000);
    const eventId = `${eventName}_${opportunity.id}_${eventTime}`;

    const payload: FacebookCAPIPayload = {
        event_name: eventName,
        event_id: eventId,
        event_time: eventTime,
        site_id: siteId,
        user_data: {},
        custom_data: {
            content_name: opportunity.name,
            content_category: 'opportunity',
        },
    };

    // Add person data if available
    if (person) {
        payload.user_data = {
            email: person.emails?.primaryEmail?.toLowerCase(),
            phone: formatPhone(person.phones?.primaryPhoneCountryCode, person.phones?.primaryPhoneNumber),
            first_name: normalizeString(person.name?.firstName),
            last_name: normalizeString(person.name?.lastName),
            country: 'BR',
            city: normalizeString(person.city),
        };
    }

    // Add value for purchase events
    if (opportunity.amount && eventName === 'purchase') {
        payload.custom_data!.value = opportunity.amount.amountMicros / 1000000;
        payload.custom_data!.currency = opportunity.amount.currencyCode || 'BRL';
    }

    return payload;
}

function formatPhone(countryCode?: string, phone?: string): string | undefined {
    if (!phone) return undefined;

    // Remove non-numeric characters
    const cleanPhone = phone.replace(/\D/g, '');

    // Add country code if needed
    if (countryCode) {
        return `+${countryCode.replace(/\D/g, '')}${cleanPhone}`;
    }

    // Default to Brazil if no country code
    if (!cleanPhone.startsWith('55')) {
        return `+55${cleanPhone}`;
    }

    return `+${cleanPhone}`;
}

function normalizeString(str?: string): string | undefined {
    if (!str) return undefined;

    // Remove accents and convert to lowercase
    return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}
