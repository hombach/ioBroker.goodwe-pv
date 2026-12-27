import assert from "node:assert";
import type * as utils from "@iobroker/adapter-core";
import { ProjectUtils } from "./projectUtils";
import { refineExistingStateRoles, stateRoleRefinements } from "./stateRoles";

interface FakeObject {
	type: string;
	common: Record<string, unknown>;
	native: Record<string, unknown>;
}

/** Minimal in-memory stand-in for the adapter object DB methods used by ProjectUtils and stateRoles. */
class FakeAdapter {
	objects = new Map<string, FakeObject>();
	states = new Map<string, unknown>();
	extendCalls: string[] = [];
	failGet = new Set<string>();
	warnings: string[] = [];
	log = {
		debug: (): void => undefined,
		info: (): void => undefined,
		warn: (msg: string): void => {
			this.warnings.push(msg);
		},
		error: (): void => undefined,
	};

	get instance(): utils.AdapterInstance {
		return this as unknown as utils.AdapterInstance;
	}

	setObjectNotExistsAsync(id: string, obj: FakeObject): Promise<void> {
		if (!this.objects.has(id)) {
			this.objects.set(id, structuredClone(obj));
		}
		return Promise.resolve();
	}

	getObjectAsync(id: string): Promise<FakeObject | null> {
		if (this.failGet.has(id)) {
			return Promise.reject(new Error(`read failed for ${id}`));
		}
		const obj = this.objects.get(id);
		return Promise.resolve(obj ? structuredClone(obj) : null);
	}

	extendObjectAsync(id: string, part: { common?: Record<string, unknown> }): Promise<void> {
		this.extendCalls.push(id);
		const obj = this.objects.get(id);
		if (obj) {
			obj.common = { ...obj.common, ...(part.common ?? {}) };
		}
		return Promise.resolve();
	}

	getStateAsync(id: string): Promise<unknown> {
		return Promise.resolve(this.states.has(id) ? { val: this.states.get(id) } : null);
	}

	setState(id: string, state: { val: unknown }): Promise<void> {
		this.states.set(id, state.val);
		return Promise.resolve();
	}
}

function oldState(role: string, type = "string", extra: Record<string, unknown> = {}): FakeObject {
	return { type: "state", common: { name: "x", type, role, read: true, write: false, ...extra }, native: {} };
}

describe("stateRoles => new objects get the refined roles", () => {
	it("creates DeviceInfo.SerialNumber with info.serial and the internal firmware versions with info.firmware", async () => {
		const fake = new FakeAdapter();
		const pu = new ProjectUtils(fake.instance);
		await pu.checkAndSetValue(`DeviceInfo.SerialNumber`, "SN123", `Serial Number`, `info.serial`);
		await pu.checkAndSetValue(`DeviceInfo.DSP_Int_FW_Version`, "01011-05-S00", `-`, `info.firmware`);
		await pu.checkAndSetValue(`DeviceInfo.ARM_Int_FW_Version`, "02020-06-S01", `-`, `info.firmware`);

		assert.strictEqual(fake.objects.get("DeviceInfo.SerialNumber")?.common.role, "info.serial");
		assert.strictEqual(fake.objects.get("DeviceInfo.DSP_Int_FW_Version")?.common.role, "info.firmware");
		assert.strictEqual(fake.objects.get("DeviceInfo.ARM_Int_FW_Version")?.common.role, "info.firmware");
		// description of the firmware states stays the previous default "-"
		assert.strictEqual(fake.objects.get("DeviceInfo.DSP_Int_FW_Version")?.common.desc, "-");
		assert.strictEqual(fake.objects.get("DeviceInfo.ARM_Int_FW_Version")?.common.desc, "-");
		assert.strictEqual(fake.states.get("DeviceInfo.SerialNumber"), "SN123");
	});

	it("creates ExtComData.Rssi as number with value.rssi", async () => {
		const fake = new FakeAdapter();
		const pu = new ProjectUtils(fake.instance);
		await pu.checkAndSetValueNumber(`ExtComData.Rssi`, 87, `Signal Strength`, undefined, `value.rssi`);

		const obj = fake.objects.get("ExtComData.Rssi");
		assert.strictEqual(obj?.common.role, "value.rssi");
		assert.strictEqual(obj?.common.type, "number");
		assert.strictEqual(fake.states.get("ExtComData.Rssi"), 87);
	});

	it("lists exactly the four refined states", () => {
		assert.deepStrictEqual(
			stateRoleRefinements.map(r => [r.id, r.previousRole, r.role]),
			[
				["ExtComData.Rssi", "value", "value.rssi"],
				["DeviceInfo.SerialNumber", "text", "info.serial"],
				["DeviceInfo.DSP_Int_FW_Version", "text", "info.firmware"],
				["DeviceInfo.ARM_Int_FW_Version", "text", "info.firmware"],
			],
		);
	});
});

describe("stateRoles => refineExistingStateRoles", () => {
	it("updates existing objects that still carry the previous default role and keeps other properties", async () => {
		const fake = new FakeAdapter();
		fake.objects.set("ExtComData.Rssi", oldState("value", "number", { custom: "keep" }));
		fake.objects.set("DeviceInfo.SerialNumber", oldState("text"));
		fake.objects.set("DeviceInfo.DSP_Int_FW_Version", oldState("text"));
		fake.objects.set("DeviceInfo.ARM_Int_FW_Version", oldState("text"));

		await refineExistingStateRoles(fake.instance);

		assert.strictEqual(fake.objects.get("ExtComData.Rssi")?.common.role, "value.rssi");
		assert.strictEqual(fake.objects.get("ExtComData.Rssi")?.common.custom, "keep");
		assert.strictEqual(fake.objects.get("ExtComData.Rssi")?.common.type, "number");
		assert.strictEqual(fake.objects.get("DeviceInfo.SerialNumber")?.common.role, "info.serial");
		assert.strictEqual(fake.objects.get("DeviceInfo.DSP_Int_FW_Version")?.common.role, "info.firmware");
		assert.strictEqual(fake.objects.get("DeviceInfo.ARM_Int_FW_Version")?.common.role, "info.firmware");
		assert.strictEqual(fake.extendCalls.length, 4);
	});

	it("does not touch missing objects, already refined roles or user-customized roles", async () => {
		const fake = new FakeAdapter();
		fake.objects.set("DeviceInfo.SerialNumber", oldState("info.serial"));
		fake.objects.set("ExtComData.Rssi", oldState("value.rssi", "number"));
		fake.objects.set("DeviceInfo.DSP_Int_FW_Version", oldState("text.custom"));
		fake.objects.set("DeviceInfo.ARM_Int_FW_Version", { type: "channel", common: { role: "text" }, native: {} });

		await refineExistingStateRoles(fake.instance);

		assert.strictEqual(fake.objects.has("ExtComData.Rssi"), true);
		assert.strictEqual(fake.objects.get("DeviceInfo.SerialNumber")?.common.role, "info.serial");
		assert.strictEqual(fake.objects.get("ExtComData.Rssi")?.common.role, "value.rssi");
		assert.strictEqual(fake.objects.get("DeviceInfo.DSP_Int_FW_Version")?.common.role, "text.custom");
		assert.strictEqual(fake.objects.get("DeviceInfo.ARM_Int_FW_Version")?.type, "channel");
		assert.deepStrictEqual(fake.extendCalls, []);
	});

	it("does not create objects that do not exist yet", async () => {
		const fake = new FakeAdapter();
		await refineExistingStateRoles(fake.instance);
		assert.strictEqual(fake.objects.size, 0);
		assert.deepStrictEqual(fake.extendCalls, []);
	});

	it("is idempotent", async () => {
		const fake = new FakeAdapter();
		fake.objects.set("ExtComData.Rssi", oldState("value", "number"));
		await refineExistingStateRoles(fake.instance);
		await refineExistingStateRoles(fake.instance);
		assert.deepStrictEqual(fake.extendCalls, ["ExtComData.Rssi"]);
	});

	it("logs a warning and continues with the other states when one object cannot be read", async () => {
		const fake = new FakeAdapter();
		fake.failGet.add("ExtComData.Rssi");
		fake.objects.set("DeviceInfo.SerialNumber", oldState("text"));

		await refineExistingStateRoles(fake.instance);

		assert.strictEqual(fake.warnings.length, 1);
		assert.match(fake.warnings[0], /ExtComData\.Rssi/);
		assert.strictEqual(fake.objects.get("DeviceInfo.SerialNumber")?.common.role, "info.serial");
	});
});
