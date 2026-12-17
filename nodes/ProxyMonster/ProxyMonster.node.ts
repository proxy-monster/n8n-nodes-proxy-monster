import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import {
	IDEMPOTENCY_HEADER,
	PRODUCTS,
	idempotencyField,
	listFields,
	orderSpecFields,
} from './shared';

const SERVICE_STATUSES = [
	'active',
	'cancelled',
	'expired',
	'failed',
	'pending',
	'preparing',
	'provisioning',
	'suspended',
].map((s) => ({ name: s.charAt(0).toUpperCase() + s.slice(1), value: s }));

const show = (resource: string, operation: string[]) => ({
	show: { resource: [resource], operation },
});

const serviceId = (operations: string[]) => ({
	displayName: 'Service ID',
	name: 'serviceId',
	type: 'string' as const,
	required: true,
	default: '',
	description: 'ID of the service, as returned by Service → Get Many',
	displayOptions: show('service', operations),
});

export class ProxyMonster implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'proxy.monster',
		name: 'proxyMonster',
		icon: {
			light: 'file:../../icons/proxymonster.svg',
			dark: 'file:../../icons/proxymonster.dark.svg',
		},
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Buy and manage residential, ISP, datacenter and IPv6 proxies, and generate proxy lines',
		defaults: { name: 'proxy.monster' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'proxyMonsterApi', required: true }],
		requestDefaults: {
			baseURL: 'https://dashboard.proxy.monster/api/v1',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Account', value: 'account' },
					{ name: 'Order', value: 'order' },
					{ name: 'Product', value: 'product' },
					{ name: 'Quote', value: 'quote' },
					{ name: 'Service', value: 'service' },
					{ name: 'Usage', value: 'usage' },
				],
				default: 'service',
			},

			// ── Account ─────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['account'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get the account',
						description: 'Get the account linked to the API token',
						routing: { request: { method: 'GET', url: '/account' } },
					},
					{
						name: 'Get Balance',
						value: 'getBalance',
						action: 'Get the account balance',
						description: 'Get the balance available to pay orders',
						routing: { request: { method: 'GET', url: '/account/balance' } },
					},
				],
				default: 'get',
			},

			// ── Product ─────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['product'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get a product',
						description: 'Get one product with its prices, durations and countries',
						routing: {
							request: { method: 'GET', url: '=/products/{{ $parameter.productId }}' },
						},
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many products',
						description: 'List the proxy products with their public prices',
						routing: {
							request: { method: 'GET', url: '/products' },
							output: { postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }] },
						},
					},
				],
				default: 'getAll',
			},
			{
				displayName: 'Product',
				name: 'productId',
				type: 'options',
				required: true,
				options: PRODUCTS,
				default: 'residential',
				displayOptions: show('product', ['get']),
			},

			// ── Quote ───────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['quote'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Quote an order',
						description:
							'Compute the exact price of a configuration and whether the balance covers it. Never buys anything.',
						routing: { request: { method: 'POST', url: '/quotes' } },
					},
				],
				default: 'create',
			},
			...orderSpecFields('quote', 'create'),
			{
				displayName: 'Additional Fields',
				name: 'quoteOptions',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: show('quote', ['create']),
				options: [
					{
						displayName: 'Promo Code',
						name: 'promoCode',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'promo_code' } },
					},
				],
			},

			// ── Order ───────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['order'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Place an order',
						description: 'Buy proxies, paid from the account balance (token scope "orders")',
						routing: {
							request: {
								method: 'POST',
								url: '/orders',
								headers: { 'Idempotency-Key': IDEMPOTENCY_HEADER },
							},
						},
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get an order',
						routing: {
							request: {
								method: 'GET',
								url: '=/orders/{{ encodeURIComponent($parameter.orderId) }}',
							},
						},
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many orders',
						routing: {
							request: { method: 'GET', url: '/orders' },
							output: { postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }] },
						},
					},
				],
				default: 'create',
			},
			...orderSpecFields('order', 'create'),
			{
				displayName: 'Additional Fields',
				name: 'orderOptions',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: show('order', ['create']),
				options: [
					{
						displayName: 'Allowed IPs',
						name: 'whitelistIps',
						type: 'string',
						default: '',
						placeholder: '203.0.113.10, 198.51.100.0/24',
						description: 'Comma-separated IPs or CIDR ranges allowed without a password (up to 20)',
						routing: {
							send: {
								type: 'body',
								property: 'whitelist_ips',
								value: '={{ $value.split(",").map(s => s.trim()).filter(Boolean) }}',
							},
						},
					},
					{
						displayName: 'Auto Renew',
						name: 'autoRenew',
						type: 'boolean',
						default: false,
						description: 'Whether to renew automatically from the balance before expiry',
						routing: { send: { type: 'body', property: 'auto_renew' } },
					},
					{
						displayName: 'External Reference',
						name: 'externalRef',
						type: 'string',
						default: '',
						description: "Your own reference (e.g. your customer's order ID), returned in webhooks",
						routing: { send: { type: 'body', property: 'external_ref' } },
					},
					{
						displayName: 'Label',
						name: 'label',
						type: 'string',
						default: '',
						description: 'Your name for the service',
						routing: { send: { type: 'body', property: 'label' } },
					},
					{
						displayName: 'Promo Code',
						name: 'promoCode',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'promo_code' } },
					},
				],
			},
			idempotencyField('order', ['create']),
			{
				displayName: 'Order ID',
				name: 'orderId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: show('order', ['get']),
			},
			...listFields('order', 'getAll', 100),

			// ── Service ─────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['service'] } },
				options: [
					{
						name: 'Generate Proxies',
						value: 'getProxyList',
						action: 'Generate proxy lines for a service',
						description:
							'Ready-to-use proxy lines, with country/state/city targeting and rotating or sticky sessions. Lines contain the password.',
						routing: {
							request: {
								method: 'GET',
								url: '=/services/{{ encodeURIComponent($parameter.serviceId) }}/proxy-list',
								qs: { output: 'json' },
							},
						},
					},
					{
						name: 'Get',
						value: 'get',
						action: 'Get a service',
						routing: {
							request: {
								method: 'GET',
								url: '=/services/{{ encodeURIComponent($parameter.serviceId) }}',
							},
						},
					},
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many services',
						routing: {
							request: { method: 'GET', url: '/services' },
							output: { postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }] },
						},
					},
					{
						name: 'Get Usage',
						value: 'getUsage',
						action: 'Get the usage of a service',
						description: 'Remaining traffic or time and consumption of one service',
						routing: {
							request: {
								method: 'GET',
								url: '=/services/{{ encodeURIComponent($parameter.serviceId) }}/usage',
							},
						},
					},
					{
						name: 'Renew',
						value: 'renew',
						action: 'Renew a service',
						description: 'Extend a service, paid from the balance (token scope "orders")',
						routing: {
							request: {
								method: 'POST',
								url: '=/services/{{ encodeURIComponent($parameter.serviceId) }}/renew',
								headers: { 'Idempotency-Key': IDEMPOTENCY_HEADER },
							},
						},
					},
					{
						name: 'Top Up Traffic',
						value: 'topUp',
						action: 'Add traffic to a service',
						description:
							'Add GB to a residential service, paid from the balance (token scope "orders")',
						routing: {
							request: {
								method: 'POST',
								url: '=/services/{{ encodeURIComponent($parameter.serviceId) }}/top-up',
								headers: { 'Idempotency-Key': IDEMPOTENCY_HEADER },
							},
						},
					},
				],
				default: 'getAll',
			},
			serviceId(['get', 'getProxyList', 'getUsage', 'renew', 'topUp']),
			...listFields('service', 'getAll', 500),
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: show('service', ['getAll']),
				options: [
					{
						displayName: 'External Reference',
						name: 'externalRef',
						type: 'string',
						default: '',
						routing: { send: { type: 'query', property: 'external_ref' } },
					},
					{
						displayName: 'Product',
						name: 'product',
						type: 'options',
						options: PRODUCTS,
						default: 'residential',
						routing: { send: { type: 'query', property: 'product' } },
					},
					{
						displayName: 'Status',
						name: 'status',
						type: 'options',
						options: SERVICE_STATUSES,
						default: 'active',
						routing: { send: { type: 'query', property: 'status' } },
					},
				],
			},
			{
				displayName: 'Format',
				name: 'format',
				type: 'options',
				required: true,
				displayOptions: show('service', ['getProxyList']),
				options: [
					{ name: 'Host:Port:User:Pass', value: 'host_port_user_pass' },
					{ name: 'User:Pass@Host:Port', value: 'user_pass_at_host_port' },
					{ name: 'URL (Scheme://User:Pass@Host:Port)', value: 'url' },
					{ name: 'Host:Port (Allowed-IP Authentication)', value: 'host_port' },
				],
				default: 'host_port_user_pass',
				routing: { send: { type: 'query', property: 'format' } },
			},
			{
				displayName: 'Protocol',
				name: 'protocol',
				type: 'options',
				required: true,
				displayOptions: show('service', ['getProxyList']),
				options: [
					{ name: 'HTTP', value: 'http' },
					{ name: 'HTTPS (TLS to the Proxy, Residential)', value: 'https' },
					{ name: 'SOCKS5', value: 'socks5' },
				],
				default: 'http',
				routing: { send: { type: 'query', property: 'protocol' } },
			},
			{
				displayName: 'Options',
				name: 'proxyOptions',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: show('service', ['getProxyList']),
				options: [
					{
						displayName: 'City',
						name: 'city',
						type: 'string',
						default: '',
						placeholder: 'new york',
						routing: { send: { type: 'query', property: 'city' } },
					},
					{
						displayName: 'Country',
						name: 'country',
						type: 'string',
						default: '',
						placeholder: 'US',
						description: 'ISO 3166-1 alpha-2 code',
						routing: { send: { type: 'query', property: 'country' } },
					},
					{
						displayName: 'Number of Lines',
						name: 'quantity',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 10000 },
						default: 10,
						description:
							'Gateway products: number of lines (sticky sessions get one session per line)',
						routing: { send: { type: 'query', property: 'quantity' } },
					},
					{
						displayName: 'Session',
						name: 'session',
						type: 'options',
						options: [
							{ name: 'Rotating (New IP per Request)', value: 'rotating' },
							{ name: 'Sticky (Keep the IP)', value: 'sticky' },
						],
						default: 'rotating',
						routing: { send: { type: 'query', property: 'session' } },
					},
					{
						displayName: 'State',
						name: 'state',
						type: 'string',
						default: '',
						placeholder: 'california',
						routing: { send: { type: 'query', property: 'state' } },
					},
					{
						displayName: 'Sticky Minutes',
						name: 'sessionMinutes',
						type: 'number',
						typeOptions: { minValue: 1, maxValue: 1440 },
						default: 30,
						routing: { send: { type: 'query', property: 'session_minutes' } },
					},
				],
			},
			{
				displayName: 'Months',
				name: 'renewMonths',
				type: 'number',
				required: true,
				typeOptions: { minValue: 1, maxValue: 24 },
				default: 1,
				description: 'Monthly products (ISP, datacenter, IPv6): months to add',
				displayOptions: show('service', ['renew']),
				routing: { send: { type: 'body', property: 'months' } },
			},
			{
				displayName: 'Traffic (GB)',
				name: 'topUpGb',
				type: 'number',
				required: true,
				typeOptions: { minValue: 1, maxValue: 100000 },
				default: 1,
				displayOptions: show('service', ['topUp']),
				routing: { send: { type: 'body', property: 'gb' } },
			},
			idempotencyField('service', ['renew', 'topUp']),

			// ── Usage ───────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['usage'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						action: 'Get daily usage',
						description: 'Traffic and requests per service and per day',
						routing: { request: { method: 'GET', url: '/usage' } },
					},
				],
				default: 'get',
			},
			{
				displayName: 'Filters',
				name: 'usageFilters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: show('usage', ['get']),
				options: [
					{
						displayName: 'From',
						name: 'from',
						type: 'dateTime',
						default: '',
						description: 'First day (default: 30 days ago)',
						routing: {
							send: { type: 'query', property: 'from', value: '={{ $value.slice(0, 10) }}' },
						},
					},
					{
						displayName: 'Service ID',
						name: 'serviceId',
						type: 'string',
						default: '',
						routing: { send: { type: 'query', property: 'service_id' } },
					},
					{
						displayName: 'To',
						name: 'to',
						type: 'dateTime',
						default: '',
						description: 'Last day (default: today)',
						routing: {
							send: { type: 'query', property: 'to', value: '={{ $value.slice(0, 10) }}' },
						},
					},
				],
			},
		],
	};
}
