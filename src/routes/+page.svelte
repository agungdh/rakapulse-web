<script lang="ts">
	import { onMount } from 'svelte';
	import type { MetricSnapshot } from '$lib/types';

	let snapshot = $state<MetricSnapshot | null>(null);
	let connected = $state(false);
	let elapsed = $state(0);

	const ringR = 46;
	const ringC = 2 * Math.PI * ringR;
	const BACKEND_URL = 'http://localhost:3000/api/metrics/stream';

	function color(value: number): string {
		if (value < 50) return '#22c55e';
		if (value < 80) return '#eab308';
		return '#ef4444';
	}

	function ringOffset(pct: number): number {
		return ringC * (1 - Math.min(pct, 100) / 100);
	}

	function tempColor(t: number): string {
		if (t < 60) return '#22c55e';
		if (t < 80) return '#eab308';
		return '#ef4444';
	}

	function fmtMem(mb: number): string {
		if (mb >= 1024) return (mb / 1024).toFixed(1) + ' GB';
		return mb + ' MB';
	}

	function fmtUptime(secs: number): string {
		const d = Math.floor(secs / 86400);
		const h = Math.floor((secs % 86400) / 3600);
		const m = Math.floor((secs % 3600) / 60);
		if (d > 0) return `${d}d ${h}h ${m}m`;
		if (h > 0) return `${h}h ${m}m`;
		return `${m}m`;
	}

	onMount(() => {
		const es = new EventSource(BACKEND_URL);
		es.addEventListener('metrics', (e) => {
			snapshot = JSON.parse(e.data);
			connected = true;
		});
		es.onerror = () => (connected = false);

		const timer = setInterval(() => {
			if (snapshot) {
				elapsed = Math.floor(Date.now() / 1000) - snapshot.timestamp;
			}
		}, 1000);

		return () => {
			es.close();
			clearInterval(timer);
		};
	});
</script>

<div class="app">
	<header>
		<div class="logo">
			<span class="dot" class:live={connected}></span>
			rakapulse
		</div>
		<span class="status">
			{#if connected}
				live &middot; {elapsed}s ago
			{:else if snapshot}
				disconnected &middot; stale
			{:else}
				connecting...
			{/if}
		</span>
	</header>

	{#if snapshot}
		<main>
			{@render cpuSection(snapshot)}
			{@render ramSection(snapshot)}
			{#each snapshot.gpus as gpu, i}
				{@render gpuSection(gpu, i)}
			{/each}
			{#if snapshot.disks.length > 0}
				{@render diskSection(snapshot)}
			{/if}
		</main>
	{:else}
		<div class="empty">
			<div class="spinner"></div>
			<p>connecting to server...</p>
		</div>
	{/if}
</div>

{#snippet cpuSection(s: MetricSnapshot)}
	<section class="card cpu-card">
		<div class="card-header">CPU</div>
		<div class="sys-info">
			<div class="sys-item">
				<span class="sys-label">uptime</span>
				<span class="sys-val">{fmtUptime(s.uptime_seconds)}</span>
			</div>
			<div class="sys-item">
				<span class="sys-label">load</span>
				<span class="sys-val">{s.load_avg[0].toFixed(2)} {s.load_avg[1].toFixed(2)} {s.load_avg[2].toFixed(2)}</span>
			</div>
		</div>
		<div class="cpu-body">
			<div class="ring-wrap">
				<svg width="140" height="140" viewBox="0 0 100 100">
					<circle cx="50" cy="50" r={ringR} fill="none" stroke="#1a1a2e" stroke-width="6" />
					<circle
						cx="50"
						cy="50"
						r={ringR}
						fill="none"
						stroke={color(s.cpu.usage_percent)}
						stroke-width="6"
						stroke-linecap="round"
						stroke-dasharray={ringC}
						stroke-dashoffset={ringOffset(s.cpu.usage_percent)}
						transform="rotate(-90 50 50)"
						style="transition: stroke-dashoffset 0.6s ease, stroke 0.6s ease"
					/>
					<text x="50" y="46" text-anchor="middle" class="ring-value">{s.cpu.usage_percent.toFixed(1)}</text>
					<text x="50" y="62" text-anchor="middle" class="ring-label">%</text>
				</svg>
				<div class="temp" style="color:{tempColor(s.cpu.temperature ?? 0)}">
					{s.cpu.temperature != null ? s.cpu.temperature.toFixed(1) + '°C' : '--'}
				</div>
			</div>
			<div class="cores">
				{#each s.cpu.per_core as pct, i}
					<div class="core">
						<span class="core-idx">#{i}</span>
						<div class="bar-track">
							<div
								class="bar-fill"
								style="width:{pct}%;background:{color(pct)};transition:width 0.6s ease,background 0.6s ease"
							></div>
						</div>
						<span class="core-pct" style="color:{color(pct)}">{pct.toFixed(0)}%</span>
						<span class="core-temp" style="color:{tempColor(s.cpu.per_core_temp[i] ?? 0)}">
							{s.cpu.per_core_temp[i] != null ? s.cpu.per_core_temp[i]!.toFixed(0) + '°' : ''}
						</span>
					</div>
				{/each}
			</div>
		</div>
	</section>
{/snippet}

{#snippet gpuSection(gpu: import('$lib/types').GpuStats, idx: number)}
	<section class="card gpu-card">
		<div class="card-header">
			GPU{snapshot!.gpus.length > 1 ? ' ' + idx : ''}
			<span class="gpu-vendor">{gpu.vendor}</span>
		</div>
		<div class="gpu-body">
			<div class="ring-wrap">
				<svg width="140" height="140" viewBox="0 0 100 100">
					<circle cx="50" cy="50" r={ringR} fill="none" stroke="#1a1a2e" stroke-width="6" />
					<circle
						cx="50"
						cy="50"
						r={ringR}
						fill="none"
						stroke={color(gpu.usage_percent)}
						stroke-width="6"
						stroke-linecap="round"
						stroke-dasharray={ringC}
						stroke-dashoffset={ringOffset(gpu.usage_percent)}
						transform="rotate(-90 50 50)"
						style="transition: stroke-dashoffset 0.6s ease, stroke 0.6s ease"
					/>
					<text x="50" y="46" text-anchor="middle" class="ring-value">{gpu.usage_percent.toFixed(1)}</text>
					<text x="50" y="62" text-anchor="middle" class="ring-label">%</text>
				</svg>
				<div class="temp" style="color:{tempColor(gpu.temperature)}">
					{gpu.temperature.toFixed(0)}°C
				</div>
			</div>
			<div class="gpu-info">
				<div class="gpu-name">{gpu.name}</div>
				{#if gpu.memory_total_mb > 0}
					<div class="mem-row">
						<span class="mem-label">VRAM</span>
						<div class="bar-track">
							<div
								class="bar-fill mem"
								style="width:{(gpu.memory_used_mb / gpu.memory_total_mb * 100)}%;transition:width 0.6s ease"
							></div>
						</div>
						<span class="mem-val">{fmtMem(gpu.memory_used_mb)} / {fmtMem(gpu.memory_total_mb)}</span>
					</div>
				{/if}
			</div>
		</div>
	</section>
{/snippet}

{#snippet ramSection(s: MetricSnapshot)}
	<section class="card">
		<div class="card-header">Memory</div>
		<div class="ram-body">
			<div class="ram-stat">
				<div class="ram-pct" style="color:{color(s.ram_used_mb / s.ram_total_mb * 100)}">
					{(s.ram_used_mb / s.ram_total_mb * 100).toFixed(1)}%
				</div>
				<div class="bar-track" style="height:10px">
					<div
						class="bar-fill mem"
						style="width:{(s.ram_used_mb / s.ram_total_mb * 100)}%;transition:width 0.6s ease"
					></div>
				</div>
				<div class="ram-numbers">
					<span>{fmtMem(s.ram_used_mb)}</span>
					<span class="ram-divider">/</span>
					<span>{fmtMem(s.ram_total_mb)}</span>
				</div>
			</div>
			<div class="ram-available">
				<span class="ram-label">available</span>
				<span>{fmtMem(s.ram_available_mb)}</span>
			</div>
		</div>
	</section>
{/snippet}

{#snippet diskSection(s: MetricSnapshot)}
	<section class="card">
		<div class="card-header">Disks</div>
		<div class="disk-body">
			{#each s.disks as disk}
				<div class="disk-row">
					<div class="disk-info">
						<span class="disk-name">{disk.name}</span>
						<span class="disk-mount">{disk.mount_point}</span>
					</div>
					<div class="disk-usage">
						<div class="bar-track" style="height:8px">
							<div
								class="bar-fill"
								style="width:{(disk.used_mb / disk.total_mb * 100)}%;background:{color(disk.used_mb / disk.total_mb * 100)};transition:width 0.6s ease"
							></div>
						</div>
						<div class="disk-numbers">
							<span>{fmtMem(disk.used_mb)} / {fmtMem(disk.total_mb)}</span>
							<span class="disk-pct" style="color:{color(disk.used_mb / disk.total_mb * 100)}">{(disk.used_mb / disk.total_mb * 100).toFixed(0)}%</span>
						</div>
					</div>
				</div>
			{/each}
		</div>
	</section>
{/snippet}

<style>
	:global(body) {
		margin: 0;
		background: #09090b;
		color: #e4e4e7;
		font-family: 'Inter', system-ui, -apple-system, sans-serif;
	}

	.app {
		min-height: 100dvh;
		padding: 24px 32px;
		max-width: 900px;
		margin: 0 auto;
		box-sizing: border-box;
	}

	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding-bottom: 28px;
	}

	.logo {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 18px;
		font-weight: 600;
		letter-spacing: -0.3px;
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #ef4444;
		transition: background 0.3s;
	}

	.dot.live {
		background: #22c55e;
		animation: pulse 2s ease-in-out infinite;
	}

	@keyframes pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.3;
		}
	}

	.status {
		font-size: 12px;
		color: #71717a;
		font-variant-numeric: tabular-nums;
	}

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 60dvh;
		gap: 16px;
		color: #52525b;
		font-size: 14px;
	}

	.spinner {
		width: 24px;
		height: 24px;
		border: 2px solid #27272a;
		border-top-color: #a1a1aa;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	main {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.card {
		background: #0f0f13;
		border: 1px solid #1f1f2a;
		border-radius: 14px;
		padding: 24px;
	}

	.card-header {
		font-size: 13px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 1px;
		color: #71717a;
		margin-bottom: 20px;
	}

	.gpu-vendor {
		color: #52525b;
		font-weight: 400;
		margin-left: 6px;
	}

	.sys-info {
		display: flex;
		gap: 32px;
		margin-bottom: 16px;
		padding-bottom: 16px;
		border-bottom: 1px solid #1a1a2e;
	}

	.sys-item {
		display: flex;
		gap: 8px;
		align-items: baseline;
	}

	.sys-label {
		font-size: 11px;
		color: #52525b;
		text-transform: uppercase;
		letter-spacing: 0.5px;
	}

	.sys-val {
		font-size: 13px;
		color: #a1a1aa;
		font-variant-numeric: tabular-nums;
	}

	.cpu-body,
	.gpu-body {
		display: flex;
		align-items: flex-start;
		gap: 40px;
	}

	.ring-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		flex-shrink: 0;
	}

	.ring-value {
		font-size: 20px;
		font-weight: 600;
		fill: #f4f4f5;
		font-variant-numeric: tabular-nums;
	}

	.ring-label {
		font-size: 11px;
		fill: #52525b;
	}

	.temp {
		font-size: 15px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.cores {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.core {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.core-idx {
		font-size: 11px;
		color: #52525b;
		width: 22px;
		text-align: right;
		flex-shrink: 0;
	}

	.bar-track {
		flex: 1;
		height: 6px;
		background: #1a1a2e;
		border-radius: 3px;
		overflow: hidden;
	}

	.bar-fill {
		height: 100%;
		border-radius: 3px;
	}

	.bar-fill.mem {
		background: #6366f1;
	}

	.core-pct {
		font-size: 11px;
		font-weight: 500;
		width: 30px;
		text-align: right;
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
	}

	.core-temp {
		font-size: 10px;
		width: 26px;
		text-align: right;
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
	}

	.gpu-info {
		flex: 1;
		min-width: 0;
	}

	.gpu-name {
		font-size: 15px;
		font-weight: 500;
		margin-bottom: 16px;
		color: #d4d4d8;
	}

	.mem-row {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.mem-label {
		font-size: 11px;
		color: #52525b;
		text-transform: uppercase;
		letter-spacing: 0.5px;
		flex-shrink: 0;
	}

	.mem-val {
		font-size: 12px;
		color: #a1a1aa;
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
	}

	.ram-body {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.ram-stat {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.ram-pct {
		font-size: 28px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.ram-numbers {
		display: flex;
		align-items: baseline;
		gap: 6px;
		font-size: 14px;
		color: #a1a1aa;
		font-variant-numeric: tabular-nums;
	}

	.ram-divider {
		color: #3f3f46;
	}

	.ram-available {
		display: flex;
		align-items: baseline;
		gap: 8px;
		font-size: 13px;
		color: #71717a;
	}

	.ram-label {
		font-size: 11px;
		color: #52525b;
		text-transform: uppercase;
		letter-spacing: 0.5px;
	}

	.disk-body {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.disk-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 24px;
	}

	.disk-info {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		flex: 1;
	}

	.disk-name {
		font-size: 13px;
		color: #d4d4d8;
		font-weight: 500;
	}

	.disk-mount {
		font-size: 11px;
		color: #52525b;
	}

	.disk-usage {
		flex: 2;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.disk-numbers {
		font-size: 11px;
		color: #71717a;
		text-align: right;
		font-variant-numeric: tabular-nums;
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}

	.disk-pct {
		font-weight: 600;
		font-size: 12px;
	}
</style>
