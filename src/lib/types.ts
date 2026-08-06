export interface MetricSnapshot {
	timestamp: number;
	uptime_seconds: number;
	load_avg: [number, number, number];
	ram_total_mb: number;
	ram_used_mb: number;
	ram_available_mb: number;
	cpu: CpuStats;
	gpus: GpuStats[];
	disks: DiskStats[];
}

export interface CpuStats {
	usage_percent: number;
	temperature: number | null;
	per_core: number[];
	per_core_temp: (number | null)[];
}

export interface DiskStats {
	name: string;
	mount_point: string;
	used_mb: number;
	total_mb: number;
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
