import type { INodeProperties } from 'n8n-workflow';

export const PRODUCTS = [
	{ name: 'Datacenter (Dedicated IPv4)', value: 'datacenter' },
	{ name: 'IPv6', value: 'ipv6' },
	{ name: 'ISP (Static Residential)', value: 'isp' },
	{ name: 'Residential (Per GB)', value: 'residential' },
	{ name: 'Rotating Datacenter', value: 'rotating_datacenter' },
	{ name: 'Unlimited Residential (Per Speed)', value: 'unlimited' },
];

/** Paginated list: limit / return all, cursor pagination, rows read from `data`. */
export function listFields(resource: string, operation: string, maxLimit = 100): INodeProperties[] {
	const show = { resource: [resource], operation: [operation] };
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: { show },
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			routing: {
				send: {
					paginate: '={{ $value }}',
					type: 'query',
					property: 'limit',
					value: String(maxLimit),
				},
				operations: {
					pagination: {
						type: 'generic',
						properties: {
							continue: '={{ !!$response.body.has_more }}',
							request: {
								qs: {
									cursor: '={{ $response.body.next_cursor }}',
								},
							},
						},
					},
				},
			},
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			displayOptions: { show: { ...show, returnAll: [false] } },
			typeOptions: { minValue: 1, maxValue: maxLimit },
			default: 50,
			description: 'Max number of results to return',
			routing: {
				send: { type: 'query', property: 'limit' },
				output: { maxResults: '={{$value}}' },
			},
		},
	];
}

/** Fields describing what to buy; shared by Quote → Create and Order → Create. */
export function orderSpecFields(resource: string, operation: string): INodeProperties[] {
	const show = { resource: [resource], operation: [operation] };
	const forProducts = (products: string[]) => ({ show: { ...show, product: products } });
	return [
		{
			displayName: 'Product',
			name: 'product',
			type: 'options',
			required: true,
			displayOptions: { show },
			options: PRODUCTS,
			default: 'residential',
			routing: { send: { type: 'body', property: 'product' } },
		},
		{
			displayName: 'Traffic (GB)',
			name: 'gb',
			type: 'number',
			required: true,
			displayOptions: forProducts(['residential']),
			typeOptions: { minValue: 1, maxValue: 100000 },
			default: 1,
			description: 'Residential traffic in GB. It never expires.',
			routing: { send: { type: 'body', property: 'gb' } },
		},
		{
			displayName: 'Speed (Mbps)',
			name: 'mbps',
			type: 'number',
			required: true,
			displayOptions: forProducts(['unlimited']),
			typeOptions: { minValue: 1 },
			default: 200,
			description: 'Speed of the unlimited plan. Product → Get lists the speeds on offer.',
			routing: { send: { type: 'body', property: 'mbps' } },
		},
		{
			displayName: 'Duration',
			name: 'unlimitedDays',
			type: 'options',
			required: true,
			displayOptions: forProducts(['unlimited']),
			options: [
				{ name: '1 Hour (200 Mbps Only)', value: 0 },
				{ name: '1 Day', value: 1 },
				{ name: '7 Days', value: 7 },
				{ name: '30 Days', value: 30 },
				{ name: '60 Days', value: 60 },
			],
			default: 30,
			routing: { send: { type: 'body', property: 'days' } },
		},
		{
			displayName: 'Duration',
			name: 'rotatingDays',
			type: 'options',
			required: true,
			displayOptions: forProducts(['rotating_datacenter']),
			options: [
				{ name: '1 Day', value: 1 },
				{ name: '7 Days', value: 7 },
				{ name: '30 Days', value: 30 },
			],
			default: 30,
			routing: { send: { type: 'body', property: 'days' } },
		},
		{
			displayName: 'Number of IPs',
			name: 'quantity',
			type: 'number',
			required: true,
			displayOptions: forProducts(['isp', 'datacenter']),
			typeOptions: { minValue: 1, maxValue: 10000 },
			default: 1,
			routing: { send: { type: 'body', property: 'quantity' } },
		},
		{
			displayName: 'Country',
			name: 'country',
			type: 'string',
			required: true,
			displayOptions: forProducts(['isp', 'datacenter']),
			default: 'US',
			placeholder: 'US',
			description:
				'ISO 3166-1 alpha-2 code (GB, not UK). ISP: DE, ES, FR, GB, HK, IL, IT, NL, PL, SG, UA, US. Datacenter: CA, DE, FR, GB, NL, US.',
			routing: {
				send: { type: 'body', property: 'country', value: '={{ $value.toUpperCase() }}' },
			},
		},
		{
			displayName: 'Threads',
			name: 'threads',
			type: 'number',
			required: true,
			displayOptions: forProducts(['ipv6']),
			typeOptions: { minValue: 1, maxValue: 100000 },
			default: 100,
			routing: { send: { type: 'body', property: 'threads' } },
		},
		{
			displayName: 'Months',
			name: 'months',
			type: 'number',
			displayOptions: forProducts(['isp', 'datacenter', 'ipv6']),
			typeOptions: { minValue: 1, maxValue: 24 },
			default: 1,
			description: 'Duration in months (ISP up to 24, datacenter and IPv6 up to 12)',
			routing: { send: { type: 'body', property: 'months' } },
		},
	];
}

/** Idempotency-Key for every request that spends money. */
export const IDEMPOTENCY_HEADER =
	"={{ $parameter.idempotencyKey || ('n8n-' + $execution.id + '-' + $itemIndex + '-' + Date.now()) }}";

export function idempotencyField(resource: string, operations: string[]): INodeProperties {
	return {
		displayName: 'Idempotency Key',
		name: 'idempotencyKey',
		type: 'string',
		displayOptions: { show: { resource: [resource], operation: operations } },
		default: '',
		description:
			'Retrying with the same key never buys twice. Leave empty to generate one per item and execution. 8 to 255 printable characters.',
	};
}
