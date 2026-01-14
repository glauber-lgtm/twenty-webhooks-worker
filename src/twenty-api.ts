// Twenty CRM API Client

import { TwentyPerson, TwentyOpportunity, Env } from './types';

export class TwentyAPIClient {
    private baseUrl: string;
    private apiKey: string;

    constructor(env: Env) {
        this.baseUrl = env.TWENTY_API_URL;
        this.apiKey = env.TWENTY_API_KEY;
    }

    private async request<T>(endpoint: string): Promise<T> {
        const response = await fetch(`${this.baseUrl}${endpoint}`, {
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error(`Twenty API error: ${response.status} ${response.statusText}`);
        }

        return response.json() as Promise<T>;
    }

    async getPerson(id: string): Promise<TwentyPerson> {
        return this.request<TwentyPerson>(`/rest/people/${id}`);
    }

    async getOpportunity(id: string): Promise<TwentyOpportunity> {
        return this.request<TwentyOpportunity>(`/rest/opportunities/${id}`);
    }

    async getCompany(id: string): Promise<{ id: string; name: string; domainName?: string }> {
        return this.request(`/rest/companies/${id}`);
    }
}
