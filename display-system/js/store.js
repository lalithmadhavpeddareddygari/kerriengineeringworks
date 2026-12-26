(function (global) {
    const STORAGE_KEY = "kerri-spectro-display-v1";
    const CHANNEL_NAME = "kerri-spectro-display";

    const GRADES = {
        "FG-220": {
            name: "Grey iron FG-220",
            elements: {
                C: { min: 3.40, max: 3.70, digits: 2 },
                Si: { min: 2.20, max: 2.60, digits: 2 },
                Mn: { min: 0.50, max: 0.80, digits: 2 },
                P: { min: 0.00, max: 0.15, digits: 3 },
                S: { min: 0.00, max: 0.12, digits: 3 },
                CE: { min: 4.10, max: 4.50, digits: 2 }
            }
        },
        "SG-500": {
            name: "SG iron SG-500",
            elements: {
                C: { min: 3.50, max: 3.80, digits: 2 },
                Si: { min: 2.40, max: 2.80, digits: 2 },
                Mn: { min: 0.20, max: 0.50, digits: 2 },
                P: { min: 0.00, max: 0.05, digits: 3 },
                S: { min: 0.00, max: 0.02, digits: 3 },
                Mg: { min: 0.03, max: 0.06, digits: 3 },
                CE: { min: 4.20, max: 4.60, digits: 2 }
            }
        }
    };

    const SAMPLE_RESULTS = {
        "FG-220": {
            pass: { C: 3.56, Si: 2.41, Mn: 0.64, P: 0.08, S: 0.07, CE: 4.36 },
            fail: { C: 3.28, Si: 2.72, Mn: 0.64, P: 0.08, S: 0.07, CE: 4.19 }
        },
        "SG-500": {
            pass: { C: 3.64, Si: 2.58, Mn: 0.34, P: 0.03, S: 0.012, Mg: 0.045, CE: 4.50 },
            fail: { C: 3.64, Si: 2.58, Mn: 0.34, P: 0.03, S: 0.012, Mg: 0.021, CE: 4.50 }
        }
    };

    function nowIso() {
        return new Date().toISOString();
    }

    function emptyState() {
        return {
            samples: [],
            history: [],
            activeSampleId: null
        };
    }

    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : emptyState();
        } catch (err) {
            return emptyState();
        }
    }

    function save(state) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        channel.postMessage({ type: "updated", at: nowIso() });
        return state;
    }

    const channel = new BroadcastChannel(CHANNEL_NAME);

    function nextSampleNumber(state) {
        const ids = state.samples.concat(state.history).map(function (item) {
            const match = String(item.id).match(/(\d+)$/);
            return match ? Number(match[1]) : 0;
        });
        const n = (ids.length ? Math.max.apply(null, ids) : 0) + 1;
        return "S-" + String(n).padStart(4, "0");
    }

    function getGrade(code) {
        return GRADES[code] || GRADES["FG-220"];
    }

    function evaluate(gradeCode, values) {
        const grade = getGrade(gradeCode);
        const elements = {};
        let outOfSpec = false;
        Object.keys(grade.elements).forEach(function (el) {
            const spec = grade.elements[el];
            const value = Number(values[el]);
            let status = "in";
            if (Number.isNaN(value)) {
                status = "missing";
                outOfSpec = true;
            } else if (value < spec.min) {
                status = "low";
                outOfSpec = true;
            } else if (value > spec.max) {
                status = "high";
                outOfSpec = true;
            }
            elements[el] = {
                value: value,
                min: spec.min,
                max: spec.max,
                digits: spec.digits,
                status: status
            };
        });
        return {
            elements: elements,
            decision: outOfSpec ? "CORRECT THE MELT" : "GO AHEAD"
        };
    }

    function findSample(state, id) {
        return state.samples.find(function (sample) { return sample.id === id; });
    }

    function dispatchSample(payload) {
        const state = load();
        const sample = {
            id: payload.sampleNumber || nextSampleNumber(state),
            furnace: payload.furnace,
            heat: payload.heat,
            grade: payload.grade,
            station: payload.station || "Melt shop sending station",
            status: "in_transit",
            dispatchedAt: nowIso(),
            receivedAt: null,
            analysingAt: null,
            result: null
        };
        state.samples.unshift(sample);
        state.activeSampleId = sample.id;
        save(state);
        return sample;
    }

    function updateStatus(id, status) {
        const state = load();
        const sample = findSample(state, id);
        if (!sample) return null;
        sample.status = status;
        if (status === "in_lab") sample.receivedAt = nowIso();
        if (status === "analysing") sample.analysingAt = nowIso();
        state.activeSampleId = id;
        save(state);
        return sample;
    }

    function rejectSpark(id, reason) {
        const state = load();
        const sample = findSample(state, id);
        if (!sample) return null;
        sample.status = "hold";
        sample.result = {
            decision: "HOLD",
            reason: reason || "Spark rejected. Re-prepare and analyse again.",
            acceptedAt: nowIso(),
            source: "lab"
        };
        state.activeSampleId = id;
        save(state);
        return sample;
    }

    function acceptResult(id, values, source) {
        const state = load();
        const sample = findSample(state, id);
        if (!sample) return null;
        const judged = evaluate(sample.grade, values);
        sample.status = "result";
        sample.result = {
            values: values,
            elements: judged.elements,
            decision: judged.decision,
            acceptedAt: nowIso(),
            source: source || "spectrometer"
        };
        state.history.unshift({
            id: sample.id,
            furnace: sample.furnace,
            heat: sample.heat,
            grade: sample.grade,
            decision: judged.decision,
            acceptedAt: sample.result.acceptedAt,
            source: sample.result.source,
            values: values
        });
        state.activeSampleId = id;
        save(state);
        return sample;
    }

    function resetDemo() {
        save(emptyState());
    }

    function subscribe(callback) {
        const onStorage = function (event) {
            if (event.key === STORAGE_KEY) callback(load());
        };
        const onMessage = function () { callback(load()); };
        window.addEventListener("storage", onStorage);
        channel.addEventListener("message", onMessage);
        return function () {
            window.removeEventListener("storage", onStorage);
            channel.removeEventListener("message", onMessage);
        };
    }

    function formatTime(iso) {
        if (!iso) return "—";
        return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    }

    global.KerriDisplay = {
        GRADES: GRADES,
        SAMPLE_RESULTS: SAMPLE_RESULTS,
        load: load,
        dispatchSample: dispatchSample,
        updateStatus: updateStatus,
        rejectSpark: rejectSpark,
        acceptResult: acceptResult,
        resetDemo: resetDemo,
        subscribe: subscribe,
        evaluate: evaluate,
        getGrade: getGrade,
        nextSampleNumber: function () { return nextSampleNumber(load()); },
        formatTime: formatTime
    };
})(window);
