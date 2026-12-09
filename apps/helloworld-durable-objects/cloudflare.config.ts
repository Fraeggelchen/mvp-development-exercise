import { bindings, defineConfig, exports } from "cf/config";

export default defineConfig({
	worker: {
		name: "helloworld-durable-objects",
		compatibilityDate: "2026-03-17",
		entrypoint: "src/worker.js",
		env: {
			COUNTER: bindings.durableObject({
				/**
				 * cf migrate: `COUNTER` binds to `Counter`, which this Worker exports. Use `exports.Counter` from `cloudflare:workers` (or `ctx.exports.Counter`) instead: it's typed, and in a Preview it stays inside the Preview. Then remove `COUNTER` from `worker.env`.
				 * @see https://developers.cloudflare.com/workers/runtime-apis/context/#exports
				 */
				worker: "helloworld-durable-objects",
				exportName: "Counter",
			}),
		},
		exports: {
			Counter: exports.durableObject({
				storage: "sqlite",
			}),
		},
	},
});
