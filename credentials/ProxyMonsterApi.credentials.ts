import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ProxyMonsterApi implements ICredentialType {
	name = 'proxyMonsterApi';

	displayName = 'proxy.monster API';

	icon: Icon = {
		light: 'file:../icons/proxymonster.svg',
		dark: 'file:../icons/proxymonster.dark.svg',
	};

	documentationUrl = 'https://github.com/proxy-monster/docs/blob/main/docs/authentication.md';

	properties: INodeProperties[] = [
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Token from dashboard.proxy.monster → Developers → API tokens (starts with pm_live_). Scope "read" is enough to list; "orders" is needed to buy, renew or top up.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials?.apiToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://dashboard.proxy.monster/api/v1',
			url: '/account',
			method: 'GET',
		},
	};
}
