export interface MetricSnapshot {
	timestamp: number;
	uptime_seconds: number;
	load_avg: [number, number, number];
	cpu: CpuStats;
	gpus: GpuStats[];
}

export interface CpuStats {
	usage_percent: number;
	temperature: number | null;
	per_core: number[];
	per_core_temp: (number | null)[];
}

export type GpuVendor = 'Nvidia' | 'Amd' | 'Intel' | 'Unknown';

export interface GpuStats {
	name: string;
	vendor: GpuVendor;
	usage_percent: number;
	temperature: number;
	memory_used_mb: number;
	memory_total_mb: number;
}
